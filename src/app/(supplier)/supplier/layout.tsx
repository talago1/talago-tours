'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  CalendarRange,
  PlusCircle,
  Compass,
  Menu,
  X,
  Building2,
  ArrowLeftRight,
} from 'lucide-react';
import { AuthProvider, useAuth } from '@/context/AuthContext';

const SUPPLIER_NAV = [
  { href: '/supplier', label: 'Partner Hub', icon: LayoutDashboard },
  { href: '/supplier/calendar', label: 'Availability & Rates', icon: CalendarRange },
  { href: '/supplier/listings/new', label: 'Create Listing', icon: PlusCircle },
];

function SupplierShell({ children }: { children: React.ReactNode }) {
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

      {/* Left App Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-white/10 bg-[#0B1528] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <Link href="/supplier" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#00E5FF] to-[#0284C7] text-[#070F1E]">
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <span className="block text-sm font-black tracking-wider text-white">TALAGO</span>
              <span className="block text-[10px] font-bold uppercase tracking-widest text-[#00E5FF]">
                Supplier &amp; Host OS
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
          {SUPPLIER_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/supplier'
                ? pathname === '/supplier'
                : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-[#00E5FF]/15 text-[#00E5FF] border border-[#00E5FF]/25'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3 space-y-2">
          <Link
            href="/experiences"
            className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs font-bold text-slate-300 hover:border-[#00E5FF]/40 hover:text-white transition"
          >
            <Compass className="h-4 w-4 text-[#00E5FF]" />
            <span>View Public Catalog</span>
          </Link>
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-400 hover:bg-white/5 hover:text-white transition"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            <span>Switch to Traveler App</span>
          </Link>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#070F1E]/90 backdrop-blur-xl px-5 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-white/10 p-2 text-slate-300 hover:bg-white/5 lg:hidden"
              aria-label="Open supplier menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="hidden sm:inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Partner Workspace
            </span>
          </div>

          <div className="flex items-center gap-3">
            {isAuthenticated && user ? (
              <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5">
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#00E5FF]/20 text-xs font-black text-[#00E5FF]">
                  {(user.name || user.email || 'S').charAt(0).toUpperCase()}
                </div>
                <span className="text-xs font-semibold text-slate-200 max-w-[140px] truncate">
                  {user.name || user.email}
                </span>
              </div>
            ) : (
              <Link
                href="/login?next=/supplier"
                className="rounded-xl bg-[#00E5FF] px-3.5 py-1.5 text-xs font-black text-[#070F1E]"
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

export default function SupplierLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <SupplierShell>{children}</SupplierShell>
    </AuthProvider>
  );
}
