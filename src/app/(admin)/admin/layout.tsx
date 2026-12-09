'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Ship,
  Compass,
  CalendarCheck,
  Star,
  Bell,
  Megaphone,
  BookOpen,
  Settings,
  Menu,
  X,
  LogOut,
  Image as ImageIcon,
  Users,
  HelpCircle,
  Search,
  Activity,
  QrCode,
} from 'lucide-react';
import AdminNotificationCenter from '@/components/admin/AdminNotificationCenter';

const NAV_GROUPS = [
  {
    title: 'Admin',
    items: [
      { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/admin/tours', label: 'Listings', icon: Ship },
      { href: '/admin/bookings', label: 'Bookings', icon: CalendarCheck },
      { href: '/admin/marketplace', label: 'Marketplace', icon: Users },
      { href: '/admin/content', label: 'Content', icon: BookOpen },
      { href: '/admin/operations', label: 'Operations', icon: Activity },
      { href: '/admin/notifications', label: 'Messages & Notifications', icon: Bell },
      { href: '/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const ALL_COMMAND_ITEMS = [
  ...NAV_GROUPS.flatMap((g) => g.items.map((item) => ({ ...item, group: g.title }))),
  { href: '/admin/tours/new', label: 'Create New Listing (Experience / Stay)', icon: Ship, group: 'Quick Actions' },
  { href: '/admin/analytics', label: 'Analytics', icon: Activity, group: 'Quick Actions' },
  { href: '/admin/destinations', label: 'Destinations', icon: Compass, group: 'Quick Actions' },
  { href: '/admin/media', label: 'Media Library', icon: ImageIcon, group: 'Quick Actions' },
  { href: '/admin/reviews', label: 'Reviews', icon: Star, group: 'Quick Actions' },
  { href: '/admin/questions', label: 'Listing Q&A', icon: HelpCircle, group: 'Quick Actions' },
  { href: '/admin/crm', label: 'Customer CRM', icon: Users, group: 'Quick Actions' },
  { href: '/admin/partners', label: 'Partner Applications', icon: Users, group: 'Quick Actions' },
  { href: '/admin/campaigns', label: 'Campaigns', icon: Megaphone, group: 'Quick Actions' },
  { href: '/admin/blog', label: 'Blog & Articles', icon: BookOpen, group: 'Quick Actions' },
  { href: '/admin/operations/scan', label: 'QR Check-In Scan', icon: QrCode, group: 'Quick Actions' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    let active = true;
    async function fetchUnread() {
      try {
        const res = await fetch('/api/admin/notifications', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data?.notifications) && active) {
            const count = data.notifications.filter(
              (n: any) => !n.isRead && n.type === 'unread_message'
            ).length;
            setUnreadChatCount(count);
          }
        }
      } catch {}
    }

    fetchUnread();
    const interval = setInterval(fetchUnread, 30000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="min-h-screen overflow-x-clip bg-[#070F1E] text-[#F8FAFC]">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-full w-64 flex-col border-r border-white/10 bg-[#0B1528] transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <Link href="/admin" className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#00E5FF] text-sm font-black text-[#070F1E]">
              T
            </div>
            <span className="text-2xl font-black uppercase tracking-[0.34em] text-white">TALAGO</span>
            <span className="h-2.5 w-2.5 rounded-full bg-[#EAB308] shadow-lg shadow-[#EAB308]/40" />
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-full p-1.5 text-slate-400 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="px-3 mb-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-slate-500">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href || (pathname.startsWith(item.href + '/') && item.href !== '/admin');
                  const isExactDashboard = item.href === '/admin' && pathname === '/admin';
                  const active = item.href === '/admin' ? isExactDashboard : isActive;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3.5 py-2 text-[13px] font-bold transition-all duration-200 ${
                        active
                          ? 'bg-[#00E5FF]/10 text-[#00E5FF] shadow-sm shadow-[#00E5FF]/5'
                          : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                      {item.href === '/admin/bookings' && unreadChatCount > 0 && (
                        <span className="ml-auto flex h-5 min-w-[20px] items-center justify-center rounded-full bg-emerald-500 px-1.5 text-[10px] font-black text-[#070F1E] animate-pulse">
                          {unreadChatCount}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="border-t border-white/10 px-6 py-4">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-bold text-slate-500 transition-all hover:bg-white/[0.04] hover:text-slate-300"
          >
            <LogOut className="h-4 w-4" />
            View Site
          </Link>
        </div>
      </aside>

      {/* Main content */}
      <div className="min-w-0 lg:pl-64">
        {/* Desktop Top Header Bar */}
        <header className="sticky top-0 z-40 hidden lg:flex items-center justify-between border-b border-white/10 bg-[#070F1E]/80 px-8 py-3.5 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <span className="text-xs font-black uppercase tracking-[0.2em] text-[#00E5FF]">Admin Portal</span>
            <span className="text-slate-600">/</span>
            <span className="text-xs font-bold text-slate-300 capitalize">{pathname.replace(/^\/admin\/?/, '') || 'Overview'}</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs text-slate-400 hover:border-[#00E5FF]/40 hover:text-white transition"
            >
              <Search className="h-3.5 w-3.5 text-[#00E5FF]" />
              <span>Quick Jump...</span>
              <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">Ctrl+K</kbd>
            </button>
            <AdminNotificationCenter />
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            >
              <span>Live Site</span>
              <LogOut className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        {/* Mobile header */}
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/10 bg-[#070F1E]/80 px-4 py-3 backdrop-blur-xl lg:hidden">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-full p-2 text-slate-400 hover:text-white"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#00E5FF] text-xs font-black text-[#070F1E]">
              T
            </div>
            <span className="truncate text-2xl font-black uppercase tracking-[0.34em] text-white">TALAGO</span>
            <span className="h-2.5 w-2.5 rounded-full bg-[#EAB308] shadow-lg shadow-[#EAB308]/40" />
          </div>
          <AdminNotificationCenter />
        </header>

        {/* Page content */}
        {children}
      </div>

      {/* Ctrl+K Command Palette */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-[200] flex items-start justify-center bg-black/70 backdrop-blur-sm pt-20 px-4"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-white/15 bg-[#0B1528] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
              <Search className="h-4 w-4 text-[#00E5FF]" />
              <input
                autoFocus
                type="text"
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to Admin OS page or action..."
                className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-500 outline-none"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="rounded px-1.5 py-0.5 text-[10px] font-bold text-slate-400 hover:bg-white/10"
              >
                ESC
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto p-2 space-y-1">
              {ALL_COMMAND_ITEMS.filter((item) =>
                item.label.toLowerCase().includes(cmdQuery.toLowerCase()) ||
                item.group.toLowerCase().includes(cmdQuery.toLowerCase())
              ).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => {
                      setCmdOpen(false);
                      setCmdQuery('');
                      router.push(item.href);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-200 hover:bg-[#00E5FF]/10 hover:text-[#00E5FF] transition"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-slate-500">{item.group}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
