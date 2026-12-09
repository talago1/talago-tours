'use client';

import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import AuthPanel from '@/components/auth/AuthPanel';

function safeReturnTarget(raw: string | null | undefined): string {
  if (!raw) return '/account';
  const decoded = decodeURIComponent(raw).trim();
  if (
    !decoded.startsWith('/') ||
    decoded.startsWith('//') ||
    decoded === '/login' ||
    decoded === '/auth' ||
    decoded.startsWith('/login?') ||
    decoded.startsWith('/auth?') ||
    /[\r\n]/.test(decoded)
  ) {
    return '/account';
  }
  if (decoded === '/my-bookings') return '/account?tab=bookings';
  return decoded;
}

function AuthPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated } = useAuth();

  const returnTo = safeReturnTarget(searchParams.get('returnTo') || searchParams.get('next'));
  const initialMode = searchParams.get('mode') === 'register' ? 'REGISTER' : 'LOGIN';
  const prefillEmail = searchParams.get('email') || '';

  useEffect(() => {
    if (isAuthenticated) {
      router.replace(returnTo);
    }
  }, [isAuthenticated, router, returnTo]);

  return (
    <main className="min-h-[80vh] bg-slate-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 border border-cyan-200 px-3 py-1 text-xs font-semibold text-[#0099B8]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Talago Account</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Sign in or create an account</h1>
          <p className="text-sm text-slate-600">
            Manage your bookings, messages, and partner workspace in one place.
          </p>
        </div>

        <AuthPanel
          initialMode={initialMode}
          returnTo={returnTo}
          prefillEmail={prefillEmail}
          onSuccess={() => router.push(returnTo)}
        />
      </div>
    </main>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center text-slate-500">Loading…</div>}>
      <AuthPageInner />
    </Suspense>
  );
}
