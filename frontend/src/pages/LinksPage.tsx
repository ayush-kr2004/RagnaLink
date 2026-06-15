import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  ExternalLink,
  Sparkles,
  Trash2,
  Lock,
  Globe,
  Youtube,
  Github,
  BookOpen,
  FileText,
  Twitter,
  Linkedin,
  Tag,
  ArrowRight,
  Brain,
  X
} from 'lucide-react';
import { api } from '../services/api';
import { GlassCard } from '../components/GlassCard';

export const LinksPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || '';
  const initialSearch = searchParams.get('search') || '';

  const [links, setLinks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  
  // Selected Link details modal
  const [selectedLink, setSelectedLink] = useState<any>(null);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [loadingRecs, setLoadingRecs] = useState(false);

  const categories = [
    { name: '', label: 'All' },
    { name: 'youtube', label: 'YouTube', icon: <Youtube size={14} /> },
    { name: 'github', label: 'GitHub', icon: <Github size={14} /> },
    { name: 'article', label: 'Articles', icon: <BookOpen size={14} /> },
    { name: 'documentation', label: 'Docs', icon: <FileText size={14} /> },
    { name: 'pdf', label: 'PDFs', icon: <FileText size={14} /> },
    { name: 'twitter', label: 'Twitter/X', icon: <Twitter size={14} /> },
    { name: 'linkedin', label: 'LinkedIn', icon: <Linkedin size={14} /> },
    { name: 'website', label: 'Websites', icon: <Globe size={14} /> }
  ];

  const fetchLinks = async () => {
    setLoading(true);
    try {
      const data = await api.links.getAll({
        category: selectedCategory || undefined,
        search: searchQuery || undefined
      });
      setLinks(data);
    } catch (error) {
      console.error('Error fetching links:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLinks();
  }, [selectedCategory, searchQuery]);

  // Synchronise category from searchParams if navigated from sidebar
  useEffect(() => {
    const categoryParam = searchParams.get('category') || '';
    setSelectedCategory(categoryParam);
  }, [searchParams]);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this resource and its indexed search chunks?')) return;
    try {
      await api.links.delete(id);
      setLinks(links.filter(l => l._id !== id));
      if (selectedLink && selectedLink._id === id) {
        setSelectedLink(null);
      }
    } catch (error) {
      alert('Failed to delete link.');
    }
  };

  const handleTogglePublic = async (link: any, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const updated = await api.links.update(link._id, { isPublic: !link.isPublic });
      setLinks(links.map(l => l._id === link._id ? { ...l, isPublic: updated.isPublic } : l));
      if (selectedLink && selectedLink._id === link._id) {
        setSelectedLink({ ...selectedLink, isPublic: updated.isPublic });
      }
    } catch (error) {
      alert('Failed to toggle public state.');
    }
  };

  const handleOpenDetails = async (link: any) => {
    setSelectedLink(link);
    setLoadingRecs(true);
    setRecommendations([]);
    try {
      const recs = await api.links.getRecommendations(link._id);
      setRecommendations(recs);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    } finally {
      setLoadingRecs(false);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'youtube': return <Youtube size={16} className="text-red-500" />;
      case 'github': return <Github size={16} className="text-slate-400 dark:text-slate-300" />;
      case 'article': return <BookOpen size={16} className="text-emerald-500" />;
      case 'documentation': return <FileText size={16} className="text-blue-500" />;
      case 'pdf': return <FileText size={16} className="text-rose-500" />;
      case 'twitter': return <Twitter size={16} className="text-sky-400" />;
      case 'linkedin': return <Linkedin size={16} className="text-blue-600" />;
      default: return <Globe size={16} className="text-indigo-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-500 to-purple-500 bg-clip-text text-transparent">
          Knowledge Library
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Browse, filter, edit, or explore auto-generated AI takeaways from your saved links.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative w-full md:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchParams(prev => {
                if (e.target.value) prev.set('search', e.target.value);
                else prev.delete('search');
                return prev;
              });
            }}
            placeholder="Search keywords, titles, description, or tags..."
            className="w-full glass-input rounded-xl py-2 pl-10 pr-4 text-sm text-slate-800 dark:text-white outline-none"
          />
        </div>

        {/* Categories Scroller */}
        <div className="flex gap-2 overflow-x-auto pb-1 max-w-full no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat.name}
              onClick={() => {
                setSelectedCategory(cat.name);
                setSearchParams(prev => {
                  if (cat.name) prev.set('category', cat.name);
                  else prev.delete('category');
                  return prev;
                });
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all duration-300 ${
                selectedCategory === cat.name
                  ? 'bg-indigo-500 text-white shadow-md'
                  : 'bg-slate-500/10 text-slate-400 hover:bg-slate-500/20'
              }`}
            >
              {cat.icon}
              <span>{cat.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Links Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(n => (
            <div key={n} className="h-44 bg-slate-300 dark:bg-slate-700 rounded-2xl animate-pulse skeleton-shimmer"></div>
          ))}
        </div>
      ) : links.length === 0 ? (
        <div className="text-center py-20 glass-panel rounded-2xl">
          <FileText size={48} className="mx-auto text-slate-400 mb-3" />
          <h3 className="text-lg font-bold text-slate-500">No links found</h3>
          <p className="text-sm text-slate-400 mt-1">Try clearing your filters or adding new links in the Dashboard.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {links.map((link) => (
            <GlassCard
              key={link._id}
              hoverGlow
              onClick={() => handleOpenDetails(link)}
              className="flex flex-col justify-between h-48 group relative overflow-hidden"
            >
              <div className="space-y-2 overflow-hidden">
                {/* Upper Badge Line */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 bg-slate-500/10 text-slate-500 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider">
                    {getCategoryIcon(link.category)}
                    <span>{link.category}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    {/* Share State */}
                    <button
                      onClick={(e) => handleTogglePublic(link, e)}
                      title={link.isPublic ? 'Public: anyone can read' : 'Private: only you can read'}
                      className="p-1 rounded hover:bg-slate-500/15 text-slate-400 hover:text-indigo-400 transition-colors"
                    >
                      {link.isPublic ? <Globe size={12} className="text-indigo-400" /> : <Lock size={12} />}
                    </button>
                    {/* Trash */}
                    <button
                      onClick={(e) => handleDelete(link._id, e)}
                      title="Delete link"
                      className="p-1 rounded hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 transition-colors"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>

                {/* Title */}
                <h3 className="font-bold text-sm leading-snug group-hover:text-indigo-400 transition-colors line-clamp-2">
                  {link.title}
                </h3>

                {/* Description */}
                <p className="text-xs text-slate-500 line-clamp-2">
                  {link.description || 'No description extracted.'}
                </p>
              </div>

              {/* Lower Tags Row */}
              <div className="flex flex-wrap gap-1 mt-3 overflow-hidden h-6">
                {link.tags.slice(0, 3).map((tag: string, idx: number) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-0.5 text-[9px] font-bold bg-indigo-500/5 text-indigo-400 px-1.5 py-0.5 rounded"
                  >
                    <Tag size={8} />
                    <span>{tag}</span>
                  </span>
                ))}
                {link.tags.length > 3 && (
                  <span className="text-[8px] text-slate-400 font-bold self-center">
                    +{link.tags.length - 3} more
                  </span>
                )}
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {/* Details & AI Summary Slide-over Modal */}
      {selectedLink && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-end p-0 md:p-4">
          {/* Dismiss Overlay */}
          <div className="absolute inset-0" onClick={() => setSelectedLink(null)}></div>

          {/* Modal Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 20 }}
            className="w-full max-w-2xl bg-white dark:bg-[#0c111c] border-l border-indigo-500/10 h-full overflow-y-auto p-6 md:p-8 shadow-2xl relative z-10 md:rounded-2xl"
          >
            <button
              onClick={() => setSelectedLink(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-500/10 rounded-xl transition-colors"
            >
              <X size={20} />
            </button>

            {/* Header info */}
            <div className="space-y-3 mt-4">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 bg-indigo-500/10 text-indigo-400 px-2.5 py-0.5 rounded-lg text-xs font-bold uppercase tracking-wider">
                  {getCategoryIcon(selectedLink.category)}
                  <span>{selectedLink.category}</span>
                </span>
                <span className="text-xs text-slate-400">
                  Added on {new Date(selectedLink.createdAt).toLocaleDateString()}
                </span>
              </div>

              <h2 className="text-2xl font-black leading-snug">{selectedLink.title}</h2>
              
              <a
                href={selectedLink.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:underline"
              >
                <span>Visit Source Site</span>
                <ExternalLink size={12} />
              </a>
            </div>

            {/* AI Summary Block */}
            <div className="mt-8 space-y-6">
              <div className="space-y-2">
                <span className="text-xs font-black uppercase tracking-widest text-slate-500 flex items-center gap-1">
                  <Sparkles size={14} className="text-indigo-400" />
                  <span>AI Takeaway Summary</span>
                </span>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-semibold">
                  {selectedLink.summary || selectedLink.description}
                </p>
              </div>

              {selectedLink.keyTakeaways && selectedLink.keyTakeaways.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-black uppercase tracking-widest text-slate-500 block">
                    Key Takeaways
                  </span>
                  <ul className="space-y-2">
                    {selectedLink.keyTakeaways.map((takeaway: string, idx: number) => (
                      <li key={idx} className="flex gap-2 text-sm text-slate-700 dark:text-slate-300">
                        <span className="text-indigo-500 shrink-0 font-extrabold">•</span>
                        <span>{takeaway}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedLink.detailedSummary && (
                <div className="space-y-2">
                  <span className="text-xs font-black uppercase tracking-widest text-slate-500 block">
                    Detailed Summary
                  </span>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {selectedLink.detailedSummary}
                  </p>
                </div>
              )}

              {/* Tags block */}
              <div className="space-y-2">
                <span className="text-xs font-black uppercase tracking-widest text-slate-500 block">
                  Smart Tags
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedLink.tags.map((tag: string, idx: number) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 text-xs font-semibold bg-indigo-500/5 text-indigo-400 px-2.5 py-1 rounded-lg"
                    >
                      <Tag size={10} />
                      <span>{tag}</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Related recommendations block */}
              <div className="space-y-3 pt-6 border-t border-slate-500/10">
                <span className="text-xs font-black uppercase tracking-widest text-slate-500 flex items-center gap-1">
                  <Brain size={14} className="text-purple-400" />
                  <span>Related Curated Resources</span>
                </span>
                
                {loadingRecs ? (
                  <div className="h-16 bg-slate-300 dark:bg-slate-700 rounded-xl animate-pulse"></div>
                ) : recommendations.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">
                    No related resources found yet. As you add more links, we'll suggest matching contents.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2">
                    {recommendations.map((rec) => (
                      <div
                        key={rec._id}
                        onClick={() => handleOpenDetails(rec)}
                        className="flex items-center justify-between p-3 rounded-xl bg-slate-500/5 hover:bg-indigo-500/5 cursor-pointer border border-transparent hover:border-indigo-500/10 transition-all duration-200"
                      >
                        <div className="overflow-hidden pr-3">
                          <span className="block text-xs font-bold truncate">{rec.title}</span>
                          <span className="block text-[9px] text-slate-400 truncate">{rec.url}</span>
                        </div>
                        <ArrowRight size={14} className="text-slate-400 hover:text-indigo-400 shrink-0" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};
export default LinksPage;
