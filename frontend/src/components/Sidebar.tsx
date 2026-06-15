import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Link2,
  MessageSquare,
  LogOut,
  Sun,
  Moon,
  Brain,
  Menu,
  X,
  Youtube,
  Github,
  FileText,
  BookOpen,
  Twitter,
  Linkedin,
  Globe,
  Share2
} from 'lucide-react';

interface SidebarProps {
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  username: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ darkMode, setDarkMode, username }) => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/auth');
  };

  const navItems = [
    { to: '/', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
    { to: '/links', icon: <Link2 size={20} />, label: 'My Links' },
    { to: '/chat', icon: <MessageSquare size={20} />, label: 'AI Assistant' }
  ];

  const categories = [
    { name: 'youtube', label: 'YouTube', icon: <Youtube size={16} className="text-red-500" /> },
    { name: 'github', label: 'GitHub', icon: <Github size={16} className="text-slate-400" /> },
    { name: 'article', label: 'Blogs & Articles', icon: <BookOpen size={16} className="text-emerald-500" /> },
    { name: 'documentation', label: 'Documentation', icon: <FileText size={16} className="text-blue-500" /> },
    { name: 'pdf', label: 'PDFs', icon: <FileText size={16} className="text-rose-500" /> },
    { name: 'twitter', label: 'Twitter/X', icon: <Twitter size={16} className="text-sky-400" /> },
    { name: 'linkedin', label: 'LinkedIn', icon: <Linkedin size={16} className="text-blue-600" /> },
    { name: 'website', label: 'Websites', icon: <Globe size={16} className="text-violet-500" /> }
  ];

  return (
    <>
      {/* Mobile Menu Toggle */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-2 rounded-xl glass-panel text-indigo-500"
        >
          {isOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 glass-panel border-r border-indigo-500/10 flex flex-col justify-between p-6 transition-transform duration-300 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col gap-8 overflow-y-auto pr-1">
          {/* Logo Header */}
          <div className="flex items-center gap-3 mt-8 lg:mt-0">
            <div className="p-2.5 bg-indigo-500 rounded-xl shadow-lg shadow-indigo-500/30 flex items-center justify-center">
              <Brain size={22} className="text-white" />
            </div>
            <div>
              <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-indigo-500 to-purple-500 bg-clip-text text-transparent">
                2nd-Mind
              </span>
              <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                Second Brain RAG
              </span>
            </div>
          </div>

          {/* Main Navigation */}
          <nav className="flex flex-col gap-1.5">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-3 mb-2">
              Main menu
            </span>
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setIsOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-300 font-medium ${
                    isActive
                      ? 'bg-indigo-500/10 text-indigo-500 border-l-2 border-indigo-500 pl-4'
                      : 'text-slate-500 hover:bg-indigo-500/5 hover:text-indigo-400'
                  }`
                }
              >
                {item.icon}
                <span className="text-sm">{item.label}</span>
              </NavLink>
            ))}
          </nav>

          {/* Category Filter Indicators */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-3 mb-2">
              Categories
            </span>
            {categories.map((cat) => (
              <div
                key={cat.name}
                onClick={() => {
                  setIsOpen(false);
                  navigate(`/links?category=${cat.name}`);
                }}
                className="flex items-center justify-between px-3 py-1.5 rounded-lg text-slate-500 hover:text-indigo-400 hover:bg-indigo-500/5 cursor-pointer transition-all duration-200"
              >
                <div className="flex items-center gap-2.5">
                  {cat.icon}
                  <span className="text-xs font-medium">{cat.label}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-6 pt-4 border-t border-slate-500/10 flex flex-col gap-4">
          {/* User profile sharing */}
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-indigo-500/5">
            <div className="overflow-hidden">
              <span className="block text-xs font-semibold truncate">@{username}</span>
              <span className="block text-[10px] text-slate-500">Public profile active</span>
            </div>
            <button
              onClick={() => {
                const url = `${window.location.origin}/u/${username}`;
                navigator.clipboard.writeText(url);
                alert(`Public profile link copied: ${url}`);
              }}
              title="Copy public link"
              className="p-1.5 rounded-lg hover:bg-indigo-500/15 text-indigo-500 transition-colors"
            >
              <Share2 size={14} />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            {/* Theme Toggle */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl hover:bg-slate-500/10 text-slate-500 hover:text-indigo-500 transition-all duration-300"
            >
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
              <span className="text-xs font-medium">{darkMode ? 'Light' : 'Dark'}</span>
            </button>

            {/* Logout */}
            <button
              onClick={handleLogout}
              className="py-2 px-3 rounded-xl hover:bg-rose-500/10 text-slate-500 hover:text-rose-500 transition-all duration-300 flex items-center justify-center gap-2"
              title="Logout"
            >
              <LogOut size={18} />
              <span className="text-xs font-medium">Log out</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
export default Sidebar;
