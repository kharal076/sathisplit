import React, { useState, useRef, useEffect } from 'react';
import GlassCard from './GlassCard';

interface Message {
  role: 'user' | 'model';
  content: string;
}

interface SathiChatbotProps {
  groupId?: string;
  activeGroupExpenses?: any[];
}

export default function SathiChatbot({ groupId, activeGroupExpenses = [] }: SathiChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'model',
      content: "Namaste Yaar! 👋 I'm your SathiSplit AI budget coach. Ask me anything about your Bills, split math, or let me give your current trip/roommates spending a friendly roast! 😉"
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMessage: Message = { role: 'user', content: textToSend };
    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const chatHistory = [...messages, userMessage].map((m) => ({
        role: m.role,
        content: m.content
      }));

      const res = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messages: chatHistory,
          groupContext: {
            groupId,
            expensesCount: activeGroupExpenses.length,
            totalAmount: activeGroupExpenses.reduce((sum, e) => sum + e.amount, 0)
          }
        })
      });

      if (!res.ok) {
        throw new Error('Sathi Chat AI request failed.');
      }

      const data = await res.json();
      setMessages((prev) => [...prev, { role: 'model', content: data.response }]);
    } catch (err: any) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          content: "Ayo, my server cells are a bit saturated, but I can definitely suggest you guys keep momo splittings transparent! Let's check back in a few seconds."
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const submitForm = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendMessage(inputValue);
  };

  const quickPrompts = [
    { text: "Roast our Nepal Trip expenses! 😂", label: "🔥 Roast us" },
    { text: "Give some money-saving tips for roommates flat", label: "💡 Roommate Tips" },
    { text: "Explain Sathi split simplification logic math.", label: "🧠 How split works" }
  ];

  return (
    <div className="fixed bottom-6 right-6 z-40 font-sans">
      {/* Mini Toggle floating Button */}
      {!isOpen && (
        <button
          id="toggle_sathi_chat_btn"
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 group p-3.5 rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 shadow-xl shadow-cyan-950/40 text-zinc-950 active:scale-95 transition-all outline-none"
        >
          <span className="text-xl group-hover:animate-bounce">💬</span>
          <span className="text-xs font-bold uppercase tracking-wide">Ask Sathi AI</span>
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-950 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-900"></span>
          </span>
        </button>
      )}

      {/* Main Chat Frame */}
      {isOpen && (
        <div className="w-[340px] sm:w-[380px] h-[480px] flex flex-col bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom border-b-4 border-b-cyan-500">
          
          {/* Header */}
          <div className="p-3.5 bg-zinc-950 border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-emerald-500 to-cyan-500 flex items-center justify-center text-sm">
                🏔️
              </div>
              <div>
                <h4 className="text-white text-xs font-bold leading-none mb-0.5">Sathi AI Companion</h4>
                <p className="text-[10px] text-zinc-500 font-mono">Simulated / Active Gemini Core</p>
              </div>
            </div>
            <button
              id="close_sathi_chat_btn"
              onClick={() => setIsOpen(false)}
              className="text-zinc-500 hover:text-white transition-colors text-lg"
            >
              ✕
            </button>
          </div>

          {/* Messages list */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-zinc-950/10">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl p-3 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-white rounded-br-none border border-cyan-500/20'
                      : 'bg-white/5 text-zinc-300 rounded-bl-none border border-white/5'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white/5 border border-white/5 rounded-2xl rounded-bl-none p-3.5 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce" />
                </div>
              </div>
            )}
          </div>

          {/* Quick templates suggestions */}
          <div className="px-3 py-2 bg-zinc-950/40 border-t border-white/5">
            <div className="flex gap-1.5 overflow-x-auto scrollbar-none py-1">
              {quickPrompts.map((qp, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(qp.text)}
                  className="shrink-0 text-[10px] font-medium bg-white/5 hover:bg-white/10 active:scale-95 text-zinc-400 hover:text-white px-2.5 py-1 rounded-full border border-white/5 transition-all"
                >
                  {qp.label}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Form Footer input */}
          <form onSubmit={submitForm} className="p-3 bg-zinc-950 border-t border-white/5 flex gap-2">
            <input
              type="text"
              placeholder="Type message to SathiSplit AI..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="flex-1 bg-zinc-900 border border-white/10 text-white placeholder-zinc-500 text-xs rounded-xl px-3.5 py-2.5 outline-none focus:border-cyan-500/50"
            />
            <button
              id="send_sathi_chat_msg_btn"
              type="submit"
              disabled={isLoading || !inputValue.trim()}
              className="px-3 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 text-zinc-950 font-bold hover:opacity-90 active:scale-95 disabled:opacity-40 transition-all font-sans text-xs flex items-center justify-center shrink-0"
            >
              Send
            </button>
          </form>

        </div>
      )}
    </div>
  );
}
