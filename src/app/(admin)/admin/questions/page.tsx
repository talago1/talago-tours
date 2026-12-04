'use client';

import { useEffect, useState } from 'react';
import { HelpCircle, CheckCircle2, EyeOff, Loader2, Send } from 'lucide-react';

interface QuestionItem {
  id: string;
  tourId: string;
  customerName: string;
  question: string;
  answer: string | null;
  answeredBy: string | null;
  isPublic: boolean;
  createdAt: string;
}

export default function AdminQuestionsPage() {
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'PUBLISHED'>('ALL');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const loadQuestions = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/questions', { cache: 'no-store' });
      const data = await res.json();
      const list: QuestionItem[] = Array.isArray(data.questions) ? data.questions : [];
      setQuestions(list);
      const initialDrafts: Record<string, string> = {};
      list.forEach((q) => {
        initialDrafts[q.id] = q.answer || '';
      });
      setDrafts(initialDrafts);
    } catch {
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, []);

  const handleSave = async (id: string, isPublic: boolean) => {
    setSavingId(id);
    try {
      const res = await fetch('/api/admin/questions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          answer: drafts[id] ?? '',
          isPublic,
        }),
      });
      if (res.ok) {
        const { question } = await res.json();
        setQuestions((prev) => prev.map((item) => (item.id === id ? question : item)));
      }
    } finally {
      setSavingId(null);
    }
  };

  const filtered = questions.filter((q) => {
    if (filter === 'PENDING') return !q.isPublic;
    if (filter === 'PUBLISHED') return q.isPublic;
    return true;
  });

  const pendingCount = questions.filter((q) => !q.isPublic).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2.5">
            <HelpCircle className="h-6 w-6 text-[#00E5FF]" />
            <span>Listing Q&amp;A Moderation</span>
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Answer traveler questions and publish helpful Q&amp;A directly on tour &amp; stay pages.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-1">
          {(['ALL', 'PENDING', 'PUBLISHED'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                filter === tab
                  ? 'bg-[#00E5FF] text-[#070F1E]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab === 'ALL' ? `All (${questions.length})` : tab === 'PENDING' ? `Pending (${pendingCount})` : `Published (${questions.length - pendingCount})`}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-400">
          <Loader2 className="h-6 w-6 animate-spin mr-2" />
          <span>Loading questions...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-10 text-center text-sm text-slate-400">
          No traveler questions in this filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((q) => (
            <div
              key={q.id}
              className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-bold text-white">{q.customerName}</span>
                  <span className="text-xs text-slate-500">
                    {new Date(q.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    q.isPublic
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-amber-500/15 text-amber-300'
                  }`}
                >
                  {q.isPublic ? (
                    <>
                      <CheckCircle2 className="h-3 w-3" /> Published
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3 w-3" /> Pending Review
                    </>
                  )}
                </span>
              </div>

              <p className="text-sm font-medium text-slate-200">{q.question}</p>

              <div className="space-y-2">
                <textarea
                  rows={2}
                  value={drafts[q.id] ?? ''}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder="Write an official Talago Concierge answer..."
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF]/50 focus:outline-none"
                />
                <div className="flex items-center justify-end gap-2">
                  {q.isPublic && (
                    <button
                      type="button"
                      disabled={savingId === q.id}
                      onClick={() => handleSave(q.id, false)}
                      className="rounded-xl border border-white/10 px-3.5 py-2 text-xs font-bold text-slate-300 hover:bg-white/5 disabled:opacity-50"
                    >
                      Unpublish
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={savingId === q.id || !(drafts[q.id] ?? '').trim()}
                    onClick={() => handleSave(q.id, true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#00E5FF] px-4 py-2 text-xs font-black text-[#070F1E] hover:bg-[#00E5FF]/90 disabled:opacity-50"
                  >
                    {savingId === q.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    <span>{q.isPublic ? 'Update Answer' : 'Publish Answer'}</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
