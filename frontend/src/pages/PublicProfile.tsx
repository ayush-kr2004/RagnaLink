import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  Brain,
  Globe,
  ExternalLink,
  Search,
  Sparkles,
  Youtube,
  Github,
  BookOpen,
  FileText,
  Twitter,
  Linkedin,
  Tag,
  Sun,
  Moon
} from 'lucide-react';
import { api } from '../services/api';
import { GlassCard } from '../components/GlassCard';

export const PublicProfile: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Category filtering
  const [selectedCategory, setSelectedCategory] = useState('');
  
  // Public Chat Interface
  const [chatQuery, setChatQuery] = useState('');
  const [chatAnswer, setChatAnswer] = useState<string | null>(null);
  const [citations, setCitations] = useState<any[]>([]);
  const [isAsking, setIsAsking] = useState(false);

  // Dark mode locally for visitor profile page
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('theme') === 'dark' || 
      (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const loadProfile = async () => {
    if (!username) return;
    setLoading(true);
    try {
      const data = await api.public.getProfile(username);
      setProfile(data);
      setError('');
    } catch (err: any) {
      setError(err.message || 'Failed to load public profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, [username]);

  const handleAskQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatQuery.trim() || !username) return;

    setIsAsking(true);
    setChatAnswer(null);
    setCitations([]);

    try {
      const res = await api.public.askQuestion(username, chatQuery);
      setChatAnswer(res.answer);
      setCitations(res.citations || []);
    } catch (err: any) {
      setChatAnswer(err.message || 'Failed to search public database.');
    } finally {
      setIsAsking(false);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'youtube': return <Youtube size={14} className="text-red-500" />;
      case 'github': return <Github size={14} className="text-slate-400 dark:text-slate-300" />;
      case 'article': return <BookOpen size={14} className="text-emerald-500" />;
      case 'documentation': return <FileText size={14} className="text-blue-500" />;
      case 'pdf': return <FileText size={14} className="text-rose-500" />;
      case 'twitter': return <Twitter size={14} className="text-sky-400" />;
      case 'linkedin': return <Linkedin size={14} className="text-blue-600" />;
      default: return <Globe size={14} className="text-indigo-500" />;
    }
  };

  const categories = [
    { name: '', label: 'All' },
    { name: 'youtube', label: 'YouTube' },
    { name: 'github', label: 'GitHub' },
    { name: 'article', label: 'Articles' },
    { name: 'documentation', label: 'Docs' },
    { name: 'pdf', label: 'PDFs' },
    { name: 'twitter', label: 'Twitter/X' },
    { name: 'linkedin', label: 'LinkedIn' },
    { name: 'website', label: 'Websites' }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#070b13] flex items-center justify-center p-4">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm font-semibold text-slate-500">Loading public brain...</span>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#070b13] flex items-center justify-center p-4 text-center">
        <GlassCard className="max-w-md w-full border-white/5 shadow-2xl">
          <Globe size={48} className="mx-auto text-rose-500 mb-4 animate-bounce" />
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Profile Not Found</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">{error || 'This user profile is empty or private.'}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 bg-indigo-500 hover:bg-indigo-600 text-white px-5 py-2 rounded-xl text-sm font-semibold transition-colors"
          >
            Retry
          </button>
        </GlassCard>
      </div>
    );
  }

  const filteredLinks = selectedCategory
    ? profile.links.filter((l: any) => l.category === selectedCategory)
    : profile.links;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070b13] text-slate-800 dark:text-slate-100 transition-colors duration-300 relative overflow-hidden pb-12">
      {/* Background ambient blurring glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-500/10 dark:bg-indigo-500/5 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-500/10 dark:bg-purple-500/5 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Floating Theme Switcher */}
      <div className="absolute top-4 right-4 z-50">
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="p-2 rounded-xl glass-panel text-slate-500 hover:text-indigo-500 transition-colors"
        >
          {darkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>

      <div className="max-w-6xl w-full mx-auto px-4 md:px-6 pt-12 space-y-8 z-10 relative">
        {/* Banner Profile Header */}
        <GlassCard className="border-indigo-500/10 bg-gradient-to-br from-indigo-500/5 to-purple-500/5 p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-indigo-500 text-white rounded-2xl shadow-lg shadow-indigo-500/30 flex items-center justify-center shrink-0">
              <Brain size={32} />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-500 to-purple-500 bg-clip-text text-transparent">
                @{profile.username}
              </h1>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest flex items-center gap-1.5 mt-1">
                <Globe size={12} className="text-indigo-400" />
                <span>Public Knowledge Base</span>
              </span>
            </div>
          </div>

          <div className="text-left md:text-right text-xs text-slate-500">
            <span>Joined on {new Date(profile.createdAt).toLocaleDateString()}</span>
          </div>
        </GlassCard>

        {/* Public Chat box */}
        <GlassCard className="border-indigo-500/15 relative overflow-hidden">
          <h3 className="text-base font-bold flex items-center gap-2 mb-2">
            <Sparkles size={18} className="text-indigo-400 animate-pulse" />
            <span>Chat with @{profile.username}'s Knowledge Base</span>
          </h3>
          <p className="text-xs text-slate-500 mb-6">
            Ask questions derived directly from the public articles, repos, and videos shared below.
          </p>

          <form onSubmit={handleAskQuestion} className="flex gap-2 relative">
            <input
              type="text"
              value={chatQuery}
              onChange={(e) => setChatQuery(e.target.value)}
              placeholder={`Ask @${profile.username}'s second brain...`}
              required
              className="flex-1 glass-input rounded-xl py-3 pl-4 pr-12 text-sm outline-none text-slate-800 dark:text-white"
            />
            <button
              type="submit"
              disabled={isAsking}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg transition-colors flex items-center justify-center disabled:opacity-50"
            >
              {isAsking ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <Search size={16} />
              )}
            </button>
          </form>

          {/* Answer Display */}
          {chatAnswer && (
            <div className="mt-6 border-t border-slate-500/10 pt-6">
              <div className="bg-indigo-500/5 rounded-xl p-5 border border-indigo-500/10">
                <span className="block text-xs font-bold uppercase tracking-wider text-indigo-400 mb-2">Response</span>
                <p className="text-sm leading-relaxed whitespace-pre-line text-slate-700 dark:text-slate-300">
                  {chatAnswer}
                </p>

                {citations.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-slate-500/10">
                    <span className="block text-xs font-bold text-slate-500 mb-2 font-semibold">Sources referenced:</span>
                    <div className="flex flex-wrap gap-2">
                      {citations.map((cit, idx) => (
                        <a
                          key={idx}
                          href={cit.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[10px] bg-slate-500/10 hover:bg-indigo-500/15 text-indigo-400 px-2 py-1 rounded-md transition-colors"
                        >
                          <span>[{idx + 1}] {cit.title}</span>
                          <ExternalLink size={8} />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </GlassCard>

        {/* Public Links Layout */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <span>Shared Resources</span>
              <span className="bg-indigo-500/10 text-indigo-400 text-xs font-bold px-2 py-0.5 rounded-full">
                {profile.links.length}
              </span>
            </h2>

            {/* Categories scroll tabs */}
            <div className="flex gap-2 overflow-x-auto pb-1 max-w-full no-scrollbar">
              {categories.map((cat) => (
                <button
                  key={cat.name}
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all duration-300 ${
                    selectedCategory === cat.name
                      ? 'bg-indigo-500 text-white shadow-md'
                      : 'bg-slate-500/10 text-slate-400 hover:bg-slate-500/20'
                  }`}
                >
                  <span>{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          {filteredLinks.length === 0 ? (
            <div className="text-center py-20 glass-panel rounded-2xl">
              <Globe size={48} className="mx-auto text-slate-400 mb-3" />
              <h3 className="text-lg font-bold text-slate-500">No public resources</h3>
              <p className="text-sm text-slate-400 mt-1">This category has no shared resources yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredLinks.map((link: any) => (
                <GlassCard
                  key={link._id}
                  hoverGlow
                  className="flex flex-col justify-between h-48 group relative overflow-hidden"
                >
                  <div className="space-y-2 overflow-hidden">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 bg-slate-500/10 text-slate-500 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider">
                        {getCategoryIcon(link.category)}
                        <span>{link.category}</span>
                      </div>
                      
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        title="Visit external site"
                        className="p-1 rounded hover:bg-slate-500/15 text-slate-400 hover:text-indigo-400 transition-colors"
                      >
                        <ExternalLink size={12} />
                      </a>
                    </div>

                    <h3 className="font-bold text-sm leading-snug group-hover:text-indigo-400 transition-colors line-clamp-2">
                      {link.title}
                    </h3>

                    <p className="text-xs text-slate-500 line-clamp-2">
                      {link.description || 'No description extracted.'}
                    </p>
                  </div>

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
        </div>
      </div>
    </div>
  );
};
export default PublicProfile;
