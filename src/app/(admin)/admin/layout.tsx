'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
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
  Building2,
  MapPin,
  MessageSquare,
} from 'lucide-react';
import AdminNotificationCenter from '@/components/admin/AdminNotificationCenter';
import ThemeToggle from '@/components/ui/ThemeToggle';

const NAV_ITEMS = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/experiences', label: 'Experiences', icon: Compass },
  { href: '/admin/stays', label: 'Stays & Properties', icon: Building2 },
  { href: '/admin/destinations', label: 'Destinations', icon: MapPin },
  { href: '/admin/media', label: 'Media Library', icon: ImageIcon },
  { href: '/admin/bookings', label: 'Bookings', icon: CalendarCheck },
  { href: '/admin/inbox', label: 'Support Inbox', icon: MessageSquare },
  { href: '/admin/content', label: 'Content Studio', icon: BookOpen },
  { href: '/admin/partners', label: 'Partners', icon: Users },
  { href: '/admin/blog', label: 'Blog & Articles', icon: BookOpen },
  { href: '/admin/reviews', label: 'Reviews', icon: Star },
  { href: '/admin/notifications', label: 'Notifications', icon: Bell },
  { href: '/admin/campaigns', label: 'Campaigns', icon: Megaphone },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);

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
    <div className="min-h-screen overflow-x-clip bg-slate-50 text-slate-900 dark:bg-[#070F1E] dark:text-[#F8FAFC]">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-full w-64 flex-col border-r border-slate-200 bg-white dark:border-white/10 dark:bg-[#0B1528] transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 px-6 py-5">
          <Link href="/admin" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600 text-sm font-black text-white dark:bg-[#00E5FF] dark:text-[#070F1E]">
              T
            </div>
            <span className="text-xl font-black uppercase tracking-[0.28em] text-slate-900 dark:text-white">TALAGO</span>
          </Link>
          <ThemeToggle className="hidden lg:inline-flex" />
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-full p-1.5 text-slate-400 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-6">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/') && item.href !== '/admin';
            // dashboard exact match
            const isExactDashboard = item.href === '/admin' && pathname === '/admin';
            const active = item.href === '/admin' ? isExactDashboard : isActive;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition-all duration-200 ${
                  active
                    ? 'bg-sky-500/15 text-sky-700 dark:bg-[#00E5FF]/10 dark:text-[#00E5FF] shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.04] dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
                {item.href === '/admin/bookings' && unreadChatCount > 0 && (
                  <span className="ml-auto flex h-5 min-w-[20px] items-center justify-center rounded-full bg-emerald-500 px-1.5 text-[10px] font-black text-[#070F1E] animate-pulse">
                    {unreadChatCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-slate-200 dark:border-white/10 px-6 py-4">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-bold text-slate-600 transition-all hover:bg-slate-100 hover:text-slate-900 dark:text-slate-500 dark:hover:bg-white/[0.04] dark:hover:text-slate-300"
          >
            <LogOut className="h-4 w-4" />
            View Site
          </Link>
        </div>
      </aside>

      {/* Main content */}
      <div className="min-w-0 lg:pl-64">
        {/* Desktop Top Header Bar */}
        <header className="sticky top-0 z-40 hidden lg:flex items-center justify-between border-b border-slate-200 bg-white/85 px-8 py-3.5 backdrop-blur-xl dark:border-white/10 dark:bg-[#070F1E]/80">
          <div className="flex items-center gap-3">
            <span className="text-xs font-black uppercase tracking-[0.2em] text-sky-600 dark:text-[#00E5FF]">Admin Portal</span>
            <span className="text-slate-400 dark:text-slate-600">/</span>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 capitalize">{pathname.replace(/^\/admin\/?/, '') || 'Overview'}</span>
          </div>
          <div className="flex items-center gap-4">
            <AdminNotificationCenter />
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
            >
              <span>Live Site</span>
              <LogOut className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        {/* Mobile header */}
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-white/85 px-4 py-3 backdrop-blur-xl dark:border-white/10 dark:bg-[#070F1E]/80 lg:hidden">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-full p-2 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-600 text-xs font-black text-white dark:bg-[#00E5FF] dark:text-[#070F1E]">
              T
            </div>
            <span className="truncate text-xl font-black uppercase tracking-[0.28em] text-slate-900 dark:text-white">TALAGO</span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <AdminNotificationCenter />
          </div>
        </header>

        {/* Page content */}
        {children}
      </div>
    </div>
  );
}
