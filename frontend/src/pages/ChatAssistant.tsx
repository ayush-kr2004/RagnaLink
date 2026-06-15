import React, { useState, useEffect, useRef } from 'react';
import { Send, Sparkles, Brain, ArrowUpRight, HelpCircle, MessageSquare } from 'lucide-react';
import { api } from '../services/api';
import { GlassCard } from '../components/GlassCard';

interface IMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  citations?: Array<{ title: string; url: string }>;
  createdAt?: Date;
}

export const ChatAssistant: React.FC = () => {
  const [messages, setMessages] = useState<IMessage[]>([]);
  const [inputVal, setInputVal] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const loadChatHistory = async () => {
    try {
      const data = await api.chat.getHistory();
      setHistory(data);
      
      // If there is history, preload the messages
      if (data.length > 0) {
        const preloadedMessages: IMessage[] = [];
        data.forEach((chat: any) => {
          preloadedMessages.push(
            { id: `${chat._id}-q`, role: 'user', text: chat.question },
            { id: `${chat._id}-a`, role: 'assistant', text: chat.answer, citations: chat.citations }
          );
        });
        setMessages(preloadedMessages);
      } else {
        // Welcome message
        setMessages([
          {
            id: 'welcome',
            role: 'assistant',
            text: "Hello! I am your Second Brain AI. I can answer any questions based on the YouTube videos, GitHub repositories, PDFs, and articles you've saved. Ask me anything!"
          }
        ]);
      }
    } catch (err) {
      console.error('Failed to load chat history:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadChatHistory();
  }, []);

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim() || isLoading) return;

    const userQuery = inputVal.trim();
    setInputVal('');
    
    // Add user message immediately
    const userMsgId = Math.random().toString(36).substring(7);
    setMessages(prev => [...prev, { id: userMsgId, role: 'user', text: userQuery }]);
    
    setIsLoading(true);

    try {
      const res = await api.chat.ask(userQuery);
      setMessages(prev => [
        ...prev,
        {
          id: res._id,
          role: 'assistant',
          text: res.answer,
          citations: res.citations
        }
      ]);
      // Update sidebar history list
      setHistory(prev => [...prev, res]);
    } catch (err: any) {
      setMessages(prev => [
        ...prev,
        {
          id: Math.random().toString(),
          role: 'assistant',
          text: err.message || 'Apologies, I encountered an issue searching your knowledge index. Please check your setup.'
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuggestClick = (suggestion: string) => {
    setInputVal(suggestion);
  };

  const suggestions = [
    "Summarize all my saved articles.",
    "What are the main takeaways from my YouTube links?",
    "Compare the different concepts in my saved repos.",
    "Find details about React Authentication methods."
  ];

  return (
    <div className="h-[calc(100vh-8rem)] flex gap-6">
      {/* Sidebar Thread List - Desktop only */}
      <GlassCard className="hidden md:flex flex-col w-64 h-full p-4 overflow-y-auto border-indigo-500/5">
        <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-3 px-2 flex items-center gap-1.5">
          <MessageSquare size={14} className="text-indigo-400" />
          <span>Recent Conversations</span>
        </h3>
        
        {loadingHistory ? (
          <div className="space-y-2">
            {[1, 2, 3].map(n => (
              <div key={n} className="h-10 bg-slate-300 dark:bg-slate-700/50 rounded-lg animate-pulse"></div>
            ))}
          </div>
        ) : history.length === 0 ? (
          <p className="text-xs text-slate-400 italic px-2">No queries recorded yet.</p>
        ) : (
          <div className="space-y-1.5 overflow-y-auto flex-1 pr-1">
            {history.slice().reverse().map((chat) => (
              <div
                key={chat._id}
                onClick={() => {
                  // Load that specific chat pair
                  setMessages([
                    { id: `${chat._id}-q`, role: 'user', text: chat.question },
                    { id: `${chat._id}-a`, role: 'assistant', text: chat.answer, citations: chat.citations }
                  ]);
                }}
                className="p-2.5 rounded-lg bg-slate-500/5 hover:bg-indigo-500/10 cursor-pointer border border-transparent hover:border-indigo-500/10 transition-all duration-200"
              >
                <span className="block text-xs font-bold truncate">{chat.question}</span>
                <span className="block text-[9px] text-slate-400 mt-0.5">
                  {new Date(chat.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      {/* Main Chat Assistant View */}
      <GlassCard className="flex-1 h-full flex flex-col justify-between p-4 md:p-6 overflow-hidden border-indigo-500/5">
        {/* Chat Messages Log */}
        <div className="flex-1 overflow-y-auto space-y-6 pr-2 mb-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {/* Avatar Indicator */}
              {msg.role === 'assistant' && (
                <div className="p-2 w-8 h-8 rounded-xl bg-indigo-500 text-white flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/20">
                  <Brain size={16} />
                </div>
              )}

              {/* Chat Bubble */}
              <div className="max-w-[85%] md:max-w-[70%] space-y-2">
                <div
                  className={`rounded-2xl p-4 text-sm leading-relaxed border ${
                    msg.role === 'user'
                      ? 'bg-indigo-500 text-white border-indigo-400/20 rounded-tr-none'
                      : 'bg-slate-500/5 dark:bg-slate-800/40 text-slate-800 dark:text-slate-100 border-indigo-500/5 rounded-tl-none'
                  }`}
                >
                  <p className="whitespace-pre-line">{msg.text}</p>
                </div>

                {/* Citation Resources */}
                {msg.citations && msg.citations.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pl-1.5">
                    {msg.citations.map((cit, idx) => (
                      <a
                        key={idx}
                        href={cit.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[10px] font-bold bg-indigo-500/5 hover:bg-indigo-500/15 text-indigo-400 border border-indigo-500/10 px-2 py-0.5 rounded transition-colors"
                      >
                        <span>Source {idx + 1}: {cit.title}</span>
                        <ArrowUpRight size={10} />
                      </a>
                    ))}
                  </div>
                )}
              </div>

              {msg.role === 'user' && (
                <div className="p-2 w-8 h-8 rounded-xl bg-slate-500/10 text-indigo-500 flex items-center justify-center shrink-0 border border-indigo-500/10 font-bold text-xs uppercase">
                  U
                </div>
              )}
            </div>
          ))}

          {/* Model Loading Bubble */}
          {isLoading && (
            <div className="flex gap-3.5 justify-start">
              <div className="p-2 w-8 h-8 rounded-xl bg-indigo-500 text-white flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/20">
                <Brain size={16} />
              </div>
              <div className="bg-slate-500/5 border border-indigo-500/5 rounded-2xl rounded-tl-none p-4 max-w-[70%] flex items-center gap-2">
                <span className="text-xs text-slate-400 italic font-medium flex items-center gap-2">
                  <Sparkles size={12} className="text-indigo-400 animate-pulse" />
                  <span>Retrieving chunks & generating response...</span>
                </span>
                <div className="flex gap-1 shrink-0">
                  <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggestion Chips (only when chat is empty or fresh) */}
        {messages.length === 1 && !isLoading && (
          <div className="mb-4">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-2 px-1 flex items-center gap-1">
              <HelpCircle size={12} />
              <span>Suggested Prompts</span>
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {suggestions.map((sug, i) => (
                <div
                  key={i}
                  onClick={() => handleSuggestClick(sug)}
                  className="p-3 text-xs bg-slate-500/5 hover:bg-indigo-500/10 cursor-pointer rounded-xl border border-indigo-500/5 hover:border-indigo-500/10 text-slate-500 dark:text-slate-400 hover:text-indigo-400 transition-all duration-200 font-medium"
                >
                  {sug}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Chat Input Area */}
        <form onSubmit={handleSend} className="flex gap-2">
          <input
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder="Ask a question about your saved links..."
            required
            disabled={isLoading}
            className="flex-1 glass-input rounded-xl py-3 px-4 text-sm text-slate-800 dark:text-white outline-none"
          />
          <button
            type="submit"
            disabled={isLoading || !inputVal.trim()}
            className="p-3 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 text-white rounded-xl transition-colors flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/20 active:scale-[0.98]"
          >
            <Send size={18} />
          </button>
        </form>
      </GlassCard>
    </div>
  );
};
export default ChatAssistant;
