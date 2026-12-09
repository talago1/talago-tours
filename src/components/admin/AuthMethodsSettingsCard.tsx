'use client';

import { useEffect, useState } from 'react';
import { ShieldCheck, Loader2 } from 'lucide-react';

interface AuthMethodsState {
  emailPassword: boolean;
  google: boolean;
  telegram: boolean;
  magicLink: boolean;
  whatsappOtp: boolean;
  emailVerificationRequired: boolean;
  phoneVerificationRequired: boolean;
}

const LABELS: { key: keyof AuthMethodsState; title: string; desc: string }[] = [
  { key: 'emailPassword', title: 'Email & Password', desc: 'Classic email + password sign-in and registration' },
  { key: 'google', title: 'Google Sign-In (GIS)', desc: 'One-tap / Google Identity Services with signInWithIdToken' },
  { key: 'telegram', title: 'Telegram Login', desc: 'Sign in with Telegram bot / widget' },
  { key: 'magicLink', title: 'Magic Link', desc: 'Passwordless email sign-in link' },
  { key: 'whatsappOtp', title: 'Phone / WhatsApp OTP', desc: 'WhatsApp / SMS OTP authentication' },
  { key: 'emailVerificationRequired', title: 'Require Email Verification', desc: 'Keep OFF in development; enable before launch' },
  { key: 'phoneVerificationRequired', title: 'Require Phone Verification', desc: 'Keep OFF in development; enable when WhatsApp/SMS keys are active' },
];

export default function AuthMethodsSettingsCard() {
  const [methods, setMethods] = useState<AuthMethodsState | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/auth/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.methods) setMethods(d.methods);
      })
      .catch(() => {});
  }, []);

  const toggle = async (key: keyof AuthMethodsState) => {
    if (!methods || saving) return;
    const next = { ...methods, [key]: !methods[key] };
    setMethods(next);
    setSaving(true);
    try {
      await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'auth_methods', value: next }),
      });
    } finally {
      setSaving(false);
    }
  };

  if (!methods) return null;

  return (
    <div className="mt-6 rounded-2xl border border-white/10 bg-[#070F1E] p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-[#00E5FF]" />
          <div>
            <p className="font-bold text-white">Authentication Methods &amp; Verification</p>
            <p className="text-xs text-slate-500">Toggle sign-in providers and verification gates</p>
          </div>
        </div>
        {saving && <Loader2 className="h-4 w-4 animate-spin text-[#00E5FF]" />}
      </div>

      <div className="space-y-2.5">
        {LABELS.map((item) => (
          <div
            key={item.key}
            className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] px-4 py-3"
          >
            <div>
              <p className="text-sm font-semibold text-white">{item.title}</p>
              <p className="text-xs text-slate-500">{item.desc}</p>
            </div>
            <button
              type="button"
              onClick={() => toggle(item.key)}
              aria-label={`Toggle ${item.title}`}
              className={`relative h-6 w-11 rounded-full transition-all ${
                methods[item.key] ? 'bg-[#00E5FF]' : 'bg-white/10'
              }`}
            >
              <span
                className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
                  methods[item.key] ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
