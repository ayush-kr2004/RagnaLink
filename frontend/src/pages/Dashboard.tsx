import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Search,
  Sparkles,
  Link2,
  Layers,
  MessageSquare,
  Tags,
  ExternalLink,
  Clock,
  Youtube,
  Github,
  Globe,
  FileText,
  AlertCircle,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
import { api } from '../services/api';
import { GlassCard } from '../components/GlassCard';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Quick Ingest URL Form
  const [urlInput, setUrlInput] = useState('');
  const [ingestState, setIngestState] = useState<'idle' | 'scraping' | 'indexing' | 'success' | 'error'>('idle');
  const [ingestMsg, setIngestMsg] = useState('');

  // Direct AI Search Query
  const [searchQuery, setSearchQuery] = useState('');
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [citations, setCitations] = useState<any[]>([]);
  const [isSearchingAI, setIsSearchingAI] = useState(false);

  const loadStats = async () => {
    try {
      const data = await api.dashboard.getStats();
      setStats(data);
      setError('');
    } catch (err: any) {
      setError('Failed to load dashboard metrics.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;

    setIngestState('scraping');
    setIngestMsg('Fetching webpage content and parsing text...');

    try {
      // Create Link triggers Scraping + Meta AI summary + Chunking + Vector index
      setIngestState('indexing');
      setIngestMsg('Generating vector embeddings and indexing chunks...');
      
      await api.links.create({ url: urlInput });
      
      setIngestState('success');
      setIngestMsg('Successfully saved and indexed in your second brain!');
      setUrlInput('');
      
      // Reload stats after 1.5s
      setTimeout(() => {
        setIngestState('idle');
        setIngestMsg('');
        loadStats();
      }, 2000);
    } catch (err: any) {
      setIngestState('error');
      setIngestMsg(err.message || 'Failed to parse the link.');
      setTimeout(() => {
        setIngestState('idle');
      }, 5000);
    }
  };

  const handleAISearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearchingAI(true);
    setAiAnswer(null);
    setCitations([]);

    try {
      const res = await api.chat.ask(searchQuery);
      setAiAnswer(res.answer);
      setCitations(res.citations || []);
    } catch (err: any) {
      setAiAnswer('An error occurred while scanning your knowledge base. Please try again.');
    } finally {
      setIsSearchingAI(false);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'youtube': return <Youtube size={16} className="text-red-400" />;
      case 'github': return <Github size={16} className="text-slate-400" />;
      case 'pdf': return <FileText size={16} className="text-rose-400" />;
      default: return <Globe size={16} className="text-indigo-400" />;
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="h-10 w-48 bg-slate-300 dark:bg-slate-700 rounded-lg"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(n => (
            <div key={n} className="h-32 bg-slate-300 dark:bg-slate-700 rounded-2xl"></div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-96 bg-slate-300 dark:bg-slate-700 rounded-2xl"></div>
          <div className="h-96 bg-slate-300 dark:bg-slate-700 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {error && (
        <div className="flex items-center gap-2 text-rose-400 text-xs bg-rose-500/10 border border-rose-500/20 p-4 rounded-xl">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-500 to-purple-500 bg-clip-text text-transparent">
            My Second Brain
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Access your curated links, extracted articles, and semantically indexed summaries.
          </p>
        </div>
      </div>

      {/* Stats Counter Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <GlassCard hoverGlow onClick={() => navigate('/links')} className="flex items-center gap-4">
          <div className="p-3 bg-indigo-500/10 text-indigo-500 rounded-xl">
            <Link2 size={24} />
          </div>
          <div>
            <span className="block text-2xl font-black">{stats.totalLinks}</span>
            <span className="block text-xs text-slate-500 font-semibold uppercase tracking-wider">Total Links</span>
          </div>
        </GlassCard>

        <GlassCard hoverGlow onClick={() => navigate('/chat')} className="flex items-center gap-4">
          <div className="p-3 bg-purple-500/10 text-purple-500 rounded-xl">
            <MessageSquare size={24} />
          </div>
          <div>
            <span className="block text-2xl font-black">{stats.totalQueries}</span>
            <span className="block text-xs text-slate-500 font-semibold uppercase tracking-wider">AI Queries</span>
          </div>
        </GlassCard>

        <GlassCard hoverGlow className="flex items-center gap-4">
          <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-xl">
            <Layers size={24} />
          </div>
          <div>
            <span className="block text-2xl font-black">{stats.totalCategories}</span>
            <span className="block text-xs text-slate-500 font-semibold uppercase tracking-wider">Categories</span>
          </div>
        </GlassCard>

        <GlassCard hoverGlow className="flex items-center gap-4">
          <div className="p-3 bg-amber-500/10 text-amber-500 rounded-xl">
            <Tags size={24} />
          </div>
          <div>
            <span className="block text-2xl font-black">{stats.totalTags}</span>
            <span className="block text-xs text-slate-500 font-semibold uppercase tracking-wider">Smart Tags</span>
          </div>
        </GlassCard>
      </div>

      {/* Main RAG Search Box */}
      <GlassCard className="relative overflow-hidden border-indigo-500/20 shadow-lg bg-gradient-to-br from-indigo-500/5 to-purple-500/5">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-[80px] pointer-events-none"></div>
        
        <div className="max-w-2xl mx-auto py-4 text-center">
          <h2 className="text-xl font-bold flex items-center justify-center gap-2 mb-2">
            <Sparkles size={20} className="text-indigo-400 animate-pulse" />
            <span>Search Your Curated Knowledge</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
            Ask questions like "What are the core takeaways from the React Auth blogs I saved?"
          </p>

          <form onSubmit={handleAISearch} className="flex gap-2 relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ask anything stored in your second brain..."
              required
              className="flex-1 glass-input rounded-xl py-3 pl-4 pr-12 text-sm text-slate-800 dark:text-white outline-none"
            />
            <button
              type="submit"
              disabled={isSearchingAI}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg transition-colors flex items-center justify-center disabled:opacity-50"
            >
              {isSearchingAI ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <Search size={16} />
              )}
            </button>
          </form>
        </div>

        {/* AI Answer slide out */}
        <AnimatePresence>
          {aiAnswer && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-6 border-t border-slate-500/10 pt-6 max-w-3xl mx-auto"
            >
              <div className="bg-indigo-500/5 rounded-xl p-5 border border-indigo-500/10">
                <span className="block text-xs font-bold uppercase tracking-wider text-indigo-400 mb-2">AI Answer</span>
                <p className="text-sm leading-relaxed whitespace-pre-line text-slate-700 dark:text-slate-300">
                  {aiAnswer}
                </p>

                {citations.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-slate-500/10">
                    <span className="block text-xs font-bold text-slate-500 mb-2">Sources referenced:</span>
                    <div className="flex flex-wrap gap-2">
                      {citations.map((cit, idx) => (
                        <a
                          key={idx}
                          href={cit.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] bg-slate-500/10 hover:bg-indigo-500/15 text-indigo-400 px-2 py-1 rounded-md transition-colors"
                        >
                          <span>[{idx + 1}] {cit.title}</span>
                          <ExternalLink size={10} />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </GlassCard>

      {/* Split Ingest and Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Add Link */}
        <GlassCard className="lg:col-span-1 h-fit">
          <h3 className="text-lg font-bold flex items-center gap-2 mb-4">
            <Plus size={18} className="text-indigo-400" />
            <span>Quick Add Link</span>
          </h3>

          <form onSubmit={handleQuickAdd} className="space-y-4">
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Paste URL
              </label>
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://example.com/article"
                required
                disabled={ingestState !== 'idle'}
                className="w-full glass-input rounded-xl py-2 px-3 text-sm text-slate-800 dark:text-white outline-none"
              />
            </div>

            {/* Ingestion progress states */}
            <AnimatePresence mode="wait">
              {ingestState !== 'idle' && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className={`flex items-start gap-2.5 p-3 rounded-xl text-xs ${
                    ingestState === 'success'
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : ingestState === 'error'
                      ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                  }`}
                >
                  {ingestState === 'success' && <CheckCircle2 size={16} className="shrink-0 mt-0.5" />}
                  {ingestState === 'error' && <AlertCircle size={16} className="shrink-0 mt-0.5" />}
                  {(ingestState === 'scraping' || ingestState === 'indexing') && (
                    <div className="w-4 h-4 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin shrink-0 mt-0.5"></div>
                  )}
                  <span>{ingestMsg}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="submit"
              disabled={ingestState === 'scraping' || ingestState === 'indexing'}
              className="w-full bg-indigo-500 hover:bg-indigo-600 text-white font-semibold py-2 rounded-xl text-sm transition-colors active:scale-[0.98] flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <span>Ingest Link</span>
              <ArrowRight size={14} />
            </button>
          </form>
        </GlassCard>

        {/* Recent Activity Library */}
        <GlassCard className="lg:col-span-2">
          <h3 className="text-lg font-bold flex items-center gap-2 mb-4">
            <Clock size={18} className="text-indigo-400" />
            <span>Recent Activity</span>
          </h3>

          <div className="space-y-4">
            {stats.recentLinks.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6">
                Your brain repository is empty. Add a link to get started!
              </p>
            ) : (
              <div className="divide-y divide-slate-500/15">
                {stats.recentLinks.map((link: any) => (
                  <div key={link.id} className="py-3 flex items-center justify-between gap-4 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className="p-2 bg-indigo-500/10 rounded-lg shrink-0">
                        {getCategoryIcon(link.category)}
                      </div>
                      <div className="overflow-hidden">
                        <span
                          onClick={() => navigate(`/links?search=${encodeURIComponent(link.title)}`)}
                          className="block text-sm font-semibold truncate hover:text-indigo-400 cursor-pointer"
                        >
                          {link.title}
                        </span>
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[10px] text-slate-400 flex items-center gap-0.5 hover:underline"
                        >
                          <span>{link.url.substring(0, 50)}...</span>
                          <ExternalLink size={8} />
                        </a>
                      </div>
                    </div>

                    <span className="text-[10px] text-slate-400 shrink-0 font-medium">
                      {new Date(link.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
export default Dashboard;
