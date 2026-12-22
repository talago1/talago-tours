'use client';

import { useState, useEffect, useCallback } from 'react';
import { Bot, UserCheck, Send, CheckCircle2, RefreshCw, MessageSquare, Clock, Loader2 } from 'lucide-react';

interface Msg {
  id: string;
  sender: 'VISITOR' | 'ADMIN' | 'AI' | 'SYSTEM';
  body: string;
  createdAt: string;
}

interface Conv {
  id: string;
  visitorName?: string | null;
  visitorEmail?: string | null;
  lastPagePath?: string | null;
  mode: 'AI' | 'WAITING_AGENT' | 'HUMAN' | 'CLOSED';
  status: string;
  lastMessageAt: string;
  messages: Msg[];
  booking?: { bookingReference: string; customerName: string; status: string } | null;
}

export default function AdminInboxPage() {
  const [conversations, setConversations] = useState<Conv[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'ALL' | 'WAITING_AGENT' | 'AI' | 'HUMAN' | 'CLOSED'>('ALL');
  const [reply, setReply] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [agentOnline, setAgentOnline] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/inbox');
      if (res.ok) {
        const d = await res.json();
        setConversations(d.conversations || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 7000);
    return () => clearInterval(t);
  }, [load]);

  const runAction = async (conversationId: string, action: string, message?: string) => {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/inbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId, action, message }),
      });
      if (res.ok) {
        if (action === 'reply') setReply('');
        await load();
      }
    } finally {
      setBusy(false);
    }
  };

  const filtered = conversations.filter((c) => filter === 'ALL' || c.mode === filter);
  const selected = conversations.find((c) => c.id === selectedId) || filtered[0] || null;
  const waitingCount = conversations.filter((c) => c.mode === 'WAITING_AGENT').length;

  return (
    <div className="min-h-screen bg-slate-50 px-5 py-6 text-slate-900 dark:bg-[#070F1E] dark:text-white">
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.25em] text-sky-600 dark:text-[#00E5FF]">
              Internal Support Hub
            </p>
            <h1 className="text-2xl font-black mt-1">
              Live Support Inbox {waitingCount > 0 && <span className="ml-2 rounded-full bg-rose-500 px-2.5 py-0.5 text-xs text-white">{waitingCount} Waiting</span>}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setAgentOnline((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold ${
                agentOnline
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-300 bg-slate-200 text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-400'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${agentOnline ? 'bg-emerald-500' : 'bg-slate-400'}`} />
              {agentOnline ? 'Online for Handoffs' : 'Away'}
            </button>
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold hover:bg-slate-100 dark:border-white/10 dark:bg-[#0B1528] dark:hover:bg-white/10"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {(['ALL', 'WAITING_AGENT', 'AI', 'HUMAN', 'CLOSED'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                filter === f
                  ? 'bg-sky-600 text-white dark:bg-[#00E5FF] dark:text-[#070F1E]'
                  : 'border border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-[#0B1528] dark:text-slate-300'
              }`}
            >
              {f.replace('_', ' ')}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Conversation List */}
          <div className="lg:col-span-4 space-y-2 max-h-[65vh] overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-12 text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500 dark:border-white/10 dark:bg-[#0B1528]">
                <MessageSquare className="mx-auto h-8 w-8 mb-2 opacity-40" />
                No conversations in this queue.
              </div>
            ) : (
              filtered.map((c) => {
                const last = c.messages[c.messages.length - 1];
                const isActive = selected?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedId(c.id)}
                    className={`w-full text-left rounded-2xl border p-4 transition ${
                      isActive
                        ? 'border-sky-500 bg-sky-50 dark:border-[#00E5FF]/60 dark:bg-[#00E5FF]/10'
                        : 'border-slate-200 bg-white hover:border-slate-300 dark:border-white/10 dark:bg-[#0B1528]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-black truncate">
                        {c.visitorName || c.booking?.customerName || c.visitorEmail || 'Website Visitor'}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          c.mode === 'WAITING_AGENT'
                            ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300'
                            : c.mode === 'HUMAN'
                              ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                              : c.mode === 'AI'
                                ? 'bg-sky-500/15 text-sky-700 dark:text-[#00E5FF]'
                                : 'bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-400'
                        }`}
                      >
                        {c.mode.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                      {last?.body || 'No messages yet'}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                      <span className="truncate">{c.lastPagePath || '/'}</span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <Clock className="h-3 w-3" />
                        {new Date(c.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Active Thread */}
          <div className="lg:col-span-8 flex flex-col h-[65vh] rounded-3xl border border-slate-200 bg-white overflow-hidden dark:border-white/10 dark:bg-[#0B1528]">
            {!selected ? (
              <div className="flex flex-1 items-center justify-center text-xs text-slate-400">
                Select a conversation to view or reply.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-white/10">
                  <div>
                    <h2 className="text-sm font-black">
                      {selected.visitorName || selected.booking?.customerName || 'Website Visitor'}
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Page: {selected.lastPagePath || '/'}
                      {selected.booking && ` · Booking ${selected.booking.bookingReference}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {selected.mode !== 'HUMAN' && selected.mode !== 'CLOSED' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => runAction(selected.id, 'accept')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                      >
                        <UserCheck className="h-3.5 w-3.5" /> Accept Chat
                      </button>
                    )}
                    {selected.mode === 'HUMAN' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => runAction(selected.id, 'return_to_ai')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-bold text-sky-700 dark:text-[#00E5FF]"
                      >
                        <Bot className="h-3.5 w-3.5" /> Return to AI
                      </button>
                    )}
                    {selected.mode !== 'CLOSED' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => runAction(selected.id, 'close')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-600 dark:border-white/15 dark:text-slate-300"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-3 text-xs">
                  {selected.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`flex ${m.sender === 'ADMIN' ? 'justify-end' : m.sender === 'SYSTEM' ? 'justify-center' : 'justify-start'}`}
                    >
                      {m.sender === 'SYSTEM' ? (
                        <span className="rounded-full bg-amber-500/15 px-3 py-1 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                          {m.body}
                        </span>
                      ) : (
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 ${
                            m.sender === 'ADMIN'
                              ? 'bg-sky-600 text-white dark:bg-[#00E5FF] dark:text-[#070F1E]'
                              : m.sender === 'AI'
                                ? 'border border-sky-500/30 bg-sky-50 text-slate-800 dark:bg-[#00E5FF]/10 dark:text-slate-100'
                                : 'bg-slate-100 text-slate-800 dark:bg-white/[0.08] dark:text-slate-100'
                          }`}
                        >
                          <div className="mb-0.5 text-[10px] font-black opacity-70">{m.sender}</div>
                          <p className="whitespace-pre-wrap leading-relaxed">{m.body}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (reply.trim()) runAction(selected.id, 'reply', reply.trim());
                  }}
                  className="flex items-center gap-2 border-t border-slate-200 p-4 dark:border-white/10"
                >
                  <input
                    type="text"
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    placeholder="Write a live reply (automatically pauses AI for this chat)..."
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs focus:border-sky-500 focus:outline-none dark:border-white/10 dark:bg-[#070F1E] dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={busy || !reply.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-black text-white hover:bg-sky-500 disabled:opacity-50 dark:bg-[#00E5FF] dark:text-[#070F1E]"
                  >
                    <Send className="h-3.5 w-3.5" /> Send
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
