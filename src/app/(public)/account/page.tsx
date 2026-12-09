'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { supabaseClient } from '@/lib/supabase/client';
import { useLanguage } from '@/context/LanguageContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useWishlist } from '@/context/WishlistContext';
import { useAuth } from '@/context/AuthContext';
import { LANGUAGES, type LanguageCode } from '@/lib/i18n';
import type { SupportedCurrency } from '@/utils/currency';
import dynamic from 'next/dynamic';

const WriteReviewModal = dynamic(() => import('@/components/modals/WriteReviewModal'), { ssr: false });
const CancellationModal = dynamic(() => import('@/components/modals/CancellationModal'), { ssr: false });
import CountryCodeSelector from '@/components/checkout/CountryCodeSelector';
import { normalizePhoneNumber } from '@/utils/sanitize';
import { validateInternationalPhone } from '@/utils/phoneMatch';
import { useContactSettings } from '@/hooks/useContactSettings';
import { getNextTierThreshold } from '@/lib/loyalty';
import {
  CalendarDays,
  Ticket,
  LogOut,
  MapPin,
  Loader2,
  AlertCircle,
  User,
  Clock,
  Star,
  Phone,
  ShieldCheck,
  SendHorizontal,
  ExternalLink,
  Heart,
  MessageSquare,
  Globe,
  Coins,
  CheckCircle2,
  CreditCard,
  Sparkles,
  LayoutDashboard,
  Settings,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Info,
  RefreshCw,
  Send,
  Plus,
  XCircle,
  Check,
  CheckCheck,
} from 'lucide-react';

const LANGUAGE_NAMES: Record<LanguageCode, string> = {
  en: 'English',
  ar: 'العربية',
  de: 'Deutsch',
  ru: 'Русский',
  it: 'Italiano',
  fr: 'Français',
  pl: 'Polski',
  es: 'Español',
  uk: 'Українська',
};

interface BookingItem {
  id: string;
  bookingReference: string;
  accessToken: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  tourId: string;
  status: string;
  travelDate: string;
  guestCount: number;
  adultsCount?: number;
  childrenCount?: number;
  infantsCount?: number;
  hotelName?: string | null;
  roomNumber?: string | null;
  pickupLocationName?: string | null;
  selectedPickupTime?: string | null;
  pickupDirectives?: string | null;
  specialRequirements?: string | null;
  totalPriceUSD: number;
  currency: string;
  paymentScheme: string | null;
  amountDueOnArrival: number | null;
  amountPaidOnline: number | null;
  createdAt: string;
  reviews?: { id: string; rating: number }[];
  tour: {
    slug: string;
    coverImage: string | null;
    // Prefer the small thumbnail the API now returns; coverImage is
    // the fallback for older responses.
    thumbnailUrl?: string | null;
    // Single-language title from the API (no full translations map
    // any more); translations is kept only for backward compat.
    tourTitle?: string;
    translations?: unknown;
    durationHours: number | null;
    freeCancellationHours?: number;
  } | null;
  // Set by the API from bookingAnswers server-side; the full answers
  // JSON is no longer sent to the list view (see /api/public/my-bookings).
  hasPendingCancellationRequest?: boolean;
  transaction: { status: string } | null;
  lastAdminMessage?: string | null;
  lastAdminMessageAt?: string | null;
  hasUnreadAdminReply?: boolean;
  unreadAdminCount?: number;
}

interface ReservationItem {
  id: string;
  leadId?: string;
  attemptId?: string | null;
  tourId: string | null;
  tourTitle: string | null;
  tourSlug: string | null;
  adults: number;
  children: number;
  totalEstimatedPrice: number | null;
  currency: string;
  status: string;
  createdAt: string;
  travelDate?: string | null;
  reservationReference?: string;
  lastAdminMessage?: string | null;
  lastAdminMessageAt?: string | null;
  hasUnreadAdminReply?: boolean;
  unreadAdminCount?: number;
}

interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  isTelegram?: boolean;
  telegramId?: string | null;
  telegramUsername?: string | null;
  telegramPhotoUrl?: string | null;
  telegramPhone?: string | null;
  telegramPhoneVerified?: boolean;
  telegramBotAccess?: boolean;
  telegramConnectedAt?: string | null;
  provider?: 'telegram' | 'google' | 'email';
}

interface ChatMessage {
  id: string;
  sender: 'VISITOR' | 'ADMIN' | 'SYSTEM';
  body: string;
  createdAt: string;
  readAt?: string | null;
}

function getTourTitle(
  tour: { tourTitle?: string; translations?: unknown } | null | undefined,
  lang = 'en',
): string {
  if (tour?.tourTitle) return tour.tourTitle;
  const translations = tour?.translations;
  if (typeof translations === 'object' && translations !== null) {
    const t = translations as Record<string, { title?: string }>;
    for (const key of [lang, 'en', 'de', 'ru', 'it', 'fr', 'pl', 'es', 'uk']) {
      if (t[key]?.title) return t[key].title!;
    }
  }
  return 'Tour Experience';
}

