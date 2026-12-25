'use client';

import { useState, useEffect } from 'react';
import { Plus, Trash2, Save, Loader2, Ticket, CheckCircle2 } from 'lucide-react';

export interface EditableTicketTier {
  id?: string;
  name: string;
  description: string;
  pricingMode: 'PER_PERSON' | 'PER_GROUP';
  peoplePerTicket: number;
  price: string;
  originalPrice: string;
  currency: string;
  hasAgeLimit: boolean;
  minAge: string;
  maxAge: string;
  minQty: number;
  maxQty: string;
  seatsConsumed: number;
  isDefault: boolean;
  isActive: boolean;
}

interface DynamicTicketsManagerProps {
  tourId: string;
}

export default function DynamicTicketsManager({ tourId }: DynamicTicketsManagerProps) {
  const [tiers, setTiers] = useState<EditableTicketTier[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/admin/experiences/${tourId}/tickets`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.tickets) {
          setTiers(
            d.tickets.map((t: any) => ({
              id: t.id,
              name: typeof t.name === 'object' ? t.name.en || '' : String(t.name || ''),
              description: typeof t.description === 'object' && t.description ? t.description.en || '' : '',
              pricingMode: t.pricingMode === 'PER_GROUP' ? 'PER_GROUP' : 'PER_PERSON',
              peoplePerTicket: Number(t.peoplePerTicket || 1),
              price: (Number(t.priceMinor || 0) / 100).toFixed(2),
              originalPrice: t.originalPriceMinor ? (Number(t.originalPriceMinor) / 100).toFixed(2) : '',
              currency: t.currency || 'USD',
              hasAgeLimit: t.minAge !== null || t.maxAge !== null,
              minAge: t.minAge !== null ? String(t.minAge) : '',
              maxAge: t.maxAge !== null ? String(t.maxAge) : '',
              minQty: Number(t.minQty || 1),
              maxQty: t.maxQty !== null ? String(t.maxQty) : '',
              seatsConsumed: Number(t.seatsConsumed || 1),
              isDefault: Boolean(t.isDefault),
              isActive: t.isActive !== false,
            }))
          );
        }
      })
      .finally(() => setLoading(false));
  }, [tourId]);

  const addTier = () => {
    setTiers((prev) => [
      ...prev,
      {
        name: prev.length === 0 ? 'Standard' : 'Private Option',
        description: '',
        pricingMode: 'PER_PERSON',
        peoplePerTicket: 1,
        price: '0',
        originalPrice: '',
        currency: 'USD',
        hasAgeLimit: false,
        minAge: '',
        maxAge: '',
        minQty: 1,
        maxQty: '20',
        seatsConsumed: 1,
        isDefault: prev.length === 0,
        isActive: true,
      },
    ]);
  };

  const updateTier = (idx: number, patch: Partial<EditableTicketTier>) => {
    setTiers((prev) => prev.map((t, i) => (i === idx ? { ...t, ...patch } : t)));
  };

  const saveAll = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const payload = tiers.map((t) => ({
        name: { en: t.name.trim() || 'Standard' },
        description: t.description.trim() ? { en: t.description.trim() } : undefined,
        pricingMode: t.pricingMode,
        peoplePerTicket: t.peoplePerTicket,
        price: Number(t.price || 0),
        originalPrice: t.originalPrice ? Number(t.originalPrice) : undefined,
        currency: t.currency,
        minAge: t.hasAgeLimit && t.minAge !== '' ? Number(t.minAge) : null,
        maxAge: t.hasAgeLimit && t.maxAge !== '' ? Number(t.maxAge) : null,
        minQty: t.minQty,
        maxQty: t.maxQty !== '' ? Number(t.maxQty) : null,
        seatsConsumed: t.seatsConsumed,
        isDefault: t.isDefault,
        isActive: t.isActive,
      }));
      const res = await fetch(`/api/admin/experiences/${tourId}/tickets`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tickets: payload }),
      });
      if (res.ok) {
        setNotice('Dynamic ticket tiers saved!');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="talago-surface rounded-3xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ocean-soft text-ocean">
            <Ticket className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-ink">Dynamic Ticket Tiers</h3>
            <p className="text-xs text-ink-muted">
              Create any custom ticket (Standard, VIP, Family Pack, Private Group) with optional age limits.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {notice && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-500">
              <CheckCircle2 className="h-3.5 w-3.5" /> {notice}
            </span>
          )}
          <button
            type="button"
            onClick={addTier}
            className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-line bg-elevated px-4 text-xs font-bold text-ink hover:border-ocean"
          >
            <Plus className="h-4 w-4" /> Add Ticket Tier
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={saveAll}
            className="talago-btn-gold px-5"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Tiers
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-ocean" />
        </div>
      ) : tiers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line p-8 text-center text-xs text-ink-muted">
          No ticket tiers yet. Click <strong>Add Ticket Tier</strong> to create your first custom ticket.
        </div>
      ) : (
        <div className="space-y-4">
          {tiers.map((tier, idx) => (
            <div key={idx} className="rounded-2xl border border-line bg-canvas p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <input
                  type="text"
                  placeholder="Ticket Name (e.g. Standard)"
                  value={tier.name}
                  onChange={(e) => updateTier(idx, { name: e.target.value })}
                  className="talago-input lg:col-span-2"
                />
                <select
                  value={tier.pricingMode}
                  onChange={(e) => updateTier(idx, { pricingMode: e.target.value as 'PER_PERSON' | 'PER_GROUP' })}
                  className="talago-input"
                >
                  <option value="PER_PERSON">Per Person</option>
                  <option value="PER_GROUP">Per Group / Booking</option>
                </select>
                <input
                  type="number"
                  step="0.01"
                  placeholder="Price ($)"
                  value={tier.price}
                  onChange={(e) => updateTier(idx, { price: e.target.value })}
                  className="talago-input"
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Before Discount ($)"
                  value={tier.originalPrice}
                  onChange={(e) => updateTier(idx, { originalPrice: e.target.value })}
                  className="talago-input"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 items-center">
                <label className="text-[11px] text-ink-muted">
                  People / Ticket
                  <input
                    type="number"
                    min={1}
                    value={tier.peoplePerTicket}
                    onChange={(e) => updateTier(idx, { peoplePerTicket: Number(e.target.value) || 1 })}
                    className="talago-input w-full mt-1"
                  />
                </label>
                <label className="text-[11px] text-ink-muted">
                  Seats Consumed
                  <input
                    type="number"
                    min={1}
                    value={tier.seatsConsumed}
                    onChange={(e) => updateTier(idx, { seatsConsumed: Number(e.target.value) || 1 })}
                    className="talago-input w-full mt-1"
                  />
                </label>
                <label className="flex items-center gap-2 text-xs font-bold text-ink mt-4">
                  <input
                    type="checkbox"
                    checked={tier.hasAgeLimit}
                    onChange={(e) => updateTier(idx, { hasAgeLimit: e.target.checked })}
                    className="h-4 w-4 accent-[var(--brand-ocean)]"
                  />
                  Age Limit
                </label>
                {tier.hasAgeLimit && (
                  <>
                    <input
                      type="number"
                      min={0}
                      placeholder="Min Age"
                      value={tier.minAge}
                      onChange={(e) => updateTier(idx, { minAge: e.target.value })}
                      className="talago-input mt-4"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="Max Age"
                      value={tier.maxAge}
                      onChange={(e) => updateTier(idx, { maxAge: e.target.value })}
                      className="talago-input mt-4"
                    />
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setTiers((prev) => prev.filter((_, i) => i !== idx))}
                  className="ml-auto mt-4 inline-flex h-11 items-center gap-1 rounded-xl border border-rose-500/30 px-3 text-xs font-bold text-rose-500 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-4 w-4" /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
