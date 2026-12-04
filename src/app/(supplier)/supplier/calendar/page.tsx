'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { CalendarDays, ChevronLeft, ChevronRight, Loader2, Save, RefreshCw, Copy, Check } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

type CanonicalStatus = 'AVAILABLE' | 'BLACKOUT' | 'CLOSED' | 'SOLD_OUT' | 'PRIVATE_EVENT';

export default function SupplierCalendarPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tours, setTours] = useState<any[]>([]);
  const [selectedTourId, setSelectedTourId] = useState('');
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [rulesMap, setRulesMap] = useState<Record<string, any>>({});

  const [selectedDate, setSelectedDate] = useState<string>('');
  const [editStatus, setEditStatus] = useState<CanonicalStatus>('AVAILABLE');
  const [editPrice, setEditPrice] = useState('');
  const [editCapacity, setEditCapacity] = useState('');

  const [icalUrlInput, setIcalUrlInput] = useState('');
  const [syncingIcal, setSyncingIcal] = useState(false);
  const [icalMessage, setIcalMessage] = useState<string | null>(null);
  const [copiedIcal, setCopiedIcal] = useState(false);

  const loadCalendar = useCallback(async (tourIdToLoad?: string, targetMonth?: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (tourIdToLoad) params.set('tourId', tourIdToLoad);
      if (targetMonth) params.set('month', targetMonth);
      const res = await fetch(`/api/supplier/availability?${params.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setTours(data.tours || []);
        const activeId = tourIdToLoad || data.tours?.[0]?.id || '';
        if (!tourIdToLoad && activeId) {
          setSelectedTourId(activeId);
        }
        const activeTour = (data.tours || []).find((t: any) => t.id === activeId);
        if (activeTour) {
          setIcalUrlInput(activeTour.externalIcalUrl || '');
        }
        const map: Record<string, any> = {};
        (data.rules || []).forEach((r: any) => {
          const key = new Date(r.date).toISOString().slice(0, 10);
          map[key] = r;
        });
        setRulesMap(map);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      loadCalendar(selectedTourId || undefined, month);
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, isAuthenticated, selectedTourId, month, loadCalendar]);

  const handleSelectDay = (dateStr: string) => {
    setSelectedDate(dateStr);
    const existing = rulesMap[dateStr];
    setEditStatus(existing?.status || 'AVAILABLE');
    setEditPrice(existing?.adultPriceOverride != null ? String(existing.adultPriceOverride) : '');
    setEditCapacity(existing?.capacityOverride != null ? String(existing.capacityOverride) : '');
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTourId || !selectedDate) return;
    setSaving(true);
    try {
      const res = await fetch('/api/supplier/availability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tourId: selectedTourId,
          date: selectedDate,
          status: editStatus,
          adultPriceOverride: editPrice,
          capacityOverride: editCapacity,
        }),
      });
      if (res.ok) {
        await loadCalendar(selectedTourId, month);
      }
    } finally {
      setSaving(false);
    }
  };

  const shiftMonth = (delta: number) => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    setMonth(d.toISOString().slice(0, 7));
    setSelectedDate('');
  };

  const [yearNum, monthNum] = month.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(yearNum, monthNum, 0)).getUTCDate();

  if (authLoading || loading) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#070F1E]">
        <Loader2 className="h-8 w-8 animate-spin text-[#00E5FF]" />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#070F1E] px-5 py-10 text-[#F8FAFC] sm:px-8 lg:px-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <Link href="/supplier" className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-[#00E5FF]">
          <ChevronLeft className="h-4 w-4" /> Back to Supplier Dashboard
        </Link>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.24em] text-[#00E5FF]">Inventory &amp; Seasonal Pricing</p>
            <h1 className="mt-2 text-3xl font-black text-white">Availability Calendar</h1>
          </div>
          {tours.length > 0 && (
            <select
              value={selectedTourId}
              onChange={(e) => { setSelectedTourId(e.target.value); setSelectedDate(''); }}
              className="rounded-xl border border-white/10 bg-[#0B1528] px-4 py-2.5 text-sm font-bold text-white outline-none focus:border-[#00E5FF]"
            >
              {tours.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.translations?.en?.title || t.slug} ({t.vertical})
                </option>
              ))}
            </select>
          )}
        </div>

        {tours.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-12 text-center text-sm text-slate-400">
            Submit a listing first to manage its daily availability and seasonal pricing.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Calendar Grid */}
            <div className="lg:col-span-2 rounded-3xl border border-white/10 bg-[#0B1528] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <button type="button" onClick={() => shiftMonth(-1)} className="rounded-xl border border-white/10 p-2 hover:bg-white/5">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-base font-black text-white flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-[#00E5FF]" />
                  {month}
                </span>
                <button type="button" onClick={() => shiftMonth(1)} className="rounded-xl border border-white/10 p-2 hover:bg-white/5">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: daysInMonth }, (_, idx) => {
                  const day = idx + 1;
                  const dateStr = `${month}-${String(day).padStart(2, '0')}`;
                  const rule = rulesMap[dateStr];
                  const isBlocked = rule && rule.status !== 'AVAILABLE';
                  const isIcal = rule?.source === 'ICAL';
                  const isLimited = rule?.status === 'AVAILABLE' && rule?.capacityOverride != null;
                  const isSelected = selectedDate === dateStr;
                  return (
                    <button
                      key={dateStr}
                      type="button"
                      onClick={() => handleSelectDay(dateStr)}
                      className={`flex flex-col items-center justify-center rounded-xl border p-2.5 text-xs transition ${
                        isSelected
                          ? 'border-[#00E5FF] bg-[#00E5FF]/20 text-white ring-1 ring-[#00E5FF]'
                          : isBlocked
                          ? 'border-red-500/40 bg-red-500/15 text-red-300'
                          : isLimited
                          ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                          : 'border-white/10 bg-[#070F1E] text-slate-200 hover:border-[#00E5FF]/40'
                      }`}
                    >
                      <span className="font-black">{day}</span>
                      {rule?.adultPriceOverride != null && (
                        <span className="mt-0.5 text-[10px] font-bold text-[#00E5FF]">${rule.adultPriceOverride}</span>
                      )}
                      {isBlocked && (
                        <span className="mt-0.5 text-[9px] font-bold uppercase">
                          {isIcal ? 'iCal' : rule.status}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Day Editor */}
            <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-6">
              {!selectedDate ? (
                <div className="py-16 text-center text-xs text-slate-400">
                  Select any date on the calendar to block it or override seasonal pricing.
                </div>
              ) : (
                <form onSubmit={handleSaveRule} className="space-y-4">
                  <h3 className="text-base font-black text-white">Date: {selectedDate}</h3>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-400 mb-1">Availability Status</label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as any)}
                      className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white"
                    >
                      <option value="AVAILABLE">Available</option>
                      <option value="BLACKOUT">Blackout / Blocked</option>
                      <option value="SOLD_OUT">Sold Out</option>
                      <option value="CLOSED">Closed</option>
                      <option value="PRIVATE_EVENT">Private Event</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-400 mb-1">Seasonal Price Override (USD)</label>
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      value={editPrice}
                      onChange={(e) => setEditPrice(e.target.value)}
                      placeholder="Leave blank for base price"
                      className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-400 mb-1">Capacity / Rooms Override</label>
                    <input
                      type="number"
                      min={0}
                      value={editCapacity}
                      onChange={(e) => setEditCapacity(e.target.value)}
                      placeholder="Leave blank for default"
                      className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#00E5FF] px-5 py-3 text-xs font-black uppercase text-[#070F1E]"
                  >
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    Save Date Rule
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* iCal Calendar Sync (Airbnb / Booking.com Two-Way Sync) */}
        {selectedTourId && (
          <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-black text-white">External Calendar Sync (iCal .ics)</h3>
                <p className="text-xs text-slate-400">
                  Prevent double bookings by syncing calendars with Airbnb, Booking.com, or Viator.
                </p>
              </div>
              {(() => {
                const activeTour = tours.find((t) => t.id === selectedTourId);
                return activeTour?.icalLastSyncedAt ? (
                  <span className="text-[11px] font-semibold text-emerald-400">
                    Last synced: {new Date(activeTour.icalLastSyncedAt).toLocaleString()}
                  </span>
                ) : null;
              })()}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-white/10 bg-[#070F1E] p-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#00E5FF]">
                  1. Export TALAGO Calendar URL
                </p>
                <p className="text-[11px] text-slate-400">
                  Paste this link into Airbnb / Booking.com &ldquo;Import Calendar&rdquo;:
                </p>
                <div className="flex items-center gap-2">
                  <input
                    readOnly
                    value={
                      typeof window !== 'undefined'
                        ? `${window.location.origin}/api/public/tours/${selectedTourId}/ical`
                        : `/api/public/tours/${selectedTourId}/ical`
                    }
                    className="flex-1 rounded-xl border border-white/10 bg-[#0B1528] px-3 py-2 font-mono text-[11px] text-slate-300"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const url = `${window.location.origin}/api/public/tours/${selectedTourId}/ical`;
                      navigator.clipboard?.writeText(url);
                      setCopiedIcal(true);
                      setTimeout(() => setCopiedIcal(false), 2000);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20"
                  >
                    {copiedIcal ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedIcal ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#070F1E] p-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  2. Import External iCal Feed
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={icalUrlInput}
                    onChange={(e) => setIcalUrlInput(e.target.value)}
                    placeholder="https://www.airbnb.com/calendar/ical/..."
                    className="flex-1 rounded-xl border border-white/10 bg-[#0B1528] px-3 py-2 text-xs text-white outline-none focus:border-[#00E5FF]"
                  />
                  <button
                    type="button"
                    disabled={syncingIcal}
                    onClick={async () => {
                      setSyncingIcal(true);
                      setIcalMessage(null);
                      try {
                        const res = await fetch('/api/supplier/calendar/sync-ical', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            tourId: selectedTourId,
                            externalIcalUrl: icalUrlInput,
                          }),
                        });
                        const data = await res.json();
                        if (!res.ok) {
                          setIcalMessage(data.error || 'Sync failed.');
                        } else {
                          setIcalMessage(`Synced ${data.syncedCount} blocked dates from external calendar.`);
                          loadCalendar(selectedTourId, month);
                        }
                      } catch {
                        setIcalMessage('Network error during iCal sync.');
                      } finally {
                        setSyncingIcal(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#00E5FF] px-4 py-2 text-xs font-black text-[#070F1E] disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${syncingIcal ? 'animate-spin' : ''}`} />
                    <span>{syncingIcal ? 'Syncing...' : 'Sync Now'}</span>
                  </button>
                </div>
                {icalMessage && <p className="text-[11px] font-semibold text-emerald-300">{icalMessage}</p>}
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
