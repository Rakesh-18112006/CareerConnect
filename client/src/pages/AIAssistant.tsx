import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  Bot,
  Send,
  User,
  Sparkles,
  History,
  Trash2,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
  Lightbulb,
  ExternalLink,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
}

export const AIAssistant: React.FC = () => {
  const { student } = useAuth();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyId, setHistoryId] = useState<string | undefined>(undefined);
  const [historyList, setHistoryList] = useState<any[]>([]);
  const [apiKeyConfigured, setApiKeyConfigured] = useState<boolean>(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Suggested prompts tailored to student's branch
  const suggestedPrompts = [
    `What top PSUs and core companies hire ${student?.branch || 'ECE'} graduates?`,
    `Suggest 3 standout resume mini-projects for ${student?.currentYear || 'B.Tech-3'} students.`,
    `How should I prepare for GATE in ${student?.branch || 'ECE'} along with semester exams?`,
    `Explain the career roadmap and salary differences between front-end RTL and physical design.`,
  ];

  // Fetch student chat history threads
  const fetchHistories = async () => {
    try {
      const res = await api.get('/ai/history');
      if (res.data?.success) {
        setHistoryList(res.data.histories || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchHistories();

    // Initial greeting
    setMessages([
      {
        id: 'initial',
        role: 'model',
        content: `Hello ${student?.fullName || 'RGUKT Student'}! 👋 I am your dedicated RGUKT Career Connect AI Counselor. 

I'm aware that you are studying **${student?.branch} Engineering** at **${student?.campus}** in **${student?.currentYear}**.

How can I help you today? You can ask me about:
- Core technical domains and required skillsets
- Government jobs (ISRO, BEL, DRDO, APPSC) & GATE preparation
- Private tech roles, semiconductor careers, and internships
- Resume improvements and project recommendations`,
        timestamp: new Date().toISOString(),
      },
    ]);
  }, [student]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendPrompt = async (textToSend?: string) => {
    const q = textToSend || prompt;
    if (!q.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: q.trim(),
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setPrompt('');
    setLoading(true);

    try {
      const res = await api.post('/ai/chat', {
        prompt: q.trim(),
        historyId,
      });

      if (res.data?.success) {
        const botMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'model',
          content: res.data.reply,
          timestamp: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, botMsg]);
        setHistoryId(res.data.historyId);
        setApiKeyConfigured(res.data.apiKeyConfigured);
        fetchHistories();
      }
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: '⚠️ Apologies, I could not process that query. Please verify server connectivity or try again in a moment.',
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadThread = async (tId: string) => {
    try {
      setLoading(true);
      const res = await api.get(`/ai/history/${tId}`);
      if (res.data?.success && res.data.history) {
        setHistoryId(tId);
        setMessages(
          res.data.history.messages.map((m: any, i: number) => ({
            id: i.toString(),
            role: m.role,
            content: m.content,
            timestamp: m.timestamp,
          }))
        );
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleNewChat = () => {
    setHistoryId(undefined);
    setMessages([
      {
        id: 'new',
        role: 'model',
        content: `Starting a fresh career guidance conversation for ${student?.fullName} (${student?.branch} - ${student?.campus}). What would you like to discuss?`,
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-indigo-600 mb-1">
            <Bot className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-wider">
              RGUKT AI Career Guidance
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            AI Career Assistant & Mentor
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Trained with RGUKT engineering curriculum, official PSU patterns, and career domain roadmaps.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleNewChat}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition flex items-center space-x-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>New Conversation</span>
          </button>
        </div>
      </div>

      {/* Main Chat Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Chat Threads Sidebar */}
        <div className="hidden lg:block lg:col-span-1 bg-white p-4 rounded-3xl border border-slate-200/80 shadow-sm space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-slate-800">
            <div className="flex items-center space-x-1.5">
              <History className="w-4 h-4 text-slate-500" />
              <span>Previous Discussions</span>
            </div>
            <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded-full text-slate-600">
              {historyList.length}
            </span>
          </div>

          <div className="space-y-1.5 max-h-[500px] overflow-y-auto">
            {historyList.length === 0 ? (
              <div className="text-xs text-slate-400 py-6 text-center">
                No past conversations yet.
              </div>
            ) : (
              historyList.map((h) => (
                <div
                  key={h._id}
                  onClick={() => handleLoadThread(h._id)}
                  className={`p-2.5 rounded-xl text-xs font-medium cursor-pointer transition flex items-center justify-between ${
                    historyId === h._id
                      ? 'bg-blue-50 text-blue-700 font-bold'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <span className="truncate pr-2">{h.title}</span>
                  <span className="text-[10px] text-slate-400 flex-shrink-0">
                    {new Date(h.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Chat Box (3 Cols) */}
        <div className="lg:col-span-3 bg-white rounded-3xl border border-slate-200/80 shadow-sm flex flex-col h-[650px] overflow-hidden">
          {/* Chat Messages Log */}
          <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-slate-50/50">
            {messages.map((m) => {
              const isBot = m.role === 'model';
              return (
                <div
                  key={m.id}
                  className={`flex items-start space-x-3 ${isBot ? '' : 'flex-row-reverse space-x-reverse'}`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 text-white font-bold text-xs shadow-md ${
                      isBot ? 'bg-indigo-600' : 'bg-slate-900'
                    }`}
                  >
                    {isBot ? <Bot className="w-4 h-4" /> : student?.fullName?.charAt(0) || 'U'}
                  </div>

                  <div
                    className={`p-4 rounded-2xl max-w-2xl text-xs sm:text-sm leading-relaxed ${
                      isBot
                        ? 'bg-white border border-slate-200/80 text-slate-800 shadow-sm prose prose-sm'
                        : 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{m.content}</div>
                    <div
                      className={`text-[10px] mt-2 pt-1 border-t text-right ${
                        isBot ? 'border-slate-100 text-slate-400' : 'border-blue-500 text-blue-200'
                      }`}
                    >
                      {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center text-white">
                  <Bot className="w-4 h-4 animate-pulse" />
                </div>
                <div className="p-3 bg-white border border-slate-200 rounded-2xl text-xs text-slate-500 flex items-center space-x-2 shadow-sm">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600" />
                  <span>Analyzing RGUKT curriculum and formulating guidance...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Prompt Suggestions */}
          <div className="px-4 py-2.5 bg-white border-t border-slate-100 flex items-center space-x-2 overflow-x-auto text-xs">
            <Lightbulb className="w-4 h-4 text-amber-500 flex-shrink-0" />
            {suggestedPrompts.map((s, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendPrompt(s)}
                className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-full whitespace-nowrap text-[11px] font-medium transition"
              >
                {s}
              </button>
            ))}
          </div>

          {/* Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendPrompt();
            }}
            className="p-4 bg-white border-t border-slate-200 flex items-center space-x-3"
          >
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={`Ask a question regarding ${student?.branch} careers, jobs, roadmaps, or interview prep...`}
              className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
            />
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              className="p-3 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl shadow-md shadow-blue-500/20 transition disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

