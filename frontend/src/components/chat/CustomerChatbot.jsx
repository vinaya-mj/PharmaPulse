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
  Users
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../api/client';

export const CustomerChatbot = () => {
  const { i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'assistant',
      text: "Hello! I'm your PharmaPulse Health Assistant. I can help you understand general medicine information, explore medicine availability and learn when to seek professional medical advice. What would you like help with today?",
      timestamp: new Date().toISOString(),
      suggestions: [
        "I have a headache. Which tablet should I choose?",
        "Is Paracetamol available near me?",
        "What is Paracetamol used for and what are its side effects?",
        "When should I consult a doctor?",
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
        panel: 'customer',
        message: text,
        conversation_id: conversationId,
        lang: (i18n.language || 'en').slice(0, 2),
      });

      if (res.data?.conversation_id) {
        setConversationId(res.data.conversation_id);
      }

      const botReply = {
        id: (Date.now() + 1).toString(),
        sender: 'assistant',
        text: res.data?.reply || 'Medicine database queried successfully.',
        timestamp: res.data?.timestamp || new Date().toISOString(),
        suggestions: res.data?.suggestions || [
          "How do I reserve medicines with QR?",
          "Show generic alternatives",
          "Where are nearby pharmacies?",
        ],
      };

      setMessages((prev) => [...prev, botReply]);
    } catch (err) {
      console.error('Customer Chatbot error:', err);
      const errMsg = {
        id: (Date.now() + 1).toString(),
        sender: 'assistant',
        isError: true,
        text: 'I apologize, but I encountered a connection issue while querying live medicine records. Please try asking again.',
        timestamp: new Date().toISOString(),
        suggestions: [
          "Is Paracetamol in stock?",
          "How does QR reservation work?",
          "Find nearby pharmacies",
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
        text: "Conversation cleared. Hello! I'm your PharmaPulse Health Assistant. What general medicine or availability question can I help you with today?",
        timestamp: new Date().toISOString(),
        suggestions: [
          "I have a headache. Which tablet should I choose?",
          "Is Paracetamol available near me?",
          "When should I consult a doctor?",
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
                <span className="text-blue-600 font-bold">•</span>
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
          <code key={i} className="px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-900 font-mono text-[11px] font-bold">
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
          className="group flex items-center gap-2.5 px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-full shadow-2xl hover:shadow-blue-500/30 hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer border border-white/20"
          aria-label="Open Customer AI Assistant"
        >
          <div className="relative">
            <Users className="w-5 h-5 text-white" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-blue-400 border-2 border-white rounded-full animate-pulse" />
          </div>
          <div className="text-left hidden sm:block">
            <p className="text-xs font-black tracking-wide leading-none">Customer AI Assistant</p>
            <p className="text-[10px] text-white/80 font-medium">Medicine Search & QR Support</p>
          </div>
          <Sparkles className="w-3.5 h-3.5 text-yellow-300 ml-0.5" />
        </button>
      )}

      {isOpen && (
        <div className="w-[94vw] sm:w-[420px] max-h-[620px] h-[85vh] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200">
          <div className="px-4 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between shadow-sm flex-shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-white/15 backdrop-blur-xs flex items-center justify-center border border-white/20 shadow-xs">
                <Users className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-black tracking-tight leading-tight">PharmaPulse Health Assistant</h3>
                <div className="flex items-center gap-1.5 text-[10px] text-white/85">
                  <span className="w-1.5 h-1.5 bg-emerald-300 rounded-full animate-ping" />
                  <span>Live Medicine Inventory &amp; Safety Triage</span>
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

          <div className="px-3.5 py-1.5 bg-amber-50/90 border-b border-amber-200 text-[10px] text-amber-900 font-medium leading-snug">
            <strong>Medical Safety Disclaimer:</strong> General health information only — not a medical diagnosis or prescription. For emergencies, seek immediate medical care.
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-slate-50/50">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div key={msg.id} className={`flex items-start gap-2 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
                  {!isUser && (
                    <div className="w-7 h-7 rounded-xl bg-blue-600 text-white flex items-center justify-center flex-shrink-0 shadow-xs mt-0.5">
                      <Bot className="w-4 h-4" />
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
                          <HelpCircle className="w-3 h-3 text-blue-600" /> Suggested Inquiries:
                        </p>
                        <div className="flex flex-col gap-1">
                          {msg.suggestions.map((q, qIdx) => (
                            <button
                              key={qIdx}
                              onClick={() => handleSendMessage(q)}
                              disabled={loading}
                              className="text-left px-2.5 py-1.5 bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-950 border border-slate-200 hover:border-blue-300 rounded-xl text-[11px] font-semibold transition-all cursor-pointer flex items-center justify-between group"
                            >
                              <span className="truncate">{q}</span>
                              <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 flex-shrink-0 ml-1 transition-transform group-hover:translate-x-0.5" />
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
                <div className="w-7 h-7 rounded-xl bg-blue-600 text-white flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4 animate-spin" />
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-xs p-3 shadow-xs flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-2 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" />
                  <span className="text-xs text-slate-600 font-semibold ml-1.5">Checking PharmaPulse medicine inventory...</span>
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
              placeholder="Ask about medicines, pharmacies, QR reservation..."
              disabled={loading}
              className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-navy-950 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
            />
            <button
              onClick={() => handleSendMessage()}
              disabled={!inputMessage.trim() || loading}
              className="p-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 text-white rounded-xl transition-all cursor-pointer shadow-xs disabled:cursor-not-allowed"
              title="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
