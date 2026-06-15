"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.linkController = void 0;
const zod_1 = require("zod");
const db_service_1 = require("../services/db.service");
const scraper_service_1 = require("../services/scraper.service");
const ai_service_1 = require("../services/ai.service");
const createLinkSchema = zod_1.z.object({
    url: zod_1.z.string().url('Invalid URL format'),
    category: zod_1.z.string().optional(),
    tags: zod_1.z.array(zod_1.z.string()).optional(),
    isPublic: zod_1.z.boolean().optional()
});
const updateLinkSchema = zod_1.z.object({
    title: zod_1.z.string().min(1, 'Title cannot be empty').optional(),
    description: zod_1.z.string().optional(),
    category: zod_1.z.string().optional(),
    tags: zod_1.z.array(zod_1.z.string()).optional(),
    isPublic: zod_1.z.boolean().optional()
});
exports.linkController = {
    createLink: async (req, res) => {
        try {
            if (!req.user || !req.user.id) {
                return res.status(401).json({ error: 'Unauthorized.' });
            }
            const parsed = createLinkSchema.safeParse(req.body);
            if (!parsed.success) {
                return res.status(400).json({ error: parsed.error.errors[0].message });
            }
            const { url, category: customCategory, tags: userTags = [], isPublic = false } = parsed.data;
            const userId = req.user.id;
            // 1. Scrape content from the url
            const scraped = await scraper_service_1.scraperService.scrape(url);
            // 2. Generate AI summaries, detailed takeaways, categorise & tag content
            const aiResult = await ai_service_1.aiService.generateMetadata(scraped.title, scraped.description, scraped.content, customCategory || scraped.category);
            // Merge tags (user custom tags + auto AI tags)
            const mergedTags = Array.from(new Set([...userTags, ...aiResult.tags]))
                .map(t => t.trim().toLowerCase())
                .filter(t => t.length > 0);
            // 3. Create the Link in DB
            const newLink = await db_service_1.dbService.links.create({
                userId,
                url,
                title: scraped.title || aiResult.summary || 'Saved Link',
                description: scraped.description || aiResult.summary || '',
                category: customCategory || aiResult.category || scraped.category || 'website',
                tags: mergedTags,
                content: scraped.content,
                summary: aiResult.summary,
                detailedSummary: aiResult.detailedSummary,
                keyTakeaways: aiResult.keyTakeaways,
                isPublic
            });
            // 4. Index Chunks for RAG (Chunking + Embedding)
            const chunks = ai_service_1.aiService.chunkText(scraped.content);
            console.log(`Generated ${chunks.length} text chunks for link ID ${newLink._id}`);
            if (chunks.length > 0) {
                const embeddingsToInsert = [];
                for (const chunk of chunks) {
                    try {
                        const vector = await ai_service_1.aiService.generateEmbedding(chunk);
                        embeddingsToInsert.push({
                            linkId: newLink._id,
                            userId,
                            chunk,
                            embedding: vector
                        });
                    }
                    catch (embedError) {
                        console.error(`Error embedding chunk:`, embedError);
                        // Continue with other chunks if one fails
                    }
                }
                if (embeddingsToInsert.length > 0) {
                    await db_service_1.dbService.embeddings.insertMany(embeddingsToInsert);
                    console.log(`Indexed ${embeddingsToInsert.length} embeddings successfully.`);
                }
            }
            return res.status(201).json(newLink);
        }
        catch (error) {
            console.error('Create link error:', error);
            return res.status(500).json({ error: 'Server error processing and saving link.' });
        }
    },
    getLinks: async (req, res) => {
        try {
            if (!req.user || !req.user.id) {
                return res.status(401).json({ error: 'Unauthorized.' });
            }
            const { category, tag, search } = req.query;
            const query = { userId: req.user.id };
            if (category) {
                query.category = category.toString();
            }
            if (tag) {
                query.tags = { $in: [tag.toString().toLowerCase()] };
            }
            const allLinks = await db_service_1.dbService.links.find(query);
            // Manual client-side keyword search if 'search' query is present
            // Covers JSON DB fallback and MongoDB keyword matching
            let filteredLinks = allLinks;
            if (search) {
                const searchStr = search.toString().toLowerCase();
                filteredLinks = allLinks.filter(l => l.title.toLowerCase().includes(searchStr) ||
                    l.description.toLowerCase().includes(searchStr) ||
                    l.tags.some(t => t.toLowerCase().includes(searchStr)));
            }
            return res.json(filteredLinks);
        }
        catch (error) {
            console.error('Get links error:', error);
            return res.status(500).json({ error: 'Server error fetching links.' });
        }
    },
    getLinkById: async (req, res) => {
        try {
            if (!req.user || !req.user.id) {
                return res.status(401).json({ error: 'Unauthorized.' });
            }
            const link = await db_service_1.dbService.links.findById(req.params.id);
            if (!link) {
                return res.status(404).json({ error: 'Link not found.' });
            }
            // Check access ownership
            if (link.userId.toString() !== req.user.id && !link.isPublic) {
                return res.status(403).json({ error: 'Access denied.' });
            }
            return res.json(link);
        }
        catch (error) {
            console.error('Get link by ID error:', error);
            return res.status(500).json({ error: 'Server error fetching link.' });
        }
    },
    updateLink: async (req, res) => {
        try {
            if (!req.user || !req.user.id) {
                return res.status(401).json({ error: 'Unauthorized.' });
            }
            const parsed = updateLinkSchema.safeParse(req.body);
            if (!parsed.success) {
                return res.status(400).json({ error: parsed.error.errors[0].message });
            }
            const link = await db_service_1.dbService.links.findById(req.params.id);
            if (!link) {
                return res.status(404).json({ error: 'Link not found.' });
            }
            if (link.userId.toString() !== req.user.id) {
                return res.status(403).json({ error: 'Access denied.' });
            }
            // Merge and clean tags if updated
            const updateData = { ...parsed.data };
            if (updateData.tags) {
                updateData.tags = Array.from(new Set(updateData.tags))
                    .map(t => t.trim().toLowerCase())
                    .filter(t => t.length > 0);
            }
            const updatedLink = await db_service_1.dbService.links.findByIdAndUpdate(req.params.id, updateData);
            return res.json(updatedLink);
        }
        catch (error) {
            console.error('Update link error:', error);
            return res.status(500).json({ error: 'Server error updating link.' });
        }
    },
    deleteLink: async (req, res) => {
        try {
            if (!req.user || !req.user.id) {
                return res.status(401).json({ error: 'Unauthorized.' });
            }
            const link = await db_service_1.dbService.links.findById(req.params.id);
            if (!link) {
                return res.status(404).json({ error: 'Link not found.' });
            }
            if (link.userId.toString() !== req.user.id) {
                return res.status(403).json({ error: 'Access denied.' });
            }
            // 1. Delete associated embeddings
            await db_service_1.dbService.embeddings.deleteMany({ linkId: req.params.id });
            // 2. Delete the link itself
            await db_service_1.dbService.links.findByIdAndDelete(req.params.id);
            return res.json({ message: 'Link and related knowledge chunks deleted successfully.' });
        }
        catch (error) {
            console.error('Delete link error:', error);
            return res.status(500).json({ error: 'Server error deleting link.' });
        }
    },
    getDashboardStats: async (req, res) => {
        try {
            if (!req.user || !req.user.id) {
                return res.status(401).json({ error: 'Unauthorized.' });
            }
            const userId = req.user.id;
            // Aggregations
            const links = await db_service_1.dbService.links.find({ userId });
            const chats = await db_service_1.dbService.chats.find({ userId });
            const totalLinks = links.length;
            const totalQueries = chats.length;
            // Extract unique categories & tags
            const categoryMap = {};
            const uniqueTags = new Set();
            links.forEach(l => {
                categoryMap[l.category] = (categoryMap[l.category] || 0) + 1;
                l.tags.forEach(t => uniqueTags.add(t));
            });
            const recentLinks = links.slice(0, 5); // Sorted by default new to old in find()
            return res.json({
                totalLinks,
                totalQueries,
                totalCategories: Object.keys(categoryMap).length,
                totalTags: uniqueTags.size,
                categoryBreakdown: categoryMap,
                recentLinks: recentLinks.map(l => ({
                    id: l._id,
                    title: l.title,
                    url: l.url,
                    category: l.category,
                    createdAt: l.createdAt
                })),
                recentActivity: chats.slice(-5).reverse().map(c => ({
                    type: 'chat',
                    message: `Asked: "${c.question.length > 40 ? c.question.substring(0, 40) + '...' : c.question}"`,
                    createdAt: c.createdAt
                }))
            });
        }
        catch (error) {
            console.error('Dashboard stats error:', error);
            return res.status(500).json({ error: 'Server error fetching dashboard stats.' });
        }
    },
    getRecommendations: async (req, res) => {
        try {
            if (!req.user || !req.user.id) {
                return res.status(401).json({ error: 'Unauthorized.' });
            }
            const linkId = req.params.id;
            const userId = req.user.id;
            // 1. Fetch chunks of the source link
            const sourceEmbeddings = await db_service_1.dbService.embeddings.find({ linkId });
            if (sourceEmbeddings.length === 0) {
                return res.json([]); // No vector data to compute similarity
            }
            // Compute average source embedding
            const dim = sourceEmbeddings[0].embedding.length;
            const avgSourceVec = new Array(dim).fill(0);
            sourceEmbeddings.forEach(se => {
                for (let i = 0; i < dim; i++) {
                    avgSourceVec[i] += se.embedding[i];
                }
            });
            for (let i = 0; i < dim; i++) {
                avgSourceVec[i] /= sourceEmbeddings.length;
            }
            // 2. Fetch all other chunk embeddings for this user
            const otherEmbeddings = await db_service_1.dbService.embeddings.find({
                userId,
                linkId: { $ne: linkId } // custom query matches
            });
            // Group embeddings by linkId
            const embeddingsByLink = {};
            otherEmbeddings.forEach(oe => {
                const lid = oe.linkId.toString();
                if (lid !== linkId) {
                    if (!embeddingsByLink[lid])
                        embeddingsByLink[lid] = [];
                    embeddingsByLink[lid].push(oe.embedding);
                }
            });
            // 3. Compute similarity score for each link
            const linkScores = [];
            for (const otherLid in embeddingsByLink) {
                const vectors = embeddingsByLink[otherLid];
                let maxSimilarity = 0;
                // Find max similarity between source average and other link's chunks
                vectors.forEach(v => {
                    if (v.length === dim) {
                        const sim = ai_service_1.aiService.cosineSimilarity(avgSourceVec, v);
                        if (sim > maxSimilarity)
                            maxSimilarity = sim;
                    }
                });
                linkScores.push({ linkId: otherLid, score: maxSimilarity });
            }
            // Sort by similarity descending, take top 3
            linkScores.sort((a, b) => b.score - a.score);
            const topScores = linkScores.slice(0, 3).filter(ls => ls.score > 0.2); // minimum similarity threshold
            // Fetch the Link objects
            const recommendedLinks = await Promise.all(topScores.map(score => db_service_1.dbService.links.findById(score.linkId)));
            return res.json(recommendedLinks.filter(l => l !== null));
        }
        catch (error) {
            console.error('Get recommendations error:', error);
            return res.status(500).json({ error: 'Server error getting recommendations.' });
        }
    },
    getPublicProfile: async (req, res) => {
        try {
            const username = req.params.username.toLowerCase();
            const user = await db_service_1.dbService.users.findOne({ username });
            if (!user) {
                return res.status(404).json({ error: 'User profile not found.' });
            }
            // Fetch user's public links only
            const publicLinks = await db_service_1.dbService.links.find({
                userId: user._id,
                isPublic: true
            });
            return res.json({
                username: user.username,
                createdAt: user.createdAt,
                links: publicLinks
            });
        }
        catch (error) {
            console.error('Public profile fetch error:', error);
            return res.status(500).json({ error: 'Server error loading public profile.' });
        }
    }
};