export default function AccountPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { dict, language, setLanguage } = useLanguage();
  const { currency, setCurrency, formatPrice } = useCurrency();
  const { wishlist, removeFromWishlist } = useWishlist();

  // Active tab state
  type TabKey = 'overview' | 'bookings' | 'messages' | 'favorites' | 'profile' | 'preferences' | 'security';
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [expandedBookingId, setExpandedBookingId] = useState<string | null>(null);
  const [cancelTargetBooking, setCancelTargetBooking] = useState<BookingItem | null>(null);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['overview', 'bookings', 'messages', 'favorites', 'profile', 'preferences', 'security'].includes(tabParam)) {
      setActiveTab(tabParam as TabKey);
    }
    const refParam = searchParams.get('ref') || searchParams.get('bookingRef') || searchParams.get('leadId');
    if (refParam) {
      setSelectedChatBookingRef(searchParams.get('leadId') ? `lead:${refParam}` : refParam);
    }
  }, [searchParams]);
  const { getWhatsAppUrl } = useContactSettings();
  const { user: authUser, isAuthenticated, isLoading: authLoading, sessionToken, signOut, refreshAuth, updateUserLocally } = useAuth();

  // Auth & Profile state
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  // Bookings & Reservations
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [reservations, setReservations] = useState<ReservationItem[]>([]);
  const [loyalty, setLoyalty] = useState<{ points: number; tier: string }>({ points: 0, tier: 'EXPLORER' });
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [bookingFilter, setBookingFilter] = useState<'ALL' | 'UPCOMING' | 'PENDING' | 'PAST' | 'CANCELLED'>('ALL');
  const [activeReviewTour, setActiveReviewTour] = useState<{ id: string; title: string } | null>(null);
  const [withdrawTarget, setWithdrawTarget] = useState<ReservationItem | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawError, setWithdrawError] = useState<string | null>(null);

  // Profile Edit form
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [emailVerificationNotice, setEmailVerificationNotice] = useState(false);

  // Link Booking Modal & Form state
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkRef, setLinkRef] = useState('');
  const [linkPhone, setLinkPhone] = useState('');
  const [linkLoading, setLinkLoading] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [linkSuccess, setLinkSuccess] = useState<string | null>(null);

  // Live Chat / Concierge Messages
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [selectedChatBookingRef, setSelectedChatBookingRef] = useState<string | null>(null);
  const [sendingMsg, setSendingMsg] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);

  // Fetch first page of Bookings immediately (read-only), and run adoption once per session in background.
  const loadBookings = useCallback(async () => {
    try {
      const res = await fetch('/api/public/my-bookings?limit=20', {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = await res.json();
      setBookings(Array.isArray(data.bookings) ? data.bookings : []);
      setReservations(Array.isArray(data.reservations) ? data.reservations : []);
      if (data.loyalty && typeof data.loyalty.points === 'number') {
        setLoyalty({ points: data.loyalty.points, tier: data.loyalty.tier || 'EXPLORER' });
      }
      setNextCursor(data.pagination?.nextCursor || null);

      const userId = data.user?.id;
      if (userId && typeof window !== 'undefined') {
        const adoptedKey = `talago_adopted_${userId}`;
        if (!sessionStorage.getItem(adoptedKey)) {
          sessionStorage.setItem(adoptedKey, '1');
          fetch('/api/public/my-bookings/adopt', {
            method: 'POST',
            credentials: 'same-origin',
          })
            .then((r) => (r.ok ? r.json() : null))
            .then((adoptData) => {
              if (adoptData?.adopted) {
                fetch('/api/public/my-bookings?limit=20', { credentials: 'same-origin', cache: 'no-store' })
                  .then((r2) => (r2.ok ? r2.json() : null))
                  .then((d2) => {
                    if (d2 && Array.isArray(d2.bookings)) {
                      setBookings(d2.bookings);
                      if (Array.isArray(d2.reservations)) setReservations(d2.reservations);
                      setNextCursor(d2.pagination?.nextCursor || null);
                    }
                  })
                  .catch(() => {});
              }
            })
            .catch(() => {});
        }
      }
    } catch (e) {
      console.warn('Failed to load bookings:', e);
    }
  }, []);

  const loadMoreBookings = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/public/my-bookings?limit=20&cursor=${encodeURIComponent(nextCursor)}`, {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.bookings)) {
        setBookings((prev) => [...prev, ...data.bookings]);
      }
      setNextCursor(data.pagination?.nextCursor || null);
    } catch (e) {
      console.warn('Failed to load more bookings:', e);
    } finally {
      setLoadingMore(false);
    }
  };

  const handleWithdrawRequest = async () => {
    if (!withdrawTarget || withdrawing) return;
    setWithdrawing(true);
    setWithdrawError(null);
    try {
      const res = await fetch('/api/public/booking-interest/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          leadId: withdrawTarget.leadId || withdrawTarget.id,
          attemptId: withdrawTarget.attemptId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setWithdrawError(data.error || 'Could not withdraw request.');
        return;
      }
      setReservations((prev) => prev.filter((r) => r.id !== withdrawTarget.id));
      setWithdrawTarget(null);
    } catch {
      setWithdrawError('Network error while withdrawing request.');
    } finally {
      setWithdrawing(false);
    }
  };

  // Kick off bookings fetch immediately on mount in parallel with /api/auth/session
  // (avoids serial auth -> bookings waterfall)
  const initialBookingsFetchRef = useRef(false);
  useEffect(() => {
    if (initialBookingsFetchRef.current) return;
    initialBookingsFetchRef.current = true;
    void loadBookings();
  }, [loadBookings]);

  // Synchronize immediately with central useAuth state
  useEffect(() => {
    if (authLoading) return;
    if (isAuthenticated && authUser) {
      setAuthenticated(true);
      setUserProfile(authUser as any);
      setEditName(authUser.name || '');
      setEditEmail(
        authUser.email && !authUser.email.endsWith('@noreply.talago.com')
          ? authUser.email
          : ''
      );
      setEditPhone(authUser.phone || authUser.telegramPhone || '');
      setLoading(false);
    } else {
      setAuthenticated(false);
      setUserProfile(null);
      setBookings([]);
      setReservations([]);
      setLoading(false);
    }
  }, [authLoading, isAuthenticated, authUser]);

  const fetchChatMessages = useCallback(async (refOverride?: string | null) => {
    const bookingRef = refOverride !== undefined ? refOverride : selectedChatBookingRef;
    if (!bookingRef) {
      setMessages([]);
      return;
    }
    setChatLoading(true);
    try {
      const url = bookingRef.startsWith('lead:')
        ? `/api/public/live-chat/messages?leadId=${encodeURIComponent(bookingRef.replace(/^lead:/, ''))}`
        : `/api/public/live-chat/messages?bookingReference=${encodeURIComponent(bookingRef)}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setMessages(Array.isArray(data.messages) ? data.messages : []);
        // Mark active conversation read in local state
        setBookings((prev) =>
          prev.map((b) =>
            b.bookingReference === bookingRef ? { ...b, hasUnreadAdminReply: false, unreadAdminCount: 0 } : b
          )
        );
        setReservations((prev) =>
          prev.map((r) => {
            const refKey = r.leadId ? `lead:${r.leadId}` : (r.reservationReference || r.id);
            return refKey === bookingRef || r.id === bookingRef || r.leadId === bookingRef
              ? { ...r, hasUnreadAdminReply: false, unreadAdminCount: 0 }
              : r;
          })
        );
      }
    } catch {}
    finally {
      setChatLoading(false);
    }
  }, [selectedChatBookingRef]);

  useEffect(() => {
    if (activeTab === 'messages') {
      if (!selectedChatBookingRef) {
        if (bookings.length > 0) {
          setSelectedChatBookingRef(bookings[0].bookingReference);
        } else if (reservations.length > 0) {
          const firstRes = reservations[0];
          setSelectedChatBookingRef(firstRes.leadId ? `lead:${firstRes.leadId}` : (firstRes.reservationReference || firstRes.id));
        }
      } else {
        fetchChatMessages();
      }

      const pollTimer = setInterval(() => {
        fetchChatMessages();
      }, 15000);
      return () => clearInterval(pollTimer);
    }
  }, [activeTab, selectedChatBookingRef, bookings, reservations, fetchChatMessages]);

  // Sign out handler
  const handleSignOut = async () => {
    await signOut();
    window.location.href = '/';
  };

  // Profile save handler
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess(false);

    const trimmedName = editName.trim();
    if (trimmedName.length < 2) {
      setProfileError('Display name must be at least 2 characters');
      return;
    }

    const trimmedEmail = editEmail.trim().toLowerCase();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setProfileError('Please enter a valid email address');
      return;
    }

    const trimmedPhone = editPhone.trim();
    const normalizedPhone = trimmedPhone ? normalizePhoneNumber(trimmedPhone) : '';
    if (normalizedPhone) {
      const phoneErr = validateInternationalPhone(normalizedPhone);
      if (phoneErr) {
        setProfileError(phoneErr);
        return;
      }
    }

    setProfileSaving(true);
    setEmailVerificationNotice(false);

    try {
      const res = await fetch('/api/auth/session', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          ...(trimmedEmail ? { email: trimmedEmail } : {}),
          phone: normalizedPhone,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update profile');
      }

      setProfileSuccess(true);
      setIsEditingProfile(false);
      if (data.emailPendingVerification) {
        setEmailVerificationNotice(true);
      }
      if (data.user) {
        setUserProfile((prev) =>
          prev
            ? { ...prev, name: data.user.name, phone: data.user.phone, email: data.user.email }
            : prev
        );
        updateUserLocally({
          name: data.user.name,
          phone: data.user.phone,
          email: data.user.email,
        });
      }
      setTimeout(() => setProfileSuccess(false), 4000);
    } catch (err: any) {
      setProfileError(err.message || 'Error updating profile');
    } finally {
      setProfileSaving(false);
    }
  };

  // Send chat message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || sendingMsg) return;

    const text = chatInput.trim();
    setChatInput('');
    setSendingMsg(true);

    try {
      const res = await fetch('/api/public/live-chat/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          bookingReference: selectedChatBookingRef || undefined,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.message) {
          setMessages((prev) => [...prev, data.message]);
        }
      }
    } catch (err) {
      console.error('Send message error:', err);
    } finally {
      setSendingMsg(false);
    }
  };

  const openLinkModal = () => {
    if (userProfile?.phone && !linkPhone) {
      setLinkPhone(userProfile.phone);
    }
    setLinkError(null);
    setLinkSuccess(null);
    setShowLinkModal(true);
  };

  // Link guest booking to account
  const handleLinkBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkRef.trim() || !linkPhone.trim()) {
      setLinkError('Please enter both booking reference and contact phone number.');
      return;
    }

    setLinkLoading(true);
    setLinkError(null);
    setLinkSuccess(null);

    try {
      const { data: { session: curSess } } = await supabaseClient.auth.getSession();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (curSess?.access_token) {
        headers['Authorization'] = `Bearer ${curSess.access_token}`;
      }

      const res = await fetch('/api/public/my-bookings/link', {
        method: 'POST',
        headers,
        credentials: 'same-origin',
        body: JSON.stringify({
          bookingReference: linkRef.trim(),
          phone: linkPhone.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to link booking.');
      }

      setLinkSuccess(data.message || 'Booking linked successfully to your account!');
      setLinkRef('');
      setLinkPhone('');
      await loadBookings();
      setTimeout(() => {
        setShowLinkModal(false);
        setLinkSuccess(null);
      }, 2000);
    } catch (err: any) {
      setLinkError(err.message || 'Could not link booking.');
    } finally {
      setLinkLoading(false);
    }
  };

  // Filtered bookings
  const upcomingBookings = useMemo(() => {
    const now = new Date();
    return bookings.filter((b) => new Date(b.travelDate) >= now && b.status !== 'CANCELLED');
  }, [bookings]);

  const pastBookings = useMemo(() => {
    const now = new Date();
    return bookings.filter((b) => {
      const d = new Date(b.travelDate);
      d.setHours(23, 59, 59, 999);
      return d.getTime() < now.getTime() || b.status === 'COMPLETED' || b.status === 'CANCELLED';
    });
  }, [bookings]);

  const displayedBookings = useMemo(() => {
    if (bookingFilter === 'UPCOMING') return upcomingBookings;
    if (bookingFilter === 'PENDING') return bookings.filter((b) => b.status === 'PENDING');
    if (bookingFilter === 'CANCELLED') return bookings.filter((b) => b.status === 'CANCELLED');
    if (bookingFilter === 'PAST') return pastBookings;
    return bookings;
  }, [bookingFilter, bookings, upcomingBookings, pastBookings]);

  const unreadMessagesCount = useMemo(() => {
    let count = 0;
    for (const b of bookings) {
      count += b.unreadAdminCount ?? (b.hasUnreadAdminReply ? 1 : 0);
    }
    for (const r of reservations) {
      count += r.unreadAdminCount ?? (r.hasUnreadAdminReply ? 1 : 0);
    }
    return count;
  }, [bookings, reservations]);

  // Loading indicator — never flash unauthenticated view while session is being verified
  if (loading || authenticated === null) {
    return (
      <div className="min-h-screen bg-[#070F1E] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-[#00E5FF]" />
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Loading Talago Account…</p>
        </div>
      </div>
    );
  }

  // Not authenticated view -> Clean, localized member access prompt (only shown if definitively unauthenticated)
  if (authenticated === false) {
    return (
      <div className="min-h-screen bg-[#070F1E] text-slate-100 flex items-center justify-center p-5 sm:p-8">
        <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#0B1528] p-7 sm:p-10 shadow-2xl shadow-black/80 text-center space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#00E5FF]/10 text-[#00E5FF] border border-[#00E5FF]/25 shadow-lg shadow-[#00E5FF]/10">
            <User className="h-8 w-8" />
          </div>

          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white">{dict.account.authRequired.title}</h1>
            <p className="mt-2 text-xs sm:text-sm text-slate-400 leading-relaxed">
              {dict.account.authRequired.subtitle}
            </p>
          </div>

          <div className="pt-2 space-y-3">
            <Link
              href="/auth?returnTo=/account"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#0284C7] py-3.5 px-6 text-xs font-black uppercase tracking-wider text-[#070F1E] shadow-lg shadow-[#00E5FF]/20 hover:scale-[1.02] active:scale-[0.98] transition"
            >
              <User className="h-4 w-4" />
              <span>{dict.account.authRequired.signInButton}</span>
            </Link>

            <div className="pt-4 border-t border-white/10">
              <p className="text-xs text-slate-400 mb-3">{dict.account.authRequired.orGuest}</p>
              <Link
                href="/my-bookings"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-2.5 px-5 text-xs font-bold text-slate-200 hover:bg-white/10 transition"
              >
                <Ticket className="h-4 w-4 text-[#00E5FF]" />
                <span>{dict.account.authRequired.guestLookupButton}</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const displayName = userProfile?.name || 'Traveler';
  const displayEmail = userProfile?.email?.endsWith('@noreply.talago.com') ? null : userProfile?.email;
  const userInitial = displayName.charAt(0).toUpperCase() || 'T';

  return (
    <div className="min-h-screen bg-[#070F1E] text-slate-100 font-sans pb-20">
      {/* ── Top Header Banner ── */}
      <div className="relative border-b border-white/10 bg-[#0B1528] pt-12 pb-8 px-5 sm:px-8 lg:px-12">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4 sm:gap-5">
            {userProfile?.telegramPhotoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- legacy preview/avatar img; migrates to next/image in P2-P4
              <img
                src={userProfile.telegramPhotoUrl}
                alt={displayName}
                className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl object-cover border-2 border-[#00E5FF] shadow-lg shadow-[#00E5FF]/20 shrink-0"
              />
            ) : (
              <div className="flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#00E5FF] to-[#0284C7] text-2xl sm:text-3xl font-black text-[#070F1E] shadow-lg shadow-[#00E5FF]/20">
                {userInitial}
              </div>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#00E5FF]/10 border border-[#00E5FF]/30 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#00E5FF]">
                  <Sparkles className="h-3 w-3" />
                  {dict.account.travelerBadge}
                </span>
                {userProfile?.telegramUsername && (
                  <span className="inline-block rounded-full bg-sky-500/10 border border-sky-500/20 px-2.5 py-0.5 text-[10px] font-mono text-sky-300">
                    @{userProfile.telegramUsername}
                  </span>
                )}
              </div>
              <h1 className="text-xl sm:text-3xl font-black text-white truncate">
                {dict.account.welcome}, {displayName}
              </h1>
              {displayEmail && <p className="text-xs text-slate-400 mt-0.5 truncate">{displayEmail}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/experiences"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#0284C7] px-4 py-2.5 text-xs font-black uppercase tracking-wider text-[#070F1E] shadow-md shadow-[#00E5FF]/20 hover:scale-105 transition"
            >
              <span>{dict.account.overview.exploreButton}</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-slate-300 hover:text-red-400 hover:border-red-500/30 hover:bg-red-500/10 transition"
              title={dict.account.security.signOutButton}
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">{dict.navbar.logout}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Main Layout: Tabs + Content ── */}
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pt-8">
        {/* Navigation Tabs Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 no-scrollbar border-b border-white/10">
          {[
            { key: 'overview', label: dict.account.tabs.overview, icon: LayoutDashboard },
            { key: 'bookings', label: dict.account.tabs.bookings, icon: Ticket, badge: bookings.length },
            {
              key: 'messages',
              label: dict.account.tabs.messages,
              icon: MessageSquare,
              badge: unreadMessagesCount > 0 ? unreadMessagesCount : undefined,
              isUnreadAlert: unreadMessagesCount > 0,
            },
            { key: 'favorites', label: dict.account.tabs.favorites, icon: Heart, badge: wishlist.length },
            { key: 'profile', label: dict.account.tabs.profile, icon: User },
            { key: 'preferences', label: dict.account.tabs.preferences, icon: Settings },
            { key: 'security', label: dict.account.tabs.security, icon: ShieldCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key as TabKey)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#00E5FF] text-[#070F1E] shadow-md shadow-[#00E5FF]/20 font-black'
                    : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span
                    className={`ml-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1.5 text-[10px] font-black ${
                      (tab as any).isUnreadAlert
                        ? 'bg-emerald-400 text-[#070F1E] animate-pulse'
                        : isActive
                        ? 'bg-[#070F1E] text-[#00E5FF]'
                        : 'bg-[#00E5FF]/20 text-[#00E5FF]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ── TAB 1: OVERVIEW ── */}
        {activeTab === 'overview' && (
          <div className="pt-8 space-y-8 animate-in fade-in duration-150">
            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider">{dict.account.overview.upcomingTrips}</span>
                  <CalendarDays className="h-4 w-4 text-[#00E5FF]" />
                </div>
                <p className="text-2xl sm:text-3xl font-black text-white">{upcomingBookings.length}</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider">{dict.account.overview.totalBookings}</span>
                  <Ticket className="h-4 w-4 text-emerald-400" />
                </div>
                <p className="text-2xl sm:text-3xl font-black text-white">{bookings.length}</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider">{dict.account.overview.savedFavorites}</span>
                  <Heart className="h-4 w-4 text-rose-400" />
                </div>
                <p className="text-2xl sm:text-3xl font-black text-white">{wishlist.length}</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider">{dict.account.overview.unreadMessages}</span>
                  <MessageSquare className="h-4 w-4 text-amber-400" />
                </div>
                <p className="text-2xl sm:text-3xl font-black text-white">{messages.length}</p>
              </div>
            </div>

            {/* Traveler Loyalty Tier Card */}
            {(() => {
              const tierProgress = getNextTierThreshold(loyalty.points);
              const tierColors =
                loyalty.tier === 'VIP'
                  ? 'border-amber-400/30 bg-gradient-to-r from-amber-500/15 via-amber-400/5 to-transparent text-amber-300'
                  : loyalty.tier === 'VOYAGER'
                  ? 'border-[#00E5FF]/30 bg-gradient-to-r from-[#00E5FF]/15 via-[#00E5FF]/5 to-transparent text-[#00E5FF]'
                  : 'border-white/10 bg-white/[0.02] text-slate-300';
              return (
                <div className={`rounded-2xl border p-5 ${tierColors}`}>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
                        <Star className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-widest opacity-80">Talago Loyalty Tier</p>
                        <p className="text-lg font-black text-white">{loyalty.tier}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-black text-white">{loyalty.points.toLocaleString()}</p>
                      <p className="text-[11px] font-semibold text-slate-400">Points Earned</p>
                    </div>
                  </div>
                  <div className="mt-4">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#00E5FF] to-amber-400 transition-all duration-500"
                        style={{ width: `${tierProgress.progressPct}%` }}
                      />
                    </div>
                    <p className="mt-2 text-xs text-slate-400">
                      {tierProgress.nextTier
                        ? `${tierProgress.remainingPoints.toLocaleString()} pts to reach ${tierProgress.nextTier}`
                        : 'Top VIP tier unlocked — priority concierge & exclusive perks active'}
                    </p>
                  </div>
                </div>
              );
            })()}

            {/* Upcoming Journey Hero Card */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                  <CalendarDays className="h-5 w-5 text-[#00E5FF]" />
                  <span>{dict.account.overview.upcomingTrips}</span>
                </h2>
                {bookings.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('bookings')}
                    className="text-xs font-bold text-[#00E5FF] hover:underline flex items-center gap-1"
                  >
                    <span>{dict.account.overview.viewAllBookings}</span>
                    <span>→</span>
                  </button>
                )}
              </div>

              {upcomingBookings.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {upcomingBookings.slice(0, 2).map((booking) => {
                    const title = getTourTitle(booking.tour, language);
                    return (
                      <div
                        key={booking.id}
                        className="rounded-3xl border border-white/10 bg-[#0B1528] p-5 sm:p-6 shadow-xl flex flex-col justify-between space-y-4 hover:border-[#00E5FF]/30 transition"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono font-bold text-[#00E5FF] mb-2">
                              {booking.bookingReference}
                            </span>
                            <h3 className="text-base font-black text-white line-clamp-1">{title}</h3>
                            <p className="text-xs text-slate-400 mt-1 flex items-center gap-2">
                              <CalendarDays className="h-3.5 w-3.5 text-slate-500" />
                              <span>{new Date(booking.travelDate).toLocaleDateString(language, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                              <span>·</span>
                              <span>{booking.guestCount} {dict.account.bookings.guestsLabel}</span>
                            </p>
                          </div>
                          <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-black uppercase">
                            {dict.account.bookings.statusConfirmed}
                          </span>
                        </div>

                        <div className="pt-2 border-t border-white/5 flex items-center justify-between">
                          <div>
                            <span className="text-[10px] uppercase font-bold text-slate-500 block">{dict.account.bookings.dueOnArrival}</span>
                            <span className="text-sm font-bold text-white">
                              {booking.amountDueOnArrival ? formatPrice(booking.amountDueOnArrival) : '$0'}
                            </span>
                          </div>
                          {booking.status !== 'CANCELLED' && booking.status !== 'COMPLETED' && (new Date(booking.travelDate) >= new Date()) && (
                            booking.hasPendingCancellationRequest ? (
                              <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 px-3 py-2 text-xs font-bold text-amber-300">
                                <Clock className="h-3.5 w-3.5" />
                                <span>Cancellation Pending</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setCancelTargetBooking(booking)}
                                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 px-3.5 py-2.5 text-xs font-bold text-red-300 transition"
                              >
                                <XCircle className="h-3.5 w-3.5 text-red-400" />
                                <span>Cancel</span>
                              </button>
                            )
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedChatBookingRef(booking.bookingReference);
                              setActiveTab('messages');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition hover:border-[#00E5FF]/40 hover:text-[#00E5FF]"
                          >
                            <MessageSquare className="h-3.5 w-3.5 text-[#00E5FF]" />
                            <span>Chat</span>
                          </button>
                          <a
                            href={`/booking/${booking.accessToken}`}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#00E5FF] px-4 py-2 text-xs font-black uppercase tracking-wider text-[#070F1E] shadow-sm hover:scale-105 transition"
                          >
                            <Ticket className="h-3.5 w-3.5" />
                            <span>{dict.account.bookings.viewBoardingPass}</span>
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : bookings.length > 0 ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Recent Completed & Past Trips</p>
                      <p className="text-xs text-slate-500 mt-0.5">You have {bookings.length} trip(s) recorded in your account.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('bookings')}
                      className="text-xs font-bold text-[#00E5FF] hover:underline"
                    >
                      View All Trips ({bookings.length}) →
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {bookings.slice(0, 2).map((booking) => {
                      const title = getTourTitle(booking.tour, language);
                      return (
                        <div
                          key={booking.id}
                          className="rounded-3xl border border-white/10 bg-[#0B1528] p-5 sm:p-6 shadow-xl flex flex-col justify-between space-y-4 hover:border-white/20 transition"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono font-bold text-[#00E5FF] mb-2">
                                {booking.bookingReference}
                              </span>
                              <h3 className="text-base font-black text-white line-clamp-1">{title}</h3>
                              <p className="text-xs text-slate-400 mt-1 flex items-center gap-2">
                                <CalendarDays className="h-3.5 w-3.5 text-slate-500" />
                                <span>{new Date(booking.travelDate).toLocaleDateString(language, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                                <span>·</span>
                                <span>{booking.guestCount} {dict.account.bookings.guestsLabel}</span>
                              </p>
                            </div>
                            <span className="px-2.5 py-1 rounded-full bg-sky-500/10 text-sky-400 border border-sky-500/20 text-[10px] font-black uppercase">
                              {booking.status}
                            </span>
                          </div>

                          <div className="pt-2 border-t border-white/5 flex items-center justify-between gap-2">
                            <a
                              href={`/voucher/${booking.accessToken}`}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/20 bg-emerald-500/10 hover:bg-emerald-500/20 px-3.5 py-2 text-xs font-bold text-emerald-300 transition"
                            >
                              <Ticket className="h-3.5 w-3.5" />
                              <span>Voucher</span>
                            </a>
                            <a
                              href={getWhatsAppUrl(`Hello Talago Concierge! I have a question regarding my booking reference: ${booking.bookingReference}.`)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/20 bg-emerald-500/10 hover:bg-emerald-500/20 px-3.5 py-2 text-xs font-bold text-emerald-300 transition"
                              title="Chat with Talago Concierge on WhatsApp"
                            >
                              <MessageSquare className="h-3.5 w-3.5 text-emerald-400" />
                              <span>WhatsApp</span>
                            </a>
                            <a
                              href={`/booking/${booking.accessToken}`}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#00E5FF] px-4 py-2 text-xs font-black uppercase tracking-wider text-[#070F1E] shadow-sm hover:scale-105 transition"
                            >
                              <CreditCard className="h-3.5 w-3.5" />
                              <span>{dict.account.bookings.viewBoardingPass}</span>
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="rounded-3xl border border-dashed border-white/10 bg-white/[0.01] p-8 sm:p-12 text-center space-y-4">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 text-slate-500">
                    <CalendarDays className="h-7 w-7" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">{dict.account.overview.noUpcoming}</h3>
                    <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">{dict.account.overview.noUpcomingDesc}</p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                    <Link
                      href="/experiences"
                      className="inline-flex items-center gap-2 rounded-xl bg-[#00E5FF] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-[#070F1E] shadow-md shadow-[#00E5FF]/20 hover:scale-105 transition"
                    >
                      <span>{dict.account.overview.browseTours}</span>
                      <span>→</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => openLinkModal()}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/10 transition"
                    >
                      <Plus className="h-3.5 w-3.5 text-[#00E5FF]" />
                      <span>Link Guest Booking</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Actions & Help Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 space-y-3">
                <h3 className="text-sm font-black text-white flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-[#00E5FF]" />
                  <span>{dict.account.messages.title}</span>
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {dict.account.messages.conciergeNotice}
                </p>
                <div className="pt-2 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab('messages')}
                    className="rounded-xl bg-white/10 hover:bg-white/15 px-4 py-2 text-xs font-bold text-white transition"
                  >
                    {dict.account.messages.activeChat}
                  </button>
                  <a
                    href={getWhatsAppUrl('I need support with my Talago booking')}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-4 py-2 text-xs font-bold text-emerald-400 transition"
                  >
                    {dict.account.messages.whatsappDirect}
                  </a>
                </div>
              </div>

              <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 space-y-3">
                <h3 className="text-sm font-black text-white flex items-center gap-2">
                  <User className="h-4 w-4 text-[#00E5FF]" />
                  <span>{dict.account.profile.title}</span>
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {userProfile?.isTelegram
                    ? dict.account.profile.telegramConnected
                    : userProfile?.provider === 'google'
                    ? dict.account.security.googleConnectedDesc
                    : dict.account.security.emailConnectedDesc}
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('profile')}
                    className="rounded-xl bg-white/10 hover:bg-white/15 px-4 py-2 text-xs font-bold text-white transition"
                  >
                    {dict.account.profile.editButton}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 2: MY BOOKINGS ── */}
        {activeTab === 'bookings' && (
          <div className="pt-8 space-y-6 animate-in fade-in duration-150">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-black text-white">{dict.account.bookings.title}</h2>
                <p className="text-xs text-slate-400 mt-0.5">{dict.account.bookings.subtitle}</p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => openLinkModal()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#00E5FF]/30 bg-[#00E5FF]/10 hover:bg-[#00E5FF]/20 px-3.5 py-1.5 text-xs font-bold text-[#00E5FF] transition"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Link Guest Booking</span>
                </button>

                {/* Filter Pills */}
                <div className="flex flex-wrap items-center gap-1.5 bg-white/5 p-1 rounded-xl border border-white/10">
                  {(['ALL', 'UPCOMING', 'PENDING', 'PAST', 'CANCELLED'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setBookingFilter(f)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                        bookingFilter === f
                          ? 'bg-[#00E5FF] text-[#070F1E] font-black shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {f === 'ALL'
                        ? dict.account.bookings.filterAll
                        : f === 'UPCOMING'
                        ? dict.account.bookings.filterUpcoming
                        : f === 'PENDING'
                        ? dict.account.bookings.statusPending
                        : f === 'CANCELLED'
                        ? dict.account.bookings.statusCancelled
                        : dict.account.bookings.filterPast}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {displayedBookings.length > 0 ? (
              <div className="space-y-4">
                {displayedBookings.map((booking, index) => {
                  const title = getTourTitle(booking.tour, language);
                  const isPast = new Date(booking.travelDate) < new Date();
                  return (
                    <div
                      key={booking.id}
                      className="rounded-3xl border border-white/10 bg-[#0B1528] p-5 sm:p-6 shadow-xl space-y-4 hover:border-white/20 transition"
                    >
                      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                        <div className="flex items-start gap-4 min-w-0">
                          {booking.tour?.thumbnailUrl || booking.tour?.coverImage ? (
                            <div className="relative h-20 w-24 rounded-2xl overflow-hidden shrink-0 border border-white/10 bg-slate-900">
                              <Image
                                src={booking.tour.thumbnailUrl || booking.tour.coverImage!}
                                alt={title}
                                fill
                                // Card thumb is 96px wide: ask for that size
                                // instead of the full original, and lazy-load
                                // every card below the first one.
                                sizes="96px"
                                loading={index === 0 ? 'eager' : 'lazy'}
                                className="object-cover"
                              />
                            </div>
                          ) : (
                            <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-2xl bg-white/5 border border-white/10 text-[#00E5FF]">
                              <Ticket className="h-8 w-8" />
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-mono text-xs font-bold text-[#00E5FF] bg-white/5 px-2.5 py-0.5 rounded-full border border-white/10">
                                {booking.bookingReference}
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${
                                  booking.status === 'CONFIRMED'
                                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                    : booking.status === 'COMPLETED'
                                    ? 'bg-sky-500/10 text-sky-400 border-sky-500/20'
                                    : 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                                }`}
                              >
                                {booking.status === 'CONFIRMED'
                                  ? dict.account.bookings.statusConfirmed
                                  : booking.status === 'COMPLETED'
                                  ? dict.account.bookings.statusCompleted
                                  : booking.status}
                              </span>
                            </div>
                            <h3 className="text-base font-bold text-white line-clamp-1">{title}</h3>
                            <p className="text-xs text-slate-400 mt-1 flex flex-wrap items-center gap-3">
                              <span className="flex items-center gap-1">
                                <CalendarDays className="h-3.5 w-3.5 text-slate-500" />
                                {new Date(booking.travelDate).toLocaleDateString(language, { day: 'numeric', month: 'short', year: 'numeric' })}
                              </span>
                              <span>·</span>
                              <span>{booking.guestCount} {dict.account.bookings.guestsLabel}</span>
                              {booking.amountDueOnArrival !== null && booking.amountDueOnArrival > 0 && (
                                <>
                                  <span>·</span>
                                  <span className="text-amber-300 font-bold">
                                    {dict.account.bookings.dueOnArrival}: {formatPrice(booking.amountDueOnArrival)}
                                  </span>
                                </>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 w-full md:w-auto justify-end pt-3 md:pt-0 border-t md:border-t-0 border-white/5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => setExpandedBookingId((prev) => (prev === booking.id ? null : booking.id))}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-3 py-2.5 text-xs font-bold text-slate-200 transition"
                          >
                            <Info className="h-3.5 w-3.5 text-slate-400" />
                            <span>{expandedBookingId === booking.id ? 'Hide Details' : 'Details'}</span>
                            {expandedBookingId === booking.id ? (
                              <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                            )}
                          </button>

                                                    {booking.status !== 'CANCELLED' && booking.status !== 'COMPLETED' && !isPast && (
                            booking.hasPendingCancellationRequest ? (
                              <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 px-3 py-2 text-xs font-bold text-amber-300">
                                <Clock className="h-3.5 w-3.5" />
                                <span>Cancellation Pending</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setCancelTargetBooking(booking)}
                                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 px-3.5 py-2.5 text-xs font-bold text-red-300 transition"
                              >
                                <XCircle className="h-3.5 w-3.5 text-red-400" />
                                <span>Cancel</span>
                              </button>
                            )
                          )}
<button
                            type="button"
                            onClick={() => {
                              setSelectedChatBookingRef(booking.bookingReference);
                              setActiveTab('messages');
                            }}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white transition hover:border-[#00E5FF]/40 hover:text-[#00E5FF]"
                          >
                            <MessageSquare className="h-3.5 w-3.5 text-[#00E5FF]" />
                            <span>Chat</span>
                          </button>

                          <a
                            href={`/voucher/${booking.accessToken}`}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-3.5 py-2.5 text-xs font-bold text-emerald-300 transition"
                          >
                            <Ticket className="h-3.5 w-3.5" />
                            <span>Voucher</span>
                          </a>

                          <a
                            href={getWhatsAppUrl(`Hello Talago Concierge! I have a question regarding my booking reference: ${booking.bookingReference} (${title}).`)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-3.5 py-2.5 text-xs font-bold text-emerald-300 transition"
                            title="Chat with Talago Concierge on WhatsApp"
                          >
                            <MessageSquare className="h-3.5 w-3.5 text-emerald-400" />
                            <span>WhatsApp</span>
                          </a>

                          <a
                            href={`/booking/${booking.accessToken}`}
                            className="flex-1 md:flex-initial inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#0284C7] px-4 py-2.5 text-xs font-black uppercase tracking-wider text-[#070F1E] shadow-sm hover:scale-105 transition"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            <span>{dict.account.bookings.viewBoardingPass}</span>
                          </a>

                          {/* Self-service hotel/pickup edit — only for confirmed upcoming bookings */}
                          {!isPast && booking.status === 'CONFIRMED' && (
                            <a
                              href={`/booking/${booking.accessToken}#edit-hotel`}
                              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-3.5 py-2.5 text-xs font-bold text-slate-300 hover:text-[#00E5FF] hover:border-[#00E5FF]/30 transition"
                              title="Update your hotel and room number"
                            >
                              <MapPin className="h-3.5 w-3.5" />
                              <span>Edit Hotel</span>
                            </a>
                          )}

                          {isPast && (
                            <button
                              type="button"
                              onClick={() => setActiveReviewTour({ id: booking.tourId, title })}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs font-bold text-slate-300 hover:text-white hover:bg-white/10 transition"
                            >
                              <Star className="h-3.5 w-3.5 text-amber-400" />
                              <span>Review</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Expandable In-Account Booking Details View */}
                      {expandedBookingId === booking.id && (
                        <div className="pt-4 border-t border-white/5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs bg-white/[0.02] p-4 rounded-2xl animate-in fade-in duration-150">
                          <div>
                            <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Pickup Location & Hotel</span>
                            <p className="font-semibold text-white">
                              {booking.hotelName || booking.pickupLocationName || 'To be coordinated with concierge'}
                            </p>
                            {booking.roomNumber && (
                              <p className="text-slate-400 text-[11px] mt-0.5">Room: {booking.roomNumber}</p>
                            )}
                          </div>

                          <div>
                            <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Pickup Time</span>
                            <p className="font-semibold text-white">
                              {booking.selectedPickupTime || 'Supplier will confirm in chat'}
                            </p>
                            {booking.pickupDirectives && (
                              <p className="text-slate-400 text-[11px] mt-0.5 line-clamp-1">{booking.pickupDirectives}</p>
                            )}
                          </div>

                          <div>
                            <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Guests Breakdown</span>
                            <p className="font-semibold text-white">
                              {booking.guestCount} Guests
                              {(booking.adultsCount || 0) > 0 && ` (${booking.adultsCount} Adults`}
                              {(booking.childrenCount || 0) > 0 && `, ${booking.childrenCount} Children`}
                              {(booking.infantsCount || 0) > 0 && `, ${booking.infantsCount} Infants`}
                              {(booking.adultsCount || 0) > 0 && ')'}
                            </p>
                          </div>

                          <div>
                            <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Payment Scheme</span>
                            <p className="font-semibold text-white">
                              {booking.paymentScheme ? booking.paymentScheme.replace(/_/g, ' ') : 'Pay on Arrival'}
                            </p>
                            <p className="text-slate-400 text-[11px] mt-0.5">
                              Total: {formatPrice(booking.totalPriceUSD)}
                              {booking.amountDueOnArrival != null && booking.amountDueOnArrival > 0 && (
                                <span className="text-amber-300 ml-1">· Due on arrival: {formatPrice(booking.amountDueOnArrival)}</span>
                              )}
                            </p>
                          </div>

                          {booking.specialRequirements && (
                            <div className="sm:col-span-2">
                              <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Special Requirements</span>
                              <p className="text-slate-300 text-[11px]">{booking.specialRequirements}</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-white/10 bg-white/[0.01] p-8 sm:p-12 text-center space-y-4">
                <Ticket className="h-10 w-10 text-slate-600 mx-auto" />
                <div>
                  <h3 className="text-base font-bold text-white">{dict.account.bookings.noBookings}</h3>
                  <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                    {dict.account.bookings.noBookingsDesc} Did you book as a guest? Link your booking to this account anytime.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => openLinkModal()}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#00E5FF] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-[#070F1E] shadow-md shadow-[#00E5FF]/20 hover:scale-105 transition"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Link Guest Booking</span>
                  </button>
                  <Link
                    href="/my-bookings"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/10 transition"
                  >
                    <span>{dict.account.bookings.guestLookupLink}</span>
                    <span>→</span>
                  </Link>
                </div>
              </div>
            )}

            {/* ── Reservations & Inquiry Requests ── */}
            {nextCursor && (
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={loadMoreBookings}
                  disabled={loadingMore}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-5 py-2.5 text-xs font-bold text-slate-200 transition disabled:opacity-50"
                >
                  {loadingMore ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  <span>{loadingMore ? 'Loading more…' : 'Show more bookings'}</span>
                </button>
              </div>
            )}

            {reservations.length > 0 && (
              <div className="mt-8 space-y-3" data-testid="my-requests-section">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black uppercase tracking-wider text-amber-400">
                    My Requests / Preliminary Interests
                  </h3>
                  <span className="text-[11px] text-slate-400">Not yet confirmed · No seat reserved</span>
                </div>
                <div className="space-y-3">
                  {reservations.map((res) => {
                    const resumeHref = res.tourSlug
                      ? `/experiences/${res.tourSlug}?resumeLead=${encodeURIComponent(res.leadId || res.id)}${res.attemptId ? `&attemptId=${encodeURIComponent(res.attemptId)}` : ''}${res.travelDate ? `&date=${encodeURIComponent(res.travelDate)}` : ''}`
                      : null;
                    return (
                      <div
                        key={res.id}
                        data-testid={`request-card-${res.id}`}
                        className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.03] p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            {res.reservationReference && (
                              <span className="font-mono text-xs font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                                {res.reservationReference}
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase border bg-amber-500/10 text-amber-300 border-amber-500/20">
                              {res.status === 'INTERESTED' ? 'Preliminary Interest' : res.status}
                            </span>
                          </div>
                          <p className="text-sm font-bold text-white line-clamp-1">
                            {res.tourTitle || 'Tour Inquiry'}
                          </p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {res.travelDate
                              ? new Date(res.travelDate).toLocaleDateString(language, { day: 'numeric', month: 'short', year: 'numeric' })
                              : 'Date TBD'}
                            {res.adults ? ` · ${res.adults + (res.children || 0)} guests` : ''}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
                          {resumeHref && (
                            <Link
                              href={resumeHref}
                              data-testid={`continue-booking-${res.id}`}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 px-3.5 py-2 text-xs font-black text-[#070F1E] transition shadow-sm"
                            >
                              <span>Continue Booking</span>
                              <ChevronRight className="h-3.5 w-3.5" />
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedChatBookingRef(res.leadId ? `lead:${res.leadId}` : (res.reservationReference || res.id));
                              setActiveTab('messages');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 px-3.5 py-2 text-xs font-bold text-amber-300 transition"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            <span>Open Conversation</span>
                          </button>
                          <button
                            type="button"
                            data-testid={`withdraw-request-${res.id}`}
                            onClick={() => {
                              setWithdrawError(null);
                              setWithdrawTarget(res);
                            }}
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-300 transition"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Withdraw</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── TAB 3: CONCIERGE MESSAGES ── */}
        {activeTab === 'messages' && (
          <div className="pt-8 space-y-6 animate-in fade-in duration-150">
            <div>
              <h2 className="text-lg font-black text-white">{dict.account.messages.title}</h2>
              <p className="text-xs text-slate-400 mt-0.5">{dict.account.messages.subtitle}</p>
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#0B1528] overflow-hidden shadow-2xl flex flex-col h-[560px] max-h-[78dvh]">
              {/* Chat Header */}
              <div className="p-4 border-b border-white/10 bg-white/[0.02] flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-white">
                      {selectedChatBookingRef
                        ? (selectedChatBookingRef.startsWith('lead:')
                            ? `Tour Inquiry ${selectedChatBookingRef.replace(/^lead:/, '').slice(-8).toUpperCase()}`
                            : `Booking ${selectedChatBookingRef}`)
                        : 'Dedicated Tour Messages'}
                    </h4>
                    <p className="text-[10px] text-slate-400">
                      {selectedChatBookingRef
                        ? 'Direct organizer & dispatch conversation'
                        : 'Conversations are linked directly to each booking or inquiry'}
                    </p>
                  </div>
                </div>
                {selectedChatBookingRef && (
                  <button
                    type="button"
                    onClick={() => fetchChatMessages()}
                    className="p-2 text-slate-400 hover:text-white transition"
                    title="Refresh chat"
                  >
                    <RefreshCw className={`h-4 w-4 ${chatLoading ? 'animate-spin' : ''}`} />
                  </button>
                )}
              </div>

              {(bookings.length > 0 || reservations.length > 0) && (
                <div className="px-4 py-2.5 border-b border-white/5 bg-white/[0.01] flex items-center gap-2 overflow-x-auto text-xs shrink-0">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider shrink-0">Conversation:</span>
                  {bookings.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedChatBookingRef(b.bookingReference)}
                      className={`px-3 py-1.5 rounded-lg shrink-0 font-mono text-[11px] font-bold transition flex items-center gap-1.5 ${selectedChatBookingRef === b.bookingReference ? 'bg-[#00E5FF]/20 text-[#00E5FF] border border-[#00E5FF]/30' : 'text-slate-400 hover:text-white bg-white/5'}`}
                    >
                      <Ticket className="h-3 w-3" />
                      <span>{b.bookingReference}</span>
                      {b.hasUnreadAdminReply && (
                        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse ml-0.5" title="New admin reply" />
                      )}
                    </button>
                  ))}
                  {reservations.map((r) => {
                    const refKey = r.leadId ? `lead:${r.leadId}` : (r.reservationReference || r.id);
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setSelectedChatBookingRef(refKey)}
                        className={`px-3 py-1.5 rounded-lg shrink-0 font-mono text-[11px] font-bold transition flex items-center gap-1.5 ${selectedChatBookingRef === refKey ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30' : 'text-slate-400 hover:text-white bg-white/5'}`}
                      >
                        <MessageSquare className="h-3 w-3" />
                        <span>Inquiry {r.reservationReference || `REQ-${r.id.slice(-6).toUpperCase()}`}</span>
                        {r.hasUnreadAdminReply && (
                          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse ml-0.5" title="New admin reply" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Chat Messages Body */}
              <div className="flex-1 p-5 overflow-y-auto space-y-4">
                {!selectedChatBookingRef ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                    <MessageSquare className="h-10 w-10 text-slate-600" />
                    <div>
                      <p className="text-sm font-bold text-white">No active tour conversations</p>
                      <p className="text-xs text-slate-400 mt-1 max-w-sm">
                        Each conversation belongs strictly to a specific tour inquiry or confirmed booking.
                      </p>
                    </div>
                    <Link
                      href="/experiences"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00E5FF] text-[#070F1E] text-xs font-black uppercase hover:scale-105 transition"
                    >
                      Explore Tours
                    </Link>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                    <MessageSquare className="h-8 w-8 text-slate-600" />
                    <div>
                      <p className="text-sm font-bold text-white">{dict.account.messages.noMessages}</p>
                      <p className="text-xs text-slate-400 mt-1 max-w-sm">{dict.account.messages.noMessagesDesc}</p>
                    </div>
                  </div>
                ) : (
                  messages.map((m) => {
                    if (m.sender === 'SYSTEM') {
                      return (
                        <div key={m.id} className="flex justify-center my-2">
                          <div className="max-w-md rounded-2xl border border-sky-400/20 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-200 text-center leading-relaxed shadow-sm">
                            <span className="font-bold text-[#00E5FF] mr-1.5 uppercase tracking-wider text-[10px]">[SYSTEM]</span>
                            {m.body.replace(/^\[SYSTEM BOOKING RECORD\]\s*|^\[BOOKING INITIALIZED\]\s*|^\[STATUS UPDATE\]\s*/, '')}
                            <span className="block mt-1 text-[9px] text-sky-300/60 font-mono">
                              {new Date(m.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                            </span>
                          </div>
                        </div>
                      );
                    }

                    const isMe = m.sender === 'VISITOR';
                    return (
                      <div key={m.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-md rounded-2xl p-3.5 text-xs ${
                            isMe
                              ? 'bg-gradient-to-r from-[#00E5FF] to-[#0284C7] text-[#070F1E] font-medium shadow-md'
                              : 'bg-white/10 text-white border border-white/10'
                          }`}
                        >
                          <p className="leading-relaxed">{m.body}</p>
                          <div
                            className={`flex items-center gap-1 mt-1 text-[9px] ${
                              isMe ? 'text-[#070F1E]/70 justify-end' : 'text-slate-400 justify-start'
                            }`}
                          >
                            <span>
                              {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            {isMe && (
                              m.readAt ? (
                                <span title={`Read ${new Date(m.readAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`} className="inline-flex items-center text-emerald-950 font-bold ml-1">
                                  <CheckCheck className="h-3 w-3" />
                                </span>
                              ) : (
                                <span title="Delivered to dispatch" className="inline-flex items-center text-[#070F1E]/60 ml-1">
                                  <Check className="h-3 w-3" />
                                </span>
                              )
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Chat Input Bar */}
              <form onSubmit={handleSendMessage} className="p-3 border-t border-white/10 bg-[#0B1528] shrink-0 sticky bottom-0 flex items-center gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  disabled={!selectedChatBookingRef}
                  placeholder={!selectedChatBookingRef ? 'Select a conversation above to reply' : dict.account.messages.typePlaceholder}
                  className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-[#00E5FF] focus:outline-none disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={!selectedChatBookingRef || !chatInput.trim() || sendingMsg}
                  className="rounded-xl bg-[#00E5FF] px-4 py-2.5 text-xs font-black uppercase text-[#070F1E] shadow-sm disabled:opacity-40 hover:scale-105 active:scale-95 transition flex items-center gap-1.5"
                >
                  <span>{dict.account.messages.sendButton}</span>
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ── TAB 4: FAVORITES ── */}
        {activeTab === 'favorites' && (
          <div className="pt-8 space-y-6 animate-in fade-in duration-150">
            <div>
              <h2 className="text-lg font-black text-white">{dict.account.favorites.title}</h2>
              <p className="text-xs text-slate-400 mt-0.5">{dict.account.favorites.subtitle}</p>
            </div>

            {wishlist.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {wishlist.map((item) => (
                  <div
                    key={item.id}
                    className="group rounded-3xl border border-white/10 bg-[#0B1528] overflow-hidden shadow-xl flex flex-col justify-between hover:border-[#00E5FF]/40 transition"
                  >
                    <div className="relative h-48 w-full bg-slate-900">
                      {item.coverImage ? (
                        <Image
                          src={item.coverImage}
                          alt={item.title}
                          fill
                          className="object-cover group-hover:scale-105 transition duration-300"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-600">
                          <Ticket className="h-10 w-10" />
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => removeFromWishlist(item.id)}
                        className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 backdrop-blur-md text-rose-400 hover:scale-110 transition"
                        title={dict.account.favorites.removeFavorite}
                      >
                        <Heart className="h-4 w-4 fill-rose-400" />
                      </button>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div>
                        {item.destinationName && (
                          <span className="text-[10px] font-black uppercase tracking-wider text-[#00E5FF] block mb-1">
                            {item.destinationName}
                          </span>
                        )}
                        <h3 className="text-sm font-bold text-white line-clamp-2">{item.title}</h3>
                      </div>

                      <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                        <div>
                          <span className="text-[10px] text-slate-400 block">{dict.account.favorites.fromPrice}</span>
                          <span className="text-base font-black text-white">{formatPrice(item.priceUSD)}</span>
                        </div>
                        <Link
                          href={`/experiences/${item.slug}`}
                          className="rounded-xl bg-[#00E5FF] px-4 py-2 text-xs font-black uppercase text-[#070F1E] shadow-sm hover:scale-105 transition"
                        >
                          {dict.account.favorites.bookNow}
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-white/10 bg-white/[0.01] p-12 text-center space-y-4">
                <Heart className="h-10 w-10 text-slate-600 mx-auto" />
                <div>
                  <h3 className="text-base font-bold text-white">{dict.account.favorites.noFavorites}</h3>
                  <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">{dict.account.favorites.noFavoritesDesc}</p>
                </div>
                <Link
                  href="/experiences"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#00E5FF] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-[#070F1E] shadow-md shadow-[#00E5FF]/20 hover:scale-105 transition"
                >
                  <span>{dict.account.favorites.exploreTours}</span>
                  <span>→</span>
                </Link>
              </div>
            )}
          </div>
        )}

        {/* ── TAB 5: MY PROFILE ── */}
        {activeTab === 'profile' && (
          <div className="pt-8 space-y-6 max-w-2xl animate-in fade-in duration-150">
            <div>
              <h2 className="text-lg font-black text-white">{dict.account.profile.title}</h2>
              <p className="text-xs text-slate-400 mt-0.5">{dict.account.profile.subtitle}</p>
            </div>

            {profileSuccess && (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs font-bold text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{dict.account.profile.savedSuccess}</span>
              </div>
            )}

            {emailVerificationNotice && (
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs font-semibold text-amber-300 flex items-center gap-2">
                <Info className="h-4 w-4 shrink-0 text-amber-400" />
                <span>Your email address has been saved to your profile. Please verify it before using email sign-in or account recovery.</span>
              </div>
            )}

            {profileError && (
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs font-bold text-rose-400 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{profileError}</span>
              </div>
            )}

            <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-6 sm:p-8 space-y-6">
              {!isEditingProfile ? (
                /* Profile Read-Only View */
                <div className="space-y-5">
                  <div className="flex items-center justify-between pb-4 border-b border-white/5">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">{dict.account.profile.fullName}</span>
                      <p className="text-base font-bold text-white mt-0.5">{displayName}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsEditingProfile(true)}
                      className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-white hover:bg-white/10 transition"
                    >
                      {dict.account.profile.editButton}
                    </button>
                  </div>

                  <div className="pb-4 border-b border-white/5">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">{dict.account.profile.emailAddress}</span>
                    {displayEmail ? (
                      <p className="text-sm font-semibold text-slate-200 mt-0.5">{displayEmail}</p>
                    ) : (
                      <div className="mt-2">
                        <button
                          type="button"
                          onClick={() => setIsEditingProfile(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00E5FF]/10 border border-[#00E5FF]/20 text-[#00E5FF] text-xs font-semibold hover:bg-[#00E5FF]/20 transition"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add email address
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="pb-4 border-b border-white/5">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">{dict.account.profile.phoneNumber}</span>
                    <p className="text-sm font-semibold text-slate-200 mt-0.5">
                      {userProfile?.phone || userProfile?.telegramPhone || dict.account.profile.phoneNotShared}
                    </p>
                    {userProfile?.telegramPhoneVerified ? (
                      <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" />
                        {dict.account.profile.phoneVerified}
                      </span>
                    ) : (
                      !userProfile?.phone && (
                        <div className="mt-2">
                          <button
                            type="button"
                            onClick={() => setIsEditingProfile(true)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-semibold hover:bg-amber-500/20 transition"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            Add phone number to link your bookings
                          </button>
                        </div>
                      )
                    )}
                  </div>

                  {userProfile?.isTelegram && (
                    <div className="pb-4 border-b border-white/5 space-y-2">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">{dict.account.profile.telegramIdentity}</span>
                      <div className="flex items-center gap-3">
                        {userProfile.telegramPhotoUrl && (
                          // eslint-disable-next-line @next/next/no-img-element -- legacy preview/avatar img; migrates to next/image in P2-P4
                          <img
                            src={userProfile.telegramPhotoUrl}
                            alt=""
                            className="h-10 w-10 rounded-full object-cover border border-[#00E5FF]/30"
                          />
                        )}
                        <div>
                          <p className="text-xs font-mono font-bold text-[#00E5FF]">
                            {userProfile.telegramUsername ? `@${userProfile.telegramUsername}` : `ID: ${userProfile.telegramId}`}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {userProfile.telegramBotAccess ? dict.account.profile.botEnabled : dict.account.profile.botDisabled}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* Profile Edit Mode */
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">{dict.account.profile.fullName}</label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder={dict.account.profile.namePlaceholder}
                      className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-bold text-white focus:border-[#00E5FF] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">{dict.account.profile.emailAddress}</label>
                    <input
                      type="email"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      placeholder="your@email.com"
                      className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-bold text-white focus:border-[#00E5FF] focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      Used for booking confirmations &amp; future bookings. New or changed emails require verification for login.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">{dict.account.profile.phoneNumber}</label>
                    <CountryCodeSelector
                      value={editPhone}
                      onChange={(val) => setEditPhone(val)}
                    />
                  </div>

                  <div className="pt-3 flex items-center gap-3">
                    <button
                      type="submit"
                      disabled={profileSaving}
                      className="rounded-xl bg-[#00E5FF] px-5 py-2.5 text-xs font-black uppercase text-[#070F1E] shadow-sm disabled:opacity-50 hover:scale-105 transition"
                    >
                      {profileSaving ? 'Saving…' : dict.account.profile.saveButton}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingProfile(false)}
                      className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-slate-300 hover:bg-white/10 transition"
                    >
                      {dict.account.profile.cancelButton}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* ── TAB 6: PREFERENCES ── */}
        {activeTab === 'preferences' && (
          <div className="pt-8 space-y-6 max-w-2xl animate-in fade-in duration-150">
            <div>
              <h2 className="text-lg font-black text-white">{dict.account.preferences.title}</h2>
              <p className="text-xs text-slate-400 mt-0.5">{dict.account.preferences.subtitle}</p>
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-6 sm:p-8 space-y-6">
              {/* Language Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-2 flex items-center gap-2">
                  <Globe className="h-4 w-4 text-[#00E5FF]" />
                  <span>{dict.account.preferences.languageLabel}</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {LANGUAGES.map((code) => {
                    const isSelected = language === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setLanguage(code)}
                        className={`p-3 rounded-xl border text-left text-xs font-bold transition flex flex-col justify-between ${
                          isSelected
                            ? 'border-[#00E5FF] bg-[#00E5FF]/10 text-white shadow-sm'
                            : 'border-white/10 bg-white/5 text-slate-400 hover:border-white/20 hover:text-white'
                        }`}
                      >
                        <span className="text-[10px] font-mono text-[#00E5FF] uppercase">{code}</span>
                        <span className="mt-1">{LANGUAGE_NAMES[code] || code}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Currency Selector */}
              <div className="pt-4 border-t border-white/10">
                <label className="block text-xs font-bold text-slate-300 mb-2 flex items-center gap-2">
                  <Coins className="h-4 w-4 text-[#00E5FF]" />
                  <span>{dict.account.preferences.currencyLabel}</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['USD', 'EUR', 'EGP', 'GBP'] as SupportedCurrency[]).map((c) => {
                    const isSelected = currency === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCurrency(c)}
                        className={`p-3 rounded-xl border text-center text-xs font-bold transition ${
                          isSelected
                            ? 'border-[#00E5FF] bg-[#00E5FF]/10 text-white shadow-sm font-black'
                            : 'border-white/10 bg-white/5 text-slate-400 hover:border-white/20 hover:text-white'
                        }`}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-500 mt-2">{dict.account.preferences.currencyNotice}</p>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 7: SECURITY ── */}
        {activeTab === 'security' && (
          <div className="pt-8 space-y-6 max-w-2xl animate-in fade-in duration-150">
            <div>
              <h2 className="text-lg font-black text-white">{dict.account.security.title}</h2>
              <p className="text-xs text-slate-400 mt-0.5">{dict.account.security.subtitle}</p>
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-6 sm:p-8 space-y-6">
              <div className="space-y-4">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
                  {dict.account.security.signInProvider}
                </h4>

                {userProfile?.isTelegram && (
                  <div className="rounded-2xl border border-sky-500/20 bg-sky-500/5 p-4 flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center font-bold">
                      TG
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">{dict.account.security.telegramAuth}</p>
                      <p className="text-[11px] text-slate-400">{dict.account.security.telegramConnectedDesc}</p>
                    </div>
                  </div>
                )}

                {userProfile?.provider === 'google' && (
                  <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-4 flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold">
                      G
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">{dict.account.security.googleAuth}</p>
                      <p className="text-[11px] text-slate-400">{dict.account.security.googleConnectedDesc}</p>
                    </div>
                  </div>
                )}

                {userProfile?.provider === 'email' && (
                  <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                      @
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">{dict.account.security.emailAuth}</p>
                      <p className="text-[11px] text-slate-400">{dict.account.security.emailConnectedDesc}</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-2.5 text-xs font-bold text-red-400 hover:bg-red-500/20 transition"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{dict.account.security.signOutButton}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Review Modal */}
      {activeReviewTour && (
        <WriteReviewModal
          isOpen={true}
          tourId={activeReviewTour.id}
          tourTitle={activeReviewTour.title}
          onClose={() => setActiveReviewTour(null)}
        />
      )}

      {/* Link Guest Booking Modal */}
      {cancelTargetBooking && (
        <CancellationModal
          isOpen={!!cancelTargetBooking}
          onClose={() => setCancelTargetBooking(null)}
          booking={{
            id: cancelTargetBooking.id,
            bookingReference: cancelTargetBooking.bookingReference,
            accessToken: cancelTargetBooking.accessToken,
            travelDate: cancelTargetBooking.travelDate,
            tourTitle: getTourTitle(cancelTargetBooking.tour, language),
            freeCancellationHours: cancelTargetBooking.tour?.freeCancellationHours ?? 24,
          }}
          onSuccess={(newReq) => {
            setBookings((prev) =>
              prev.map((b) =>
                b.id === cancelTargetBooking.id
                  ? {
                      ...b,
                      hasPendingCancellationRequest: true,
                    }
                  : b
              )
            );
          }}
        />
      )}

      {showLinkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0B1528] p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-[#00E5FF]/10 border border-[#00E5FF]/20 flex items-center justify-center text-[#00E5FF]">
                  <Plus className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Link a Guest Booking</h3>
                  <p className="text-xs text-slate-400">Connect a previous booking to your account</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowLinkModal(false);
                  setLinkError(null);
                  setLinkSuccess(null);
                }}
                className="text-slate-400 hover:text-white transition p-1 text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleLinkBooking} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Booking Reference
                </label>
                <input
                  type="text"
                  value={linkRef}
                  onChange={(e) => setLinkRef(e.target.value)}
                  placeholder="e.g. TLG-2026-M3W6"
                  required
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-mono font-bold text-white placeholder-slate-500 focus:border-[#00E5FF] focus:outline-none transition uppercase"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Contact Phone Number
                </label>
                <input
                  type="tel"
                  value={linkPhone}
                  onChange={(e) => setLinkPhone(e.target.value)}
                  placeholder="e.g. +201222434602"
                  required
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-bold text-white placeholder-slate-500 focus:border-[#00E5FF] focus:outline-none transition"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  The phone number used when the booking was made.
                </p>
              </div>

              {linkError && (
                <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">
                  {linkError}
                </div>
              )}

              {linkSuccess && (
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs text-emerald-300 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{linkSuccess}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowLinkModal(false);
                    setLinkError(null);
                    setLinkSuccess(null);
                  }}
                  className="rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-4 py-2.5 text-xs font-bold text-slate-300 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={linkLoading}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#00E5FF] px-6 py-2.5 text-xs font-black uppercase tracking-wider text-[#070F1E] shadow-lg shadow-[#00E5FF]/20 hover:scale-105 transition disabled:opacity-50"
                >
                  {linkLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                  <span>{linkLoading ? 'Linking…' : 'Link Booking'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ── WITHDRAW REQUEST CONFIRMATION MODAL ── */}
      {withdrawTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070F1E]/80 backdrop-blur-md animate-in fade-in duration-150"
        >
          <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0B1528] p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
                <XCircle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">Withdraw Preliminary Request?</h3>
                <p className="text-xs text-slate-400">
                  {withdrawTarget.tourTitle || 'Tour Inquiry'} ({withdrawTarget.reservationReference})
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              This will mark your preliminary request as withdrawn and remove it from your active requests. Your conversation history will be preserved.
            </p>
            {withdrawError && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
                {withdrawError}
              </div>
            )}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={withdrawing}
                onClick={() => setWithdrawTarget(null)}
                className="rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-4 py-2 text-xs font-bold text-slate-300 transition"
              >
                Keep Request
              </button>
              <button
                type="button"
                data-testid="confirm-withdraw-btn"
                disabled={withdrawing}
                onClick={handleWithdrawRequest}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 px-4 py-2 text-xs font-black text-white transition disabled:opacity-50"
              >
                {withdrawing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{withdrawing ? 'Withdrawing…' : 'Confirm Withdraw'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


