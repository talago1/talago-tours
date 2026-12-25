'use client';

import { useState, useCallback } from 'react';
import { Send, Mail, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export default function NewsletterBanner() {
  const { dict } = useLanguage();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!email.trim()) return;

      setStatus('loading');
      try {
        const res = await fetch('/api/newsletter/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim() }),
        });

        if (!res.ok) throw new Error();
        setStatus('success');
        setEmail('');
      } catch {
        setStatus('error');
        setTimeout(() => setStatus('idle'), 3000);
      }
    },
    [email]
  );

  return (
    <section className="px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="talago-surface relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-ocean/10 via-surface to-brand-gold/10 p-8 lg:p-14">
          {/* Decorative coastal ambience */}
          <div className="pointer-events-none absolute -end-20 -top-20 h-64 w-64 rounded-full bg-ocean/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -start-20 h-64 w-64 rounded-full bg-brand-gold/15 blur-3xl" />

          <div className="relative grid items-center gap-10 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-ocean/25 bg-ocean/10 px-4 py-2 text-xs font-black uppercase tracking-[0.18em] text-ocean">
                <Mail className="h-4 w-4" />
                {dict.leadCapture.badge}
              </div>
              <h2 className="text-3xl font-black tracking-tight text-ink sm:text-4xl lg:text-5xl">
                {dict.leadCapture.heading}
              </h2>
              <p className="mt-4 max-w-lg text-base leading-7 text-ink-secondary">
                {dict.leadCapture.description}
              </p>
            </div>

            <div>
              {status === 'success' ? (
                <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5">
                  <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                    {dict.leadCapture.successMessage}
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
                  <div className="relative flex-1">
                    <Mail className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={dict.leadCapture.placeholder}
                      required
                      className="talago-input w-full py-4 ps-12 pe-4 text-base font-medium placeholder:text-ink-muted"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={status === 'loading'}
                    className="talago-btn-gold h-auto px-6 py-4 disabled:opacity-50"
                  >
                    {status === 'loading' ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <>
                        <Send className="h-4 w-4 rtl-flip" />
                        {dict.leadCapture.subscribeButton}
                      </>
                    )}
                  </button>
                </form>
              )}

              {status === 'error' && (
                <div className="mt-3 flex items-center gap-2 text-xs text-red-400">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {dict.leadCapture.errorMessage}
                </div>
              )}

              <p className="mt-3 text-xs text-slate-500">
                {dict.leadCapture.footnote}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
