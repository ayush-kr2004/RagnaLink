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
exports.scraperService = void 0;
const axios_1 = __importDefault(require("axios"));
const cheerio = __importStar(require("cheerio"));
const pdf_parse_1 = __importDefault(require("pdf-parse"));
exports.scraperService = {
    scrape: async (url) => {
        const category = exports.scraperService.detectCategory(url);
        console.log(`Scraping category: [${category}] for URL: ${url}`);
        try {
            switch (category) {
                case 'youtube':
                    return await exports.scraperService.scrapeYouTube(url);
                case 'github':
                    return await exports.scraperService.scrapeGitHub(url);
                case 'pdf':
                    return await exports.scraperService.scrapePDF(url);
                case 'twitter':
                case 'linkedin':
                    return await exports.scraperService.scrapeSocialMedia(url, category);
                default:
                    return await exports.scraperService.scrapeGenericWebsite(url);
            }
        }
        catch (error) {
            console.error(`Error scraping URL ${url}:`, error.message);
            // Fallback: return basic info so the app doesn't crash and user can edit manually
            const urlObj = new URL(url);
            return {
                title: urlObj.hostname + urlObj.pathname,
                description: 'Failed to scrape content automatically. You can edit this link to add details manually.',
                content: `Failed to scrape this website at: ${url}. Error: ${error.message}`,
                category,
                tags: [urlObj.hostname.replace('www.', '')]
            };
        }
    },
    detectCategory: (url) => {
        const lower = url.toLowerCase();
        if (lower.includes('youtube.com/') || lower.includes('youtu.be/'))
            return 'youtube';
        if (lower.includes('github.com/'))
            return 'github';
        if (lower.endsWith('.pdf') || lower.includes('/pdf/'))
            return 'pdf';
        if (lower.includes('twitter.com/') || lower.includes('x.com/'))
            return 'twitter';
        if (lower.includes('linkedin.com/'))
            return 'linkedin';
        if (lower.includes('/docs/') || lower.includes('docs.') || lower.includes('/documentation/'))
            return 'documentation';
        if (lower.includes('/blog/') || lower.includes('blog.') || lower.includes('/medium.com/'))
            return 'article';
        return 'website';
    },
    scrapeYouTube: async (url) => {
        // 1. Fetch metadata via OEmbed (YouTube official noembed endpoint)
        let title = 'YouTube Video';
        let description = '';
        try {
            const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
            const response = await axios_1.default.get(oembedUrl);
            if (response.data) {
                title = response.data.title || title;
                description = `YouTube video by ${response.data.author_name || 'Creator'}`;
            }
        }
        catch (e) {
            console.warn('OEmbed fetch failed, continuing with direct page scrape');
        }
        // 2. Fetch the watch page to get description and transcripts
        const response = await axios_1.default.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
                'Accept-Language': 'en-US,en;q=0.9'
            }
        });
        const $ = cheerio.load(response.data);
        // Fallback title from page title
        if (title === 'YouTube Video') {
            const pageTitle = $('title').text();
            title = pageTitle ? pageTitle.replace(' - YouTube', '') : title;
        }
        // Try to scrape video description from metadata tags
        const metaDescription = $('meta[name="description"]').attr('content') || $('meta[property="og:description"]').attr('content') || '';
        description = metaDescription || description || `YouTube watch link: ${url}`;
        // Transcript fetching: standard youtube transcripts are complex to extract directly from HTML without API keys,
        // but we can parse the video description and metadata, then write a placeholder content description.
        // For transcripts, we will bundle the title, description, and metadata tags as the main content body.
        const tags = ['youtube', 'video'];
        const keywords = $('meta[name="keywords"]').attr('content');
        if (keywords) {
            keywords.split(',').slice(0, 5).forEach(k => {
                const cleaned = k.trim().toLowerCase();
                if (cleaned && !tags.includes(cleaned))
                    tags.push(cleaned);
            });
        }
        const content = `[YouTube Video]
Title: ${title}
Source: ${url}
Description:
${description}

Tags: ${tags.join(', ')}`;
        return {
            title,
            description: description.substring(0, 200) + (description.length > 200 ? '...' : ''),
            content,
            category: 'youtube',
            tags
        };
    },
    scrapeGitHub: async (url) => {
        // URL format: https://github.com/owner/repo
        const regex = /github\.com\/([^/]+)\/([^/]+)/i;
        const match = url.match(regex);
        if (!match) {
            return await exports.scraperService.scrapeGenericWebsite(url);
        }
        const owner = match[1];
        const repo = match[2].split('#')[0].split('?')[0]; // Clean query/hash
        const title = `${owner}/${repo}`;
        let description = `GitHub repository for ${title}`;
        let readmeText = '';
        // Fetch README.md from raw content (try main first, then master)
        const branches = ['main', 'master'];
        for (const branch of branches) {
            try {
                const rawReadmeUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/README.md`;
                const res = await axios_1.default.get(rawReadmeUrl);
                if (res.data) {
                    readmeText = res.data;
                    break;
                }
            }
            catch (err) {
                // Continue to try next branch
            }
        }
        // Clean README content (remove Markdown markup tags to clean text)
        let cleanedReadme = readmeText
            ? readmeText
                .replace(/[#*`~_]/g, '') // remove markdown styling
                .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // remove links, keep text
                .replace(/!\[[^\]]*\]\([^)]+\)/g, '') // remove images
                .substring(0, 8000) // cap size
            : 'No README.md content found.';
        // Fetch repository description using GitHub Public API
        try {
            const apiResponse = await axios_1.default.get(`https://api.github.com/repos/${owner}/${repo}`, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
                }
            });
            if (apiResponse.data && apiResponse.data.description) {
                description = apiResponse.data.description;
            }
        }
        catch (e) {
            console.warn('GitHub API repo fetch failed (probably rate limited/private), using basic layout');
        }
        const content = `[GitHub Repository]
Repository Name: ${title}
Owner: ${owner}
Project Url: ${url}
Project Description: ${description}

--- README Content ---
${cleanedReadme}`;
        return {
            title,
            description: description.substring(0, 200) + (description.length > 200 ? '...' : ''),
            content,
            category: 'github',
            tags: ['github', 'open-source', repo.toLowerCase(), owner.toLowerCase()]
        };
    },
    scrapePDF: async (url) => {
        // Download the PDF file buffer
        const response = await axios_1.default.get(url, {
            responseType: 'arraybuffer',
            headers: {
                'Accept': 'application/pdf'
            }
        });
        const buffer = Buffer.from(response.data);
        const parsedData = await (0, pdf_parse_1.default)(buffer);
        // Parse title from path if metadata is missing
        const urlObj = new URL(url);
        const pathSegments = urlObj.pathname.split('/');
        const filename = pathSegments[pathSegments.length - 1] || 'document.pdf';
        const title = filename.replace('.pdf', '') || 'PDF Document';
        const textContent = parsedData.text || 'No text extracted from PDF.';
        const description = `PDF Document - extracted ${parsedData.numpages || 1} pages of text`;
        return {
            title,
            description,
            content: textContent,
            category: 'pdf',
            tags: ['pdf', 'document']
        };
    },
    scrapeSocialMedia: async (url, category) => {
        // Social media blocks direct scraper agents. We scrape open graph headers.
        const response = await axios_1.default.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
        });
        const $ = cheerio.load(response.data);
        const title = $('meta[property="og:title"]').attr('content') || $('title').text() || `${category.toUpperCase()} Post`;
        const description = $('meta[property="og:description"]').attr('content') || `Post shared on ${category}`;
        const content = `[${category.toUpperCase()} Post]
URL: ${url}
Title/Headline: ${title}
Description/Post Text:
${description}`;
        return {
            title,
            description: description.substring(0, 200) + (description.length > 200 ? '...' : ''),
            content,
            category,
            tags: [category, 'social-media']
        };
    },
    scrapeGenericWebsite: async (url) => {
        const response = await axios_1.default.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8'
            },
            timeout: 10000
        });
        const $ = cheerio.load(response.data);
        // Clean DOM tree
        $('script, style, nav, footer, header, iframe, link, noscript').remove();
        const title = $('title').text().trim() || $('h1').first().text().trim() || 'Untitled Webpage';
        const description = $('meta[name="description"]').attr('content') || $('meta[property="og:description"]').attr('content') || '';
        // Extract structured body content
        const contentBlocks = [];
        // Parse h1, h2, h3, p, li tags
        $('h1, h2, h3, p, li').each((_, elem) => {
            const text = $(elem).text().trim();
            // Filter out short fragments or nav links
            if (text && text.length > 15) {
                contentBlocks.push(text);
            }
        });
        const contentText = contentBlocks.join('\n\n') || 'No readable page text extracted.';
        // Generate tags based on hostname and page path
        const urlObj = new URL(url);
        const domainTag = urlObj.hostname.replace('www.', '');
        const tags = [domainTag];
        const pathSegments = urlObj.pathname.split('/').filter(s => s && s.length > 2);
        if (pathSegments.length > 0) {
            tags.push(pathSegments[0]);
        }
        return {
            title,
            description: description.substring(0, 200) || (contentText.substring(0, 200) + '...'),
            content: contentText,
            category: exports.scraperService.detectCategory(url),
            tags: tags.map(t => t.toLowerCase())
        };
    }
};
