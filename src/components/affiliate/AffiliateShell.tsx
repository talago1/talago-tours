'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  TrendingUp,
  Compass,
  ArrowLeftRight,
  Menu,
  X,
  Briefcase,
} from 'lucide-react';
import { AuthProvider, useAuth } from '@/context/AuthContext';

const AGENT_NAV = [
  { href: '/affiliate', label: 'Agent Dashboard', icon: TrendingUp },
  { href: '/experiences', label: 'Browse Inventory', icon: Compass },
];

function AffiliateShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-[#070F1E] text-[#F8FAFC] flex">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-white/10 bg-[#0B1528] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <Link href="/affiliate" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-[#070F1E]">
              <Briefcase className="h-4 w-4" />
            </div>
            <div>
              <span className="block text-sm font-black tracking-wider text-white">TALAGO</span>
              <span className="block text-[10px] font-bold uppercase tracking-widest text-amber-400">
                Travel Agent OS
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {AGENT_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-amber-400/15 text-amber-300 border border-amber-400/25'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-400 hover:bg-white/5 hover:text-white transition"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            <span>Switch to Traveler App</span>
          </Link>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#070F1E]/90 backdrop-blur-xl px-5 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-white/10 p-2 text-slate-300 hover:bg-white/5 lg:hidden"
              aria-label="Open agent menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="hidden sm:inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-500/10 px-3 py-1 text-[11px] font-bold text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              Affiliate &amp; Agency Desk
            </span>
          </div>

          <div className="flex items-center gap-3">
            {isAuthenticated && user ? (
              <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5">
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-400/20 text-xs font-black text-amber-300">
                  {(user.name || user.email || 'A').charAt(0).toUpperCase()}
                </div>
                <span className="text-xs font-semibold text-slate-200 max-w-[140px] truncate">
                  {user.name || user.email}
                </span>
              </div>
            ) : (
              <Link
                href="/login?next=/affiliate"
                className="rounded-xl bg-amber-400 px-3.5 py-1.5 text-xs font-black text-[#070F1E]"
              >
                Sign In
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-5 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

export default function AffiliateShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <AffiliateShellInner>{children}</AffiliateShellInner>
    </AuthProvider>
  );
}
