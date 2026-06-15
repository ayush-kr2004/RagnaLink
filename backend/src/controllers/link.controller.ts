import { Response } from 'express';
import { z } from 'zod';
import { IAuthRequest } from '../middleware/auth.middleware';
import { dbService } from '../services/db.service';
import { scraperService } from '../services/scraper.service';
import { aiService } from '../services/ai.service';

const createLinkSchema = z.object({
  url: z.string().url('Invalid URL format'),
  category: z.string().optional(),
  tags: z.array(z.string()).optional(),
  isPublic: z.boolean().optional()
});

const updateLinkSchema = z.object({
  title: z.string().min(1, 'Title cannot be empty').optional(),
  description: z.string().optional(),
  category: z.string().optional(),
  tags: z.array(z.string()).optional(),
  isPublic: z.boolean().optional()
});

export const linkController = {
  createLink: async (req: IAuthRequest, res: Response) => {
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
      const scraped = await scraperService.scrape(url);

      // 2. Generate AI summaries, detailed takeaways, categorise & tag content
      const aiResult = await aiService.generateMetadata(
        scraped.title,
        scraped.description,
        scraped.content,
        customCategory || scraped.category
      );

      // Merge tags (user custom tags + auto AI tags)
      const mergedTags = Array.from(new Set([...userTags, ...aiResult.tags]))
        .map(t => t.trim().toLowerCase())
        .filter(t => t.length > 0);

      // 3. Create the Link in DB
      const newLink = await dbService.links.create({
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
      const chunks = aiService.chunkText(scraped.content);
      console.log(`Generated ${chunks.length} text chunks for link ID ${newLink._id}`);

      if (chunks.length > 0) {
        const embeddingsToInsert = [];
        
        for (const chunk of chunks) {
          try {
            const vector = await aiService.generateEmbedding(chunk);
            embeddingsToInsert.push({
              linkId: newLink._id,
              userId,
              chunk,
              embedding: vector
            });
          } catch (embedError) {
            console.error(`Error embedding chunk:`, embedError);
            // Continue with other chunks if one fails
          }
        }

        if (embeddingsToInsert.length > 0) {
          await dbService.embeddings.insertMany(embeddingsToInsert);
          console.log(`Indexed ${embeddingsToInsert.length} embeddings successfully.`);
        }
      }

      return res.status(201).json(newLink);
    } catch (error: any) {
      console.error('Create link error:', error);
      return res.status(500).json({ error: 'Server error processing and saving link.' });
    }
  },

  getLinks: async (req: IAuthRequest, res: Response) => {
    try {
      if (!req.user || !req.user.id) {
        return res.status(401).json({ error: 'Unauthorized.' });
      }

      const { category, tag, search } = req.query;
      const query: any = { userId: req.user.id };

      if (category) {
        query.category = category.toString();
      }

      if (tag) {
        query.tags = { $in: [tag.toString().toLowerCase()] };
      }

      const allLinks = await dbService.links.find(query);

      // Manual client-side keyword search if 'search' query is present
      // Covers JSON DB fallback and MongoDB keyword matching
      let filteredLinks = allLinks;
      if (search) {
        const searchStr = search.toString().toLowerCase();
        filteredLinks = allLinks.filter(l => 
          l.title.toLowerCase().includes(searchStr) ||
          l.description.toLowerCase().includes(searchStr) ||
          l.tags.some(t => t.toLowerCase().includes(searchStr))
        );
      }

      return res.json(filteredLinks);
    } catch (error: any) {
      console.error('Get links error:', error);
      return res.status(500).json({ error: 'Server error fetching links.' });
    }
  },

  getLinkById: async (req: IAuthRequest, res: Response) => {
    try {
      if (!req.user || !req.user.id) {
        return res.status(401).json({ error: 'Unauthorized.' });
      }

      const link = await dbService.links.findById(req.params.id);
      if (!link) {
        return res.status(404).json({ error: 'Link not found.' });
      }

      // Check access ownership
      if (link.userId.toString() !== req.user.id && !link.isPublic) {
        return res.status(403).json({ error: 'Access denied.' });
      }

      return res.json(link);
    } catch (error: any) {
      console.error('Get link by ID error:', error);
      return res.status(500).json({ error: 'Server error fetching link.' });
    }
  },

  updateLink: async (req: IAuthRequest, res: Response) => {
    try {
      if (!req.user || !req.user.id) {
        return res.status(401).json({ error: 'Unauthorized.' });
      }

      const parsed = updateLinkSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors[0].message });
      }

      const link = await dbService.links.findById(req.params.id);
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

      const updatedLink = await dbService.links.findByIdAndUpdate(req.params.id, updateData);
      return res.json(updatedLink);
    } catch (error: any) {
      console.error('Update link error:', error);
      return res.status(500).json({ error: 'Server error updating link.' });
    }
  },

  deleteLink: async (req: IAuthRequest, res: Response) => {
    try {
      if (!req.user || !req.user.id) {
        return res.status(401).json({ error: 'Unauthorized.' });
      }

      const link = await dbService.links.findById(req.params.id);
      if (!link) {
        return res.status(404).json({ error: 'Link not found.' });
      }

      if (link.userId.toString() !== req.user.id) {
        return res.status(403).json({ error: 'Access denied.' });
      }

      // 1. Delete associated embeddings
      await dbService.embeddings.deleteMany({ linkId: req.params.id });

      // 2. Delete the link itself
      await dbService.links.findByIdAndDelete(req.params.id);

      return res.json({ message: 'Link and related knowledge chunks deleted successfully.' });
    } catch (error: any) {
      console.error('Delete link error:', error);
      return res.status(500).json({ error: 'Server error deleting link.' });
    }
  },

  getDashboardStats: async (req: IAuthRequest, res: Response) => {
    try {
      if (!req.user || !req.user.id) {
        return res.status(401).json({ error: 'Unauthorized.' });
      }

      const userId = req.user.id;

      // Aggregations
      const links = await dbService.links.find({ userId });
      const chats = await dbService.chats.find({ userId });

      const totalLinks = links.length;
      const totalQueries = chats.length;

      // Extract unique categories & tags
      const categoryMap: { [key: string]: number } = {};
      const uniqueTags = new Set<string>();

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
    } catch (error: any) {
      console.error('Dashboard stats error:', error);
      return res.status(500).json({ error: 'Server error fetching dashboard stats.' });
    }
  },

  getRecommendations: async (req: IAuthRequest, res: Response) => {
    try {
      if (!req.user || !req.user.id) {
        return res.status(401).json({ error: 'Unauthorized.' });
      }

      const linkId = req.params.id;
      const userId = req.user.id;

      // 1. Fetch chunks of the source link
      const sourceEmbeddings = await dbService.embeddings.find({ linkId });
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
      const otherEmbeddings = await dbService.embeddings.find({ 
        userId, 
        linkId: { $ne: linkId } as any // custom query matches
      });

      // Group embeddings by linkId
      const embeddingsByLink: { [linkId: string]: number[][] } = {};
      otherEmbeddings.forEach(oe => {
        const lid = oe.linkId.toString();
        if (lid !== linkId) {
          if (!embeddingsByLink[lid]) embeddingsByLink[lid] = [];
          embeddingsByLink[lid].push(oe.embedding);
        }
      });

      // 3. Compute similarity score for each link
      const linkScores: Array<{ linkId: string; score: number }> = [];

      for (const otherLid in embeddingsByLink) {
        const vectors = embeddingsByLink[otherLid];
        let maxSimilarity = 0;
        
        // Find max similarity between source average and other link's chunks
        vectors.forEach(v => {
          if (v.length === dim) {
            const sim = aiService.cosineSimilarity(avgSourceVec, v);
            if (sim > maxSimilarity) maxSimilarity = sim;
          }
        });

        linkScores.push({ linkId: otherLid, score: maxSimilarity });
      }

      // Sort by similarity descending, take top 3
      linkScores.sort((a, b) => b.score - a.score);
      const topScores = linkScores.slice(0, 3).filter(ls => ls.score > 0.2); // minimum similarity threshold

      // Fetch the Link objects
      const recommendedLinks = await Promise.all(
        topScores.map(score => dbService.links.findById(score.linkId))
      );

      return res.json(recommendedLinks.filter(l => l !== null));
    } catch (error: any) {
      console.error('Get recommendations error:', error);
      return res.status(500).json({ error: 'Server error getting recommendations.' });
    }
  },

  getPublicProfile: async (req: IAuthRequest, res: Response) => {
    try {
      const username = req.params.username.toLowerCase();
      
      const user = await dbService.users.findOne({ username });
      if (!user) {
        return res.status(404).json({ error: 'User profile not found.' });
      }

      // Fetch user's public links only
      const publicLinks = await dbService.links.find({ 
        userId: user._id, 
        isPublic: true 
      });

      return res.json({
        username: user.username,
        createdAt: user.createdAt,
        links: publicLinks
      });
    } catch (error: any) {
      console.error('Public profile fetch error:', error);
      return res.status(500).json({ error: 'Server error loading public profile.' });
    }
  }
};
