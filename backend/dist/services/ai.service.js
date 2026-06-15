"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.aiService = void 0;
const generative_ai_1 = require("@google/generative-ai");
const openai_1 = __importDefault(require("openai"));
const db_service_1 = require("./db.service");
// Lazy load Xenova transformers to avoid slowing down startup
let pipelineInstance = null;
async function getXenovaPipeline() {
    if (!pipelineInstance) {
        try {
            // Xenova transformers uses dynamic import to load ONNX
            const { pipeline } = await Promise.resolve().then(() => __importStar(require('@xenova/transformers')));
            pipelineInstance = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
        }
        catch (error) {
            console.error('Failed to initialize Xenova transformers:', error);
            throw error;
        }
    }
    return pipelineInstance;
}
exports.aiService = {
    // Compute Cosine Similarity between two vectors
    cosineSimilarity: (vecA, vecB) => {
        let dotProduct = 0.0;
        let normA = 0.0;
        let normB = 0.0;
        for (let i = 0; i < vecA.length; i++) {
            dotProduct += vecA[i] * vecB[i];
            normA += vecA[i] * vecA[i];
            normB += vecB[i] * vecB[i];
        }
        if (normA === 0 || normB === 0)
            return 0;
        return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
    },
    // Chunk text recursively or by clean lines/sentences
    chunkText: (text, chunkSize = 1000, overlap = 200) => {
        const chunks = [];
        let start = 0;
        // Clean redundant whitespaces
        const cleanText = text.replace(/\s+/g, ' ').trim();
        if (cleanText.length <= chunkSize) {
            return [cleanText];
        }
        while (start < cleanText.length) {
            let end = start + chunkSize;
            if (end >= cleanText.length) {
                chunks.push(cleanText.slice(start));
                break;
            }
            // Try to find a sentence or line boundary near the chunk limit
            const segment = cleanText.slice(start, end);
            const boundaryIndex = Math.max(segment.lastIndexOf('. '), segment.lastIndexOf('? '), segment.lastIndexOf('! '), segment.lastIndexOf('\n'));
            if (boundaryIndex > chunkSize * 0.6) {
                end = start + boundaryIndex + 1;
            }
            chunks.push(cleanText.slice(start, end).trim());
            start = end - overlap;
        }
        return chunks.filter(c => c.length > 30); // Remove tiny junk chunks
    },
    // Generate Vector Embedding for a chunk
    generateEmbedding: async (text) => {
        const provider = process.env.AI_PROVIDER || 'local';
        const geminiKey = process.env.GEMINI_API_KEY;
        const openaiKey = process.env.OPENAI_API_KEY;
        try {
            if (provider === 'gemini' && geminiKey) {
                const ai = new generative_ai_1.GoogleGenerativeAI(geminiKey);
                const model = ai.getGenerativeModel({ model: 'text-embedding-004' });
                const result = await model.embedContent(text);
                return result.embedding.values;
            }
            if (provider === 'openai' && openaiKey) {
                const openai = new openai_1.default({ apiKey: openaiKey });
                const response = await openai.embeddings.create({
                    model: 'text-embedding-3-small',
                    input: text
                });
                return response.data[0].embedding;
            }
            // Fallback: local ONNX embedding using Xenova Transformers
            const extractor = await getXenovaPipeline();
            const output = await extractor(text, { pooling: 'mean', normalize: true });
            return Array.from(output.data);
        }
        catch (error) {
            console.error(`Embedding generation failed (${provider}):`, error.message);
            // If API failed, try local fallback before erroring
            if (provider !== 'local') {
                console.log('🔄 Attempting fallback to local Xenova embedding pipeline...');
                try {
                    const extractor = await getXenovaPipeline();
                    const output = await extractor(text, { pooling: 'mean', normalize: true });
                    return Array.from(output.data);
                }
                catch (localErr) {
                    console.error('Local fallback embedding failed too:', localErr);
                }
            }
            // Return a random vector as absolute fallback so the app continues working
            return Array.from({ length: 384 }, () => Math.random() - 0.5);
        }
    },
    // Extract Summary, Takeaways, Categories, and Tags using LLM
    generateMetadata: async (title, description, content, suggestedCategory) => {
        const provider = process.env.AI_PROVIDER || 'local';
        const geminiKey = process.env.GEMINI_API_KEY;
        const openaiKey = process.env.OPENAI_API_KEY;
        const systemPrompt = `You are an AI assistant specialized in analyzing articles, videos, and documentation.
Generate a structured JSON response containing:
1. "summary": A concise 1-2 sentence summary of the core topic.
2. "detailedSummary": A detailed 1-2 paragraph description explaining the key points, architecture, or concept.
3. "keyTakeaways": A list of 3-5 main takeaways or learnings from the content.
4. "category": Categorize the content into exactly one of: "youtube", "github", "article", "documentation", "pdf", "twitter", "linkedin", "website".
5. "tags": 3-6 relevant lowercase keywords/tags based on the technologies, tools, or concepts discussed.

Respond ONLY with valid, parsing-ready JSON. Do not include markdown wraps or backticks outside of the raw JSON.
Example output format:
{
  "summary": "Example short summary",
  "detailedSummary": "Example detailed summary.",
  "keyTakeaways": ["Point 1", "Point 2"],
  "category": "article",
  "tags": ["react", "auth", "web"]
}`;
        const userPrompt = `Analyze this resource:
Title: ${title}
Original Description: ${description}
Category Hint: ${suggestedCategory || 'unknown'}
Content Preview:
${content.substring(0, 4000)}`;
        // If API keys are available, run LLM
        if ((provider === 'gemini' && geminiKey) || (provider === 'openai' && openaiKey)) {
            try {
                let textResult = '';
                if (provider === 'gemini') {
                    const ai = new generative_ai_1.GoogleGenerativeAI(geminiKey || '');
                    const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
                    const result = await model.generateContent([
                        { text: systemPrompt },
                        { text: userPrompt }
                    ]);
                    textResult = result.response.text();
                }
                else {
                    const openai = new openai_1.default({ apiKey: openaiKey });
                    const response = await openai.chat.completions.create({
                        model: 'gpt-4o-mini',
                        messages: [
                            { role: 'system', content: systemPrompt },
                            { role: 'user', content: userPrompt }
                        ],
                        response_format: { type: 'json_object' }
                    });
                    textResult = response.choices[0].message.content || '{}';
                }
                // Clean output if markdown block wrap is present
                const jsonStr = textResult.replace(/```json/g, '').replace(/```/g, '').trim();
                const parsed = JSON.parse(jsonStr);
                return {
                    summary: parsed.summary || description || 'No summary generated.',
                    detailedSummary: parsed.detailedSummary || description || 'No detailed summary generated.',
                    keyTakeaways: parsed.keyTakeaways || [],
                    category: parsed.category || suggestedCategory || 'website',
                    tags: parsed.tags || []
                };
            }
            catch (err) {
                console.error('LLM metadata extraction failed, using heuristic fallback', err);
            }
        }
        // Heuristic Local Fallback: when offline/no keys
        console.log('🤖 Running local heuristic fallback for metadata generation');
        const sentences = content.split(/[.!?]\s+/).filter(s => s.trim().length > 15);
        const shortSummary = sentences[0] || description || 'A saved resource.';
        const detailedSummary = sentences.slice(0, 3).join('. ') + '.';
        const takeaways = sentences.slice(2, 6).map(s => s.trim());
        // Generate tags by parsing high frequency technical keywords
        const keywords = ['react', 'node', 'javascript', 'typescript', 'python', 'rust', 'go', 'database', 'mongodb', 'docker', 'ai', 'llm', 'css', 'auth', 'security', 'api'];
        const lowerContent = content.toLowerCase();
        const foundTags = keywords.filter(word => lowerContent.includes(word)).slice(0, 5);
        if (foundTags.length === 0)
            foundTags.push('saved-link');
        return {
            summary: shortSummary.substring(0, 150) + (shortSummary.length > 150 ? '...' : ''),
            detailedSummary,
            keyTakeaways: takeaways.length > 0 ? takeaways : ['Explore the saved content for details.'],
            category: suggestedCategory || 'website',
            tags: foundTags
        };
    },
    // Perform RAG Q&A
    queryKnowledgeBase: async (userId, question) => {
        const provider = process.env.AI_PROVIDER || 'local';
        const geminiKey = process.env.GEMINI_API_KEY;
        const openaiKey = process.env.OPENAI_API_KEY;
        // 1. Generate embedding for user question
        const questionEmbedding = await exports.aiService.generateEmbedding(question);
        // 2. Fetch all chunk embeddings for this user
        const dbEmbeddings = await db_service_1.dbService.embeddings.find({ userId });
        if (dbEmbeddings.length === 0) {
            return {
                answer: "I couldn't find any saved content in your second brain yet. Try saving a few links or repository pages first!",
                citations: []
            };
        }
        // 3. Compute cosine similarity and sort
        const scoredChunks = dbEmbeddings.map(e => ({
            chunk: e.chunk,
            linkId: e.linkId.toString(),
            similarity: exports.aiService.cosineSimilarity(questionEmbedding, e.embedding)
        }));
        // Sort by similarity descending and pick top 4
        scoredChunks.sort((a, b) => b.similarity - a.similarity);
        const topChunks = scoredChunks.slice(0, 4);
        // Filter out chunks below threshold if they are poor matches, but keep at least 1 if similarity > 0
        const relevantChunks = topChunks.filter(c => c.similarity > 0.1);
        if (relevantChunks.length === 0) {
            return {
                answer: "I found some content in your second brain, but none of it seems relevant to your question. Could you clarify or save a resource related to this topic?",
                citations: []
            };
        }
        // 4. Fetch the full Link documents to get Titles and URLs for citations
        const linkIds = Array.from(new Set(relevantChunks.map(c => c.linkId)));
        const links = await Promise.all(linkIds.map(id => db_service_1.dbService.links.findById(id)));
        const linksMap = new Map(links.filter(l => l !== null).map(l => [l._id.toString(), l]));
        // Construct the context string and citations list
        const citations = [];
        const contextLines = [];
        relevantChunks.forEach((item, index) => {
            const parentLink = linksMap.get(item.linkId);
            if (parentLink) {
                const citationId = citations.findIndex(c => c.url === parentLink.url);
                let citIdx = citationId;
                if (citationId === -1) {
                    citations.push({ title: parentLink.title, url: parentLink.url });
                    citIdx = citations.length - 1;
                }
                contextLines.push(`[Source ${citIdx + 1}: ${parentLink.title} (${parentLink.url})]\n${item.chunk}\n`);
            }
        });
        const context = contextLines.join('\n');
        // 5. LLM Prompt Construction
        const systemPrompt = `You are "2nd-Mind AI", the user's smart second brain assistant.
Your task is to answer the user's question based strictly on the provided context retrieved from their saved links.
Format guidelines:
- Synthesize the context clearly, providing direct summaries and insights.
- Cite the sources inline by appending [Source 1], [Source 2], etc. where you use that source's content.
- If multiple sources contain contradicting details, highlight that to the user.
- If the context doesn't have enough details, answer using the context but explain that information is partial.
- Keep the response professional, engaging, and in markdown.`;
        const userPrompt = `Context retrieved from my second brain:
${context}

Question: ${question}`;
        // 6. Run LLM or Local Heuristic
        if ((provider === 'gemini' && geminiKey) || (provider === 'openai' && openaiKey)) {
            try {
                let answer = '';
                if (provider === 'gemini') {
                    const ai = new generative_ai_1.GoogleGenerativeAI(geminiKey || '');
                    const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
                    const result = await model.generateContent([
                        { text: systemPrompt },
                        { text: userPrompt }
                    ]);
                    answer = result.response.text();
                }
                else {
                    const openai = new openai_1.default({ apiKey: openaiKey });
                    const response = await openai.chat.completions.create({
                        model: 'gpt-4o-mini',
                        messages: [
                            { role: 'system', content: systemPrompt },
                            { role: 'user', content: userPrompt }
                        ]
                    });
                    answer = response.choices[0].message.content || '';
                }
                return { answer, citations };
            }
            catch (err) {
                console.error('RAG LLM answer generation failed, using heuristic:', err.message);
            }
        }
        // Heuristic Local Answer Fallback (mock LLM responses with keyword extracts)
        console.log('🤖 Running local heuristic fallback for Q&A generation');
        let answer = `Here is what I found in your saved library regarding *"${question}"*:\n\n`;
        relevantChunks.forEach((item, index) => {
            const parentLink = linksMap.get(item.linkId);
            if (parentLink) {
                answer += `From **${parentLink.title}** [Source ${index + 1}]:\n`;
                // Pick a relevant sentence or segment
                const snippet = item.chunk.substring(0, 250) + '...';
                answer += `> "${snippet}"\n\n`;
            }
        });
        answer += `*(Note: To get a fully synthesized and natural AI answer, please set up a Gemini or OpenAI API Key in your backend .env file).*`;
        return { answer, citations };
    }
};
