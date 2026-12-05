import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Send,
  Sparkles,
  Bot,
  User,
  Trash2,
  ChevronRight,
  HelpCircle,
  Minimize2,
  ShieldCheck
} from 'lucide-react';
import api from '../../api/client';

export const AdminChatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'assistant',
      text: "Hello Administrator! I am your State Regulatory & Governance Assistant. I can help you verify pharmacy Form 20/21 documents, issue statewide medicine recalls, inspect shortage heatmaps, and analyze regional supply balances. What would you like to review?",
      timestamp: new Date().toISOString(),
      suggestions: [
        "Which pharmacies are awaiting licence verification?",
        "How do I review uploaded pharmacy documents?",
        "How do I issue and enforce a statewide medicine recall?",
        "Explain the Shortage Risk Heatmap and regional supply balance.",
      ],
    },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const handleOpenChatbot = () => setIsOpen(true);
    window.addEventListener('open-chatbot', handleOpenChatbot);
    return () => window.removeEventListener('open-chatbot', handleOpenChatbot);
  }, []);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, loading]);

  const handleSendMessage = async (textToSend = null) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || loading) return;

    const userMsg = {
      id: Date.now().toString(),
      sender: 'user',
      text,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputMessage('');
    setLoading(true);

    try {
      const res = await api.post('/chat/message', {
        panel: 'admin',
        message: text,
        conversation_id: conversationId,
      });

      if (res.data?.conversation_id) {
        setConversationId(res.data.conversation_id);
      }

      const botReply = {
        id: (Date.now() + 1).toString(),
        sender: 'assistant',
        text: res.data?.reply || 'Administrative records reviewed.',
        timestamp: res.data?.timestamp || new Date().toISOString(),
        suggestions: res.data?.suggestions || [
          "Show pending pharmacy verifications",
          "Issue a statewide medicine recall",
          "Open Shortage Risk Heatmap",
        ],
      };

      setMessages((prev) => [...prev, botReply]);
    } catch (err) {
      console.error('Admin Chatbot error:', err);
      const errMsg = {
        id: (Date.now() + 1).toString(),
        sender: 'assistant',
        isError: true,
        text: 'I apologize, but I encountered an issue querying administrative records. Please try asking again.',
        timestamp: new Date().toISOString(),
        suggestions: [
          "Which pharmacies are pending verification?",
          "How do I issue a medicine recall?",
          "View Shortage Heatmap",
        ],
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearChat = () => {
    setConversationId(null);
    setMessages([
      {
        id: 'welcome',
        sender: 'assistant',
        text: "Conversation cleared. Hello Administrator! What state regulatory or platform oversight questions can I answer?",
        timestamp: new Date().toISOString(),
        suggestions: [
          "Which pharmacies are awaiting licence verification?",
          "How do I review uploaded pharmacy documents?",
          "How do I issue and enforce a statewide medicine recall?",
          "Explain the Shortage Risk Heatmap and regional supply balance.",
        ],
      },
    ]);
  };

  const renderMessageContent = (text) => {
    if (!text) return null;
    const lines = text.split('\n');
    return (
      <div className="space-y-1.5 text-xs leading-relaxed">
        {lines.map((line, idx) => {
          if (line.startsWith('### ')) {
            return (
              <h4 key={idx} className="font-extrabold text-navy-950 pt-1 text-xs">
                {line.replace('### ', '')}
              </h4>
            );
          }
          if (line.startsWith('• ') || line.startsWith('- ') || line.startsWith('* ')) {
            return (
              <div key={idx} className="flex items-start gap-1.5 pl-1">
                <span className="text-amber-600 font-bold">•</span>
                <span>{renderFormattedSpans(line.substring(2))}</span>
              </div>
            );
          }
          return <p key={idx}>{renderFormattedSpans(line)}</p>;
        })}
      </div>
    );
  };

  const renderFormattedSpans = (str) => {
    const parts = str.split(/(\*\*.*?\*\*|`.*?`)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={i} className="font-extrabold text-navy-950">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code key={i} className="px-1.5 py-0.5 rounded-md bg-slate-100 text-amber-900 font-mono text-[11px] font-bold">
            {part.slice(1, -1)}
          </code>
        );
      }
      return part;
    });
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 font-sans">
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="group flex items-center gap-2.5 px-4 py-3 bg-gradient-to-r from-slate-800 to-navy-950 hover:from-slate-700 hover:to-navy-900 text-white rounded-full shadow-2xl hover:shadow-navy-900/40 hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer border border-white/20"
          aria-label="Open Admin AI Assistant"
        >
          <div className="relative">
            <ShieldCheck className="w-5 h-5 text-amber-400" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-amber-400 border-2 border-white rounded-full animate-pulse" />
          </div>
          <div className="text-left hidden sm:block">
            <p className="text-xs font-black tracking-wide leading-none">Admin AI Assistant</p>
            <p className="text-[10px] text-white/80 font-medium">Licence & Recalls Oversight</p>
          </div>
          <Sparkles className="w-3.5 h-3.5 text-amber-300 ml-0.5" />
        </button>
      )}

      {isOpen && (
        <div className="w-[94vw] sm:w-[420px] max-h-[620px] h-[85vh] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200">
          <div className="px-4 py-3.5 bg-gradient-to-r from-slate-800 to-navy-950 text-white flex items-center justify-between shadow-sm flex-shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-white/15 backdrop-blur-xs flex items-center justify-center border border-white/20 shadow-xs">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <h3 className="text-sm font-black tracking-tight leading-tight">Admin AI Assistant</h3>
                <div className="flex items-center gap-1.5 text-[10px] text-white/85">
                  <span className="w-1.5 h-1.5 bg-amber-400 rounded-full animate-ping" />
                  <span>State Drug Control Network Active</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={handleClearChat}
                className="p-1.5 rounded-xl hover:bg-white/15 text-white/80 hover:text-white transition-colors cursor-pointer"
                title="Clear conversation"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-xl hover:bg-white/15 text-white/80 hover:text-white transition-colors cursor-pointer"
                title="Minimize assistant"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="px-3.5 py-1.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-[11px]">
            <span className="font-bold text-navy-950">State Drug Regulatory Oversight</span>
            <span className="text-[10px] text-amber-900 font-extrabold bg-amber-100 px-2 py-0.5 rounded-md border border-amber-200">
              ● Admin Context
            </span>
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-slate-50/50">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div key={msg.id} className={`flex items-start gap-2 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
                  {!isUser && (
                    <div className="w-7 h-7 rounded-xl bg-slate-800 text-amber-400 flex items-center justify-center flex-shrink-0 shadow-xs mt-0.5">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-[84%] rounded-2xl p-3 shadow-xs ${
                      isUser
                        ? 'bg-navy-900 text-white rounded-tr-xs'
                        : msg.isError
                        ? 'bg-rose-50 text-rose-900 border border-rose-200 rounded-tl-xs'
                        : 'bg-white text-slate-800 border border-slate-200/90 rounded-tl-xs'
                    }`}
                  >
                    {isUser ? <p className="text-xs whitespace-pre-wrap">{msg.text}</p> : renderMessageContent(msg.text)}

                    {!isUser && msg.suggestions && msg.suggestions.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-1.5">
                        <p className="text-[10px] uppercase tracking-wider font-extrabold text-slate-400 flex items-center gap-1">
                          <HelpCircle className="w-3 h-3 text-amber-600" /> Regulatory Actions:
                        </p>
                        <div className="flex flex-col gap-1">
                          {msg.suggestions.map((q, qIdx) => (
                            <button
                              key={qIdx}
                              onClick={() => handleSendMessage(q)}
                              disabled={loading}
                              className="text-left px-2.5 py-1.5 bg-slate-50 hover:bg-amber-50 text-slate-700 hover:text-amber-950 border border-slate-200 hover:border-amber-300 rounded-xl text-[11px] font-semibold transition-all cursor-pointer flex items-center justify-between group"
                            >
                              <span className="truncate">{q}</span>
                              <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-600 flex-shrink-0 ml-1 transition-transform group-hover:translate-x-0.5" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <span className={`block text-[9px] mt-1 text-right ${isUser ? 'text-white/60' : 'text-slate-400'}`}>
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex items-start gap-2 animate-in fade-in duration-200">
                <div className="w-7 h-7 rounded-xl bg-slate-800 text-amber-400 flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4 animate-spin" />
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-xs p-3 shadow-xs flex items-center gap-2">
                  <span className="w-2 h-2 bg-amber-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-2 h-2 bg-amber-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-2 h-2 bg-amber-500 rounded-full animate-bounce" />
                  <span className="text-xs text-slate-600 font-semibold ml-1.5">Checking state verification records...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 flex-shrink-0">
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              placeholder="Ask about verifications, Form 20/21, recalls, shortage map..."
              disabled={loading}
              className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-navy-950 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500 focus:bg-white transition-all"
            />
            <button
              onClick={() => handleSendMessage()}
              disabled={!inputMessage.trim() || loading}
              className="p-2.5 bg-slate-800 hover:bg-slate-900 disabled:bg-slate-200 text-white rounded-xl transition-all cursor-pointer shadow-xs disabled:cursor-not-allowed"
              title="Send message"
            >
              <Send className="w-4 h-4 text-amber-400" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
