'use client';

import { useEffect, useState } from 'react';
import { ShieldCheck, Loader2 } from 'lucide-react';

interface AuthMethodsState {
  emailPassword: boolean;
  google: boolean;
  telegram: boolean;
  whatsappOtp: boolean;
}

export default function AdminAuthMethodsCard() {
  const [methods, setMethods] = useState<AuthMethodsState>({
    emailPassword: true,
    google: true,
    telegram: true,
    whatsappOtp: false,
  });
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    fetch('/api/auth/methods')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setMethods(d);
      })
      .catch(() => {});
  }, []);

  const toggleMethod = async (key: keyof AuthMethodsState) => {
    const next = { ...methods, [key]: !methods[key] };
    setMethods(next);
    setSaving(true);
    setSavedNotice(false);
    try {
      const res = await fetch('/api/auth/methods', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      });
      if (res.ok) setSavedNotice(true);
    } finally {
      setSaving(false);
      setTimeout(() => setSavedNotice(false), 2000);
    }
  };

  const items: Array<{ key: keyof AuthMethodsState; label: string; desc: string }> = [
    { key: 'emailPassword', label: 'Email & Password', desc: 'Standard registration & password sign-in' },
    { key: 'google', label: 'Google Sign-In', desc: '1-click Google OAuth authentication' },
    { key: 'telegram', label: 'Telegram Login', desc: '1-click Telegram OIDC authentication' },
    { key: 'whatsappOtp', label: 'WhatsApp OTP', desc: 'Phone verification code via WhatsApp' },
  ];

  return (
    <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00E5FF]/15 text-[#00E5FF]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-white">Authentication Methods Control</h3>
            <p className="text-xs text-slate-400">
              Enable or disable customer login methods on <code className="text-slate-300">/auth</code>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs">
          {saving && <Loader2 className="h-4 w-4 animate-spin text-[#00E5FF]" />}
          {savedNotice && <span className="font-bold text-emerald-400">Saved</span>}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {items.map((item) => (
          <label
            key={item.key}
            className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-[#070F1E] p-4 cursor-pointer hover:border-white/25"
          >
            <div>
              <div className="text-xs font-bold text-white">{item.label}</div>
              <div className="text-[11px] text-slate-400 mt-1">{item.desc}</div>
            </div>
            <input
              type="checkbox"
              checked={methods[item.key]}
              onChange={() => toggleMethod(item.key)}
              className="mt-0.5 h-4 w-4 accent-[#00E5FF]"
            />
          </label>
        ))}
      </div>
    </div>
  );
}
