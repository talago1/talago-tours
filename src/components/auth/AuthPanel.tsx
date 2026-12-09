'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Loader2,
  Mail,
  Lock,
  User,
  Phone,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import CountryCodeSelector from '@/components/checkout/CountryCodeSelector';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (cfg: {
            client_id: string;
            callback: (res: { credential?: string }) => void;
          }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
        };
      };
    };
  }
}

interface AuthMethods {
  emailPassword: boolean;
  google: boolean;
  telegram: boolean;
  magicLink: boolean;
  whatsappOtp: boolean;
}

export interface AuthPanelProps {
  initialMode?: 'LOGIN' | 'REGISTER';
  returnTo?: string;
  compact?: boolean;
  prefillEmail?: string;
  onSuccess?: () => void;
}

function passwordStrengthHint(pw: string): { ok: boolean; label: string } {
  if (!pw) return { ok: true, label: 'Optional — leave blank to sign in via Magic Link, Google, or Telegram' };
  const hasLen = pw.length >= 8;
  const hasLetter = /[a-zA-Z]/.test(pw);
  const hasDigit = /\d/.test(pw);
  if (hasLen && hasLetter && hasDigit) return { ok: true, label: 'Strong password' };
  return { ok: false, label: 'Use at least 8 characters including a letter and a number' };
}

export default function AuthPanel({
  initialMode = 'LOGIN',
  returnTo = '/account',
  compact = false,
  prefillEmail = '',
  onSuccess,
}: AuthPanelProps) {
  const router = useRouter();
  const { refreshAuth } = useAuth();
  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  const [mode, setMode] = useState<'LOGIN' | 'REGISTER'>(initialMode);
  const [useMagicLink, setUseMagicLink] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState(prefillEmail);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const [methods, setMethods] = useState<AuthMethods>({
    emailPassword: true,
    google: true,
    telegram: true,
    magicLink: true,
    whatsappOtp: true,
  });
  const [googleClientId, setGoogleClientId] = useState<string | null>(null);
  const [telegramBot, setTelegramBot] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/auth/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (!cfg) return;
        if (cfg.methods) setMethods(cfg.methods);
        if (cfg.googleClientId) setGoogleClientId(cfg.googleClientId);
        if (cfg.telegramBotUsername) setTelegramBot(cfg.telegramBotUsername);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!methods.google || !googleClientId || !googleBtnRef.current) return;

    const initGis = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (res) => {
          if (!res.credential) return;
          setLoading(true);
          setMessage(null);
          try {
            const resp = await fetch('/api/auth/google-id-token', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ credential: res.credential }),
            });
            const data = await resp.json();
            if (!resp.ok) throw new Error(data.error || 'Google sign-in failed');
            await refreshAuth();
            if (onSuccess) onSuccess();
            else router.push(returnTo);
          } catch (err: any) {
            setMessage({ type: 'error', text: err.message || 'Google sign-in failed' });
          } finally {
            setLoading(false);
          }
        },
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: '100%',
        text: 'continue_with',
      });
    };

    if (window.google?.accounts?.id) {
      initGis();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGis;
    document.head.appendChild(script);
  }, [methods.google, googleClientId, refreshAuth, onSuccess, router, returnTo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setLoading(true);

    try {
      if (mode === 'LOGIN' && useMagicLink) {
        const res = await fetch('/api/auth/magic-link', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), redirectTo: returnTo }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not send magic link');
        setMessage({
          type: 'success',
          text: 'Check your email — we sent you a one-click Talago sign-in link.',
        });
        return;
      }

      if (mode === 'LOGIN') {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Invalid email or password');
        await refreshAuth();
        if (onSuccess) onSuccess();
        else router.push(returnTo);
        return;
      }

      const strength = passwordStrengthHint(password);
      if (password && !strength.ok) {
        throw new Error(strength.label);
      }

      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          password: password || undefined,
        }),
      });
      const data = await res.json();
      if (res.status === 409 && data.code === 'EMAIL_EXISTS') {
        setMode('LOGIN');
        setMessage({
          type: 'error',
          text: 'An account with this email already exists. Please sign in below.',
        });
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Registration failed');
      await refreshAuth();
      if (onSuccess) onSuccess();
      else router.push(returnTo);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Authentication error' });
    } finally {
      setLoading(false);
    }
  };

  const strength = passwordStrengthHint(password);

  return (
    <div className={compact ? 'space-y-4' : 'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5'}>
      <div className="flex rounded-xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => {
            setMode('LOGIN');
            setMessage(null);
          }}
          className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
            mode === 'LOGIN' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('REGISTER');
            setUseMagicLink(false);
            setMessage(null);
          }}
          className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
            mode === 'REGISTER' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Create Account
        </button>
      </div>

      {message && (
        <div
          className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${
            message.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {methods.emailPassword && (
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'REGISTER' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <div className="relative">
                  <User className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:border-[#0099B8] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone / WhatsApp</label>
                <div className="flex items-center gap-2">
                  <CountryCodeSelector value={phone} onChange={setPhone} />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
            <div className="relative">
              <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:border-[#0099B8] focus:outline-none"
              />
            </div>
          </div>

          {(!useMagicLink || mode === 'REGISTER') && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {mode === 'REGISTER' ? 'Password (optional)' : 'Password'}
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required={mode === 'LOGIN' && !useMagicLink}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'REGISTER' ? 'Optional (8+ chars, letter + number)' : 'Enter password'}
                  className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:border-[#0099B8] focus:outline-none"
                />
              </div>
              {mode === 'REGISTER' && (
                <p className={`mt-1 text-xs ${strength.ok ? 'text-slate-500' : 'text-amber-600'}`}>
                  {strength.label}
                </p>
              )}
            </div>
          )}

          {mode === 'LOGIN' && methods.magicLink && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setUseMagicLink((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0099B8] hover:underline"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {useMagicLink ? 'Sign in with password instead' : 'Send me a Magic Link instead'}
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60 transition"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>
              {mode === 'REGISTER'
                ? 'Create Talago Account'
                : useMagicLink
                  ? 'Send Magic Link'
                  : 'Sign In'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      )}

      {(methods.google || methods.telegram || methods.whatsappOtp) && (
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          {methods.google && (
            <div>
              {googleClientId ? (
                <div ref={googleBtnRef} className="w-full flex justify-center" />
              ) : (
                <p className="text-xs text-slate-400 text-center">
                  Google Sign-In (Talago) activates when NEXT_PUBLIC_GOOGLE_CLIENT_ID is set.
                </p>
              )}
            </div>
          )}

          {methods.telegram && telegramBot && (
            <a
              href={`https://t.me/${telegramBot}?start=talago_login`}
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <span>Continue with Telegram (@{telegramBot})</span>
            </a>
          )}

          {methods.whatsappOtp && (
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <Phone className="h-3.5 w-3.5" />
              <span>Phone &amp; WhatsApp quick verification supported</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
