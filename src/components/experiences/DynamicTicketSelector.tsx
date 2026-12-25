'use client';

import React from 'react';
import { Minus, Plus, Users, Ticket } from 'lucide-react';
import { getLocalizedTicketText, type TicketPricingMode } from '@/domains/experiences/tickets';

export interface SerializedTicketType {
  id: string;
  tourId?: string;
  name: Record<string, string> | string;
  description?: Record<string, string> | string | null;
  pricingMode: TicketPricingMode;
  peoplePerTicket: number;
  priceMinor: string;
  originalPriceMinor?: string | null;
  currency: string;
  minAge?: number | null;
  maxAge?: number | null;
  minQty: number;
  maxQty?: number | null;
  seatsConsumed: number;
  isDefault: boolean;
  isActive: boolean;
  sortOrder: number;
}

interface DynamicTicketSelectorProps {
  tickets: SerializedTicketType[];
  quantities: Record<string, number>;
  onChange: (ticketTypeId: string, nextQty: number) => void;
  locale?: string;
  formatPrice: (amountUSD: number) => string;
  className?: string;
}

function formatAgeBadge(minAge?: number | null, maxAge?: number | null, locale = 'en'): string | null {
  const isAr = locale === 'ar';
  if (minAge != null && maxAge != null) {
    return isAr ? `العمر ${minAge}–${maxAge}` : `Ages ${minAge}–${maxAge}`;
  }
  if (minAge != null) {
    return isAr ? `${minAge}+ سنة` : `Ages ${minAge}+`;
  }
  if (maxAge != null) {
    return isAr ? `حتى ${maxAge} سنة` : `Up to ${maxAge}`;
  }
  return null;
}

export default function DynamicTicketSelector({
  tickets,
  quantities,
  onChange,
  locale = 'en',
  formatPrice,
  className = '',
}: DynamicTicketSelectorProps) {
  const isAr = locale === 'ar';
  const activeTickets = tickets.filter((t) => t.isActive !== false);

  if (activeTickets.length === 0) return null;

  return (
    <div className={`space-y-2.5 ${className}`} data-testid="dynamic-ticket-selector">
      {activeTickets.map((tier) => {
        const name = getLocalizedTicketText(tier.name, locale) || (isAr ? 'تذكرة' : 'Ticket');
        const description = getLocalizedTicketText(tier.description, locale);
        const ageBadge = formatAgeBadge(tier.minAge, tier.maxAge, locale);
        const price = Number(tier.priceMinor) / 100;
        const origPrice = tier.originalPriceMinor ? Number(tier.originalPriceMinor) / 100 : null;
        const hasDiscount = origPrice !== null && origPrice > price;
        const discountPct = hasDiscount && origPrice ? Math.round(((origPrice - price) / origPrice) * 100) : 0;
        const qty = quantities[tier.id] ?? 0;
        const canDecrement = qty > 0;
        const canIncrement = tier.maxQty == null || qty < tier.maxQty;
        const isGroup = tier.pricingMode === 'PER_GROUP' || tier.peoplePerTicket > 1;

        return (
          <div
            key={tier.id}
            className="talago-surface flex items-center justify-between gap-3 rounded-2xl border border-line bg-canvas/80 p-3.5 transition-colors hover:border-ocean/50"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-bold text-ink">{name}</span>
                {ageBadge && (
                  <span className="inline-flex items-center rounded-full border border-line bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                    {ageBadge}
                  </span>
                )}
                {isGroup && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-ocean/15 px-2 py-0.5 text-[11px] font-semibold text-ocean">
                    <Users className="h-3 w-3" />
                    {isAr
                      ? `حتى ${tier.peoplePerTicket} أفراد`
                      : `Up to ${tier.peoplePerTicket} guests`}
                  </span>
                )}
                {hasDiscount && discountPct > 0 && (
                  <span className="inline-flex items-center rounded-full bg-brand-gold px-2 py-0.5 text-[10px] font-black text-slate-950">
                    -{discountPct}% OFF
                  </span>
                )}
              </div>

              {description && (
                <p className="text-xs leading-relaxed text-ink-muted line-clamp-2">{description}</p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <span className="text-sm font-black text-ocean">{formatPrice(price)}</span>
                {hasDiscount && origPrice && (
                  <span className="text-xs font-medium text-ink-muted line-through">
                    {formatPrice(origPrice)}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted">
                  <Ticket className="h-3 w-3" />
                  {tier.pricingMode === 'PER_GROUP'
                    ? isAr
                      ? 'لكل مجموعة'
                      : 'per group'
                    : isAr
                      ? 'لكل فرد'
                      : 'per person'}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                aria-label={`${isAr ? 'تقليل' : 'Decrease'} ${name}`}
                disabled={!canDecrement}
                onClick={() => onChange(tier.id, Math.max(0, qty - 1))}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink transition-colors hover:border-ocean hover:text-ocean disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span
                className="w-7 text-center text-sm font-black tabular-nums text-ink"
                aria-live="polite"
              >
                {qty}
              </span>
              <button
                type="button"
                aria-label={`${isAr ? 'زيادة' : 'Increase'} ${name}`}
                disabled={!canIncrement}
                onClick={() => onChange(tier.id, tier.maxQty != null ? Math.min(tier.maxQty, qty + 1) : qty + 1)}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink transition-colors hover:border-ocean hover:text-ocean disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
