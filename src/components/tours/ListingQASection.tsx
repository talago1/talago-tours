'use client';

import { useState, useEffect } from 'react';
import { HelpCircle, MessageCircleQuestion, Send, CheckCircle2 } from 'lucide-react';

interface QAItem {
  id: string;
  customerName: string;
  question: string;
  answer: string | null;
  answeredBy: string | null;
  createdAt: string;
}

export default function ListingQASection({ tourId }: { tourId: string }) {
  const [questions, setQuestions] = useState<QAItem[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [question, setQuestion] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/public/questions?tourId=${encodeURIComponent(tourId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.questions) setQuestions(d.questions);
      })
      .catch(() => {});
  }, [tourId]);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || question.trim().length < 8) return;
    setSubmitting(true);
    setSubmittedMsg(null);
    try {
      const res = await fetch('/api/public/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tourId, customerName: customerName.trim() || 'Traveler', question }),
      });
      if (res.ok) {
        setQuestion('');
        setSubmittedMsg('Question sent! Our concierge or host will reply shortly.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-3xl border border-white/10 bg-[#0B1528] p-6 sm:p-8 space-y-6">
      <div className="flex items-center gap-2.5">
        <MessageCircleQuestion className="h-5 w-5 text-[#00E5FF]" />
        <h2 className="text-xl font-black text-white">Traveler Questions &amp; Answers</h2>
      </div>

      {questions.length > 0 ? (
        <div className="space-y-4">
          {questions.map((q) => (
            <div key={q.id} className="rounded-2xl border border-white/10 bg-[#070F1E] p-4 space-y-2">
              <p className="text-sm font-bold text-white flex items-start gap-2">
                <HelpCircle className="h-4 w-4 text-[#FFD700] shrink-0 mt-0.5" />
                <span>{q.question}</span>
              </p>
              {q.answer && (
                <p className="pl-6 text-xs leading-relaxed text-slate-300">
                  <strong className="text-[#00E5FF]">{q.answeredBy || 'Host'}:</strong> {q.answer}
                </p>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-slate-400">Have a question before booking? Ask our team or host below.</p>
      )}

      <form onSubmit={handleAsk} className="space-y-3 border-t border-white/10 pt-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Your Name (optional)"
            className="rounded-xl border border-white/10 bg-[#070F1E] px-3.5 py-2.5 text-xs text-white outline-none focus:border-[#00E5FF]"
          />
          <input
            required
            type="text"
            minLength={8}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about pickup, amenities, luggage, or customization..."
            className="sm:col-span-2 rounded-xl border border-white/10 bg-[#070F1E] px-3.5 py-2.5 text-xs text-white outline-none focus:border-[#00E5FF]"
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          {submittedMsg ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400">
              <CheckCircle2 className="h-4 w-4" /> {submittedMsg}
            </span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-full bg-[#00E5FF] px-5 py-2 text-xs font-black uppercase text-[#070F1E] disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {submitting ? 'Sending...' : 'Ask Question'}
          </button>
        </div>
      </form>
    </section>
  );
}
