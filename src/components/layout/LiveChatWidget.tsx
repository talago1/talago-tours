'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { MessageSquare, X, Send, Bot, UserCheck, Loader2, Sparkles } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

interface ChatMessage {
  id: string;
  sender: 'VISITOR' | 'ADMIN' | 'AI' | 'SYSTEM';
  body: string;
  createdAt: string;
}

interface RagSource {
  title: string;
  url: string;
  type: string;
}

const TOKEN_KEY = 'talago-support-token';

export default function LiveChatWidget() {
  const pathname = usePathname();
  const { language } = useLanguage();
  const isAr = language === 'ar';

  const [open, setOpen] = useState(false);
  const [token, setToken] = useState('');
  const [mode, setMode] = useState<'AI' | 'WAITING_AGENT' | 'HUMAN' | 'CLOSED'>('AI');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sources, setSources] = useState<RagSource[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const loadConversation = useCallback(async (tok: string) => {
    if (!tok) return;
    try {
      const res = await fetch(`/api/support/chat?token=${encodeURIComponent(tok)}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.conversation) {
        setMode(data.conversation.mode);
        setMessages(data.messages || []);
      }
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(TOKEN_KEY) || '';
      if (saved) setToken(saved);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!open || !token) return;
    loadConversation(token);
    const interval = setInterval(() => loadConversation(token), 6000);
    return () => clearInterval(interval);
  }, [open, token, loadConversation]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const sendMessage = async (e?: React.FormEvent, action: 'send' | 'request_human' = 'send') => {
    if (e) e.preventDefault();
    if (action === 'send' && !input.trim()) return;
    setSending(true);
    try {
      const res = await fetch('/api/support/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          visitorToken: token || undefined,
          message: action === 'send' ? input.trim() : undefined,
          language,
          pagePath: pathname,
        }),
      });
      const data = await res.json();
      if (res.ok && data.conversation) {
        if (data.conversation.visitorToken) {
          setToken(data.conversation.visitorToken);
          try {
            localStorage.setItem(TOKEN_KEY, data.conversation.visitorToken);
          } catch {
            // ignore
          }
        }
        setMode(data.conversation.mode);
        setMessages(data.messages || []);
        if (Array.isArray(data.sources) && data.sources.length > 0) setSources(data.sources);
        if (action === 'send') setInput('');
      }
    } finally {
      setSending(false);
    }
  };

  const isDetailPage = Boolean(
    pathname &&
      /^\/(tours|experiences|stays)\/[^/]+$/.test(pathname) &&
      !['checkout', 'boarding-pass', 'voucher'].includes(pathname.split('/')[2])
  );

  if (pathname?.startsWith('/checkout') || pathname?.startsWith('/tours/checkout')) {
    return null;
  }

  return (
    <>
      {open && (
        <div
          className={`fixed ${
            isDetailPage
              ? 'bottom-[calc(10rem+env(safe-area-inset-bottom))]'
              : 'bottom-[calc(8.75rem+env(safe-area-inset-bottom))]'
          } end-4 z-[96] flex h-[480px] max-h-[75vh] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-white/15 dark:bg-[#0B1528] md:bottom-24 md:end-6`}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-white/10 dark:bg-[#070F1E]">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:bg-[#00E5FF]/15 dark:text-[#00E5FF]">
                {mode === 'HUMAN' ? <UserCheck className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
              </div>
              <div>
                <p className="text-xs font-black text-slate-900 dark:text-white">
                  {isAr ? 'دعم TALAGO المباشر' : 'TALAGO Support'}
                </p>
                <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  {mode === 'HUMAN'
                    ? isAr ? 'متصل مع موظف دعم' : 'Live agent connected'
                    : mode === 'WAITING_AGENT'
                      ? isAr ? 'بانتظار موظف متصل...' : 'Waiting for online agent...'
                      : isAr ? 'مساعد ذكي (من محتوى الموقع)' : 'AI assistant (site-grounded)'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close support chat"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
            {messages.length === 0 && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
                <p className="font-bold text-slate-900 dark:text-white mb-1">
                  {isAr ? 'أهلاً بك في TALAGO!' : 'Welcome to TALAGO Support!'}
                </p>
                <p className="leading-relaxed">
                  {isAr
                    ? 'اسألني عن أي تجربة، إقامة، سعر أو سياسة منشورة في الموقع، أو اطلب التحدث مع موظف دعم مباشر.'
                    : 'Ask me about any published experience, stay, destination, or policy — or request a live support agent.'}
                </p>
              </div>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.sender === 'VISITOR' ? 'justify-end' : m.sender === 'SYSTEM' ? 'justify-center' : 'justify-start'}`}
              >
                {m.sender === 'SYSTEM' ? (
                  <span className="rounded-full bg-amber-500/15 px-3 py-1 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                    {m.body}
                  </span>
                ) : (
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                      m.sender === 'VISITOR'
                        ? 'bg-sky-600 text-white dark:bg-[#00E5FF] dark:text-[#070F1E] font-medium'
                        : 'bg-slate-100 text-slate-800 dark:bg-white/[0.08] dark:text-slate-100'
                    }`}
                  >
                    {m.sender === 'AI' && (
                      <div className="mb-1 flex items-center gap-1 text-[10px] font-bold text-sky-600 dark:text-[#00E5FF]">
                        <Bot className="h-3 w-3" /> AI
                      </div>
                    )}
                    {m.sender === 'ADMIN' && (
                      <div className="mb-1 flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                        <UserCheck className="h-3 w-3" /> Agent
                      </div>
                    )}
                    <p className="whitespace-pre-wrap">{m.body}</p>
                  </div>
                )}
              </div>
            ))}

            {sources.length > 0 && mode === 'AI' && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {sources.slice(0, 3).map((s) => (
                  <Link
                    key={s.url}
                    href={s.url}
                    className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-[10px] font-bold text-sky-700 hover:bg-sky-500/20 dark:border-[#00E5FF]/30 dark:text-[#00E5FF]"
                  >
                    {s.title}
                  </Link>
                ))}
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Handoff Bar */}
          {mode === 'AI' && (
            <div className="border-t border-slate-200 px-3 py-1.5 dark:border-white/10">
              <button
                type="button"
                disabled={sending}
                onClick={() => sendMessage(undefined, 'request_human')}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-100 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-200 dark:bg-white/[0.05] dark:text-slate-300 dark:hover:bg-white/10"
              >
                <UserCheck className="h-3.5 w-3.5" />
                {isAr ? 'التحدث مع موظف دعم مباشر' : 'Talk to a live support agent'}
              </button>
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={(e) => sendMessage(e, 'send')}
            className="flex items-center gap-2 border-t border-slate-200 p-3 dark:border-white/10"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isAr ? 'اكتب رسالتك هنا...' : 'Type your message...'}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-white/10 dark:bg-[#070F1E] dark:text-white dark:focus:border-[#00E5FF]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-600 text-white transition hover:bg-sky-500 disabled:opacity-50 dark:bg-[#00E5FF] dark:text-[#070F1E]"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </form>
        </div>
      )}

      {/* Floating Internal Support Button (Zero WhatsApp) */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={isAr ? 'فتح شات الدعم' : 'Open TALAGO support chat'}
        className={`fixed ${
          isDetailPage
            ? 'bottom-[calc(6.5rem+env(safe-area-inset-bottom))]'
            : 'bottom-[calc(5.25rem+env(safe-area-inset-bottom))]'
        } end-[calc(1rem+env(safe-area-inset-right))] z-40 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-cyan-400 text-white shadow-lg shadow-sky-500/35 transition-transform hover:scale-110 active:scale-95 dark:from-[#00E5FF] dark:to-sky-500 dark:text-[#070F1E] md:bottom-[calc(1.5rem+env(safe-area-inset-bottom))] md:end-[calc(1.5rem+env(safe-area-inset-right))]`}
      >
        {open ? <X className="h-5 w-5" /> : <MessageSquare className="h-5 w-5" />}
      </button>
    </>
  );
}
