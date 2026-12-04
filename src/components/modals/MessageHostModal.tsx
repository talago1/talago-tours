'use client';

import { useEffect, useState } from 'react';
import { X, Send, MessageSquare, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface MessageItem {
  id: string;
  sender: string;
  body: string;
  createdAt: string;
}

export default function MessageHostModal({
  tourId,
  tourTitle,
  isOpen,
  onClose,
}: {
  tourId: string;
  tourTitle: string;
  isOpen: boolean;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const [threadId, setThreadId] = useState<string>('');
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [draft, setDraft] = useState('');
  const [travelerName, setTravelerName] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.name && !travelerName) setTravelerName(user.name);
  }, [user, travelerName]);

  useEffect(() => {
    if (!isOpen || !tourId) return;
    setLoading(true);
    const savedThreadId =
      typeof window !== 'undefined' ? localStorage.getItem(`talago_inquiry_${tourId}`) || '' : '';
    const qs = savedThreadId
      ? `threadId=${encodeURIComponent(savedThreadId)}`
      : `tourId=${encodeURIComponent(tourId)}`;
    fetch(`/api/public/inquiries/thread?${qs}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.thread) {
          setThreadId(d.thread.id);
          setMessages(d.thread.messages || []);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isOpen, tourId]);

  if (!isOpen) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/public/inquiries/thread', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tourId,
          threadId: threadId || undefined,
          travelerName: travelerName.trim() || 'Traveler',
          message: draft.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not send message.');
        return;
      }
      if (data.thread) {
        setThreadId(data.thread.id);
        setMessages(data.thread.messages || []);
        try {
          localStorage.setItem(`talago_inquiry_${tourId}`, data.thread.id);
        } catch {
          /* ignore */
        }
      }
      setDraft('');
    } catch {
      setError('Network error while sending message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-[#0B1528] text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-[#00E5FF] flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5" /> Message Host / Operator
            </p>
            <p className="mt-0.5 text-xs text-slate-300 line-clamp-1">{tourTitle}</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-72 min-h-[160px] overflow-y-auto p-4 space-y-2.5 bg-[#070F1E]/60">
          {loading ? (
            <div className="flex items-center justify-center py-10 text-xs text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading conversation...
            </div>
          ) : messages.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              Ask the host or operator privately about dates, pickup, custom requests, or amenities.
            </p>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs ${
                  m.sender === 'TRAVELER'
                    ? 'ml-auto bg-[#00E5FF] text-[#070F1E] font-semibold'
                    : 'mr-auto border border-white/10 bg-white/5 text-slate-200'
                }`}
              >
                <p>{m.body}</p>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSend} className="border-t border-white/10 p-4 space-y-2.5">
          {!user && (
            <input
              type="text"
              value={travelerName}
              onChange={(e) => setTravelerName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white outline-none focus:border-[#00E5FF]"
            />
          )}
          <div className="flex gap-2">
            <input
              type="text"
              required
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write a message to the host..."
              className="flex-1 rounded-xl border border-white/10 bg-[#070F1E] px-3.5 py-2 text-xs text-white outline-none focus:border-[#00E5FF]"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              className="inline-flex items-center gap-1 rounded-xl bg-[#00E5FF] px-4 py-2 text-xs font-black text-[#070F1E] disabled:opacity-50"
            >
              {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            </button>
          </div>
          {error && <p className="text-[11px] text-rose-400">{error}</p>}
        </form>
      </div>
    </div>
  );
}
