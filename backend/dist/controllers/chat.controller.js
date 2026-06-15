"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatController = void 0;
const zod_1 = require("zod");
const generative_ai_1 = require("@google/generative-ai");
const openai_1 = __importDefault(require("openai"));
const db_service_1 = require("../services/db.service");
const ai_service_1 = require("../services/ai.service");
const askQuestionSchema = zod_1.z.object({
    question: zod_1.z.string().min(3, 'Question must be at least 3 characters long').max(1000)
});
exports.chatController = {
    askQuestion: async (req, res) => {
        try {
            if (!req.user || !req.user.id) {
                return res.status(401).json({ error: 'Unauthorized.' });
            }
            const parsed = askQuestionSchema.safeParse(req.body);
            if (!parsed.success) {
                return res.status(400).json({ error: parsed.error.errors[0].message });
            }
            const { question } = parsed.data;
            const userId = req.user.id;
            // 1. Process the question in the RAG pipeline
            const ragResult = await ai_service_1.aiService.queryKnowledgeBase(userId, question);
            // 2. Save conversation session in DB
            const newChat = await db_service_1.dbService.chats.create({
                userId,
                question,
                answer: ragResult.answer,
                citations: ragResult.citations
            });
            return res.status(201).json(newChat);
        }
        catch (error) {
            console.error('Chat error:', error);
            return res.status(500).json({ error: 'Server error processing RAG question.' });
        }
    },
    getChats: async (req, res) => {
        try {
            if (!req.user || !req.user.id) {
                return res.status(401).json({ error: 'Unauthorized.' });
            }
            const history = await db_service_1.dbService.chats.find({ userId: req.user.id });
            return res.json(history);
        }
        catch (error) {
            console.error('Fetch chats error:', error);
            return res.status(500).json({ error: 'Server error loading conversation history.' });
        }
    },
    // Public version: Allows visitors to query public knowledge bases
    askPublicQuestion: async (req, res) => {
        try {
            const username = req.params.username.toLowerCase();
            const parsed = askQuestionSchema.safeParse(req.body);
            if (!parsed.success) {
                return res.status(400).json({ error: parsed.error.errors[0].message });
            }
            const { question } = parsed.data;
            // Find public user
            const user = await db_service_1.dbService.users.findOne({ username });
            if (!user) {
                return res.status(404).json({ error: 'User profile not found.' });
            }
            // Query only using embeddings of public links of this user
            const publicLinks = await db_service_1.dbService.links.find({ userId: user._id, isPublic: true });
            const publicLinkIds = publicLinks.map(l => l._id.toString());
            if (publicLinkIds.length === 0) {
                return res.json({
                    answer: `I couldn't find any public shared content on @${username}'s second brain. Ask them to set some links to public!`,
                    citations: []
                });
            }
            // Embed question
            const questionEmbedding = await ai_service_1.aiService.generateEmbedding(question);
            // Fetch embeddings for public link ids
            const dbEmbeddings = await db_service_1.dbService.embeddings.find({
                userId: user._id,
                linkId: { $in: publicLinkIds }
            });
            if (dbEmbeddings.length === 0) {
                return res.json({
                    answer: "No indexed content is public for this user.",
                    citations: []
                });
            }
            // Cosine similarity
            const scoredChunks = dbEmbeddings.map(e => ({
                chunk: e.chunk,
                linkId: e.linkId.toString(),
                similarity: ai_service_1.aiService.cosineSimilarity(questionEmbedding, e.embedding)
            }));
            scoredChunks.sort((a, b) => b.similarity - a.similarity);
            const topChunks = scoredChunks.slice(0, 4);
            const relevantChunks = topChunks.filter(c => c.similarity > 0.1);
            if (relevantChunks.length === 0) {
                return res.json({
                    answer: `I couldn't find any relevant details in @${username}'s public knowledge base for your question.`,
                    citations: []
                });
            }
            const linksMap = new Map(publicLinks.map(l => [l._id.toString(), l]));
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
            const systemPrompt = `You are "2nd-Mind AI" answering a public visitor's question on behalf of @${username}'s public profile.
Answer the user's question based strictly on the provided context retrieved from their public shared links.
Format guidelines:
- Synthesize the context clearly, providing direct summaries and insights.
- Cite the sources inline by appending [Source 1], [Source 2], etc. where you use that source's content.
- Keep the response professional, engaging, and in markdown.`;
            const userPrompt = `Context retrieved from @${username}'s public brain:
${context}

Question: ${question}`;
            const provider = process.env.AI_PROVIDER || 'local';
            const geminiKey = process.env.GEMINI_API_KEY;
            const openaiKey = process.env.OPENAI_API_KEY;
            if ((provider === 'gemini' && geminiKey) || (provider === 'openai' && openaiKey)) {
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
                return res.json({ answer, citations });
            }
            // Heuristic fallback
            let answer = `Here is what I found in @${username}'s public library regarding *"${question}"*:\n\n`;
            relevantChunks.forEach((item, index) => {
                const parentLink = linksMap.get(item.linkId);
                if (parentLink) {
                    answer += `From **${parentLink.title}** [Source ${index + 1}]:\n`;
                    answer += `> "${item.chunk.substring(0, 250)}..."\n\n`;
                }
            });
            answer += `*(Note: Setup API keys to get structured responses).*`;
            return res.json({ answer, citations });
        }
        catch (error) {
            console.error('Public chat error:', error);
            return res.status(500).json({ error: 'Server error processing public query.' });
        }
    }
};
