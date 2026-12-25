export type TicketPricingMode = 'PER_PERSON' | 'PER_GROUP';

export interface TicketTypeInput {
  id: string;
  name: Record<string, string> | string;
  description?: Record<string, string> | string | null;
  pricingMode: TicketPricingMode;
  peoplePerTicket: number;
  priceMinor: bigint;
  originalPriceMinor?: bigint | null;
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

export interface TicketSelectionLine {
  ticketTypeId: string;
  quantity: number;
}

export interface ComputedTicketLine {
  ticketTypeId: string;
  ticketNameSnapshot: string;
  pricingModeSnapshot: TicketPricingMode;
  quantity: number;
  peopleCount: number;
  seatsCount: number;
  unitPriceMinor: bigint;
  lineTotalMinor: bigint;
  currency: string;
}

export interface TicketSelectionTotals {
  lines: ComputedTicketLine[];
  totalMinor: bigint;
  totalPeople: number;
  totalSeats: number;
  currency: string;
}

export function getLocalizedTicketText(
  value: Record<string, string> | string | null | undefined,
  locale = 'en'
): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value[locale] || value.en || Object.values(value).find((v) => typeof v === 'string' && v.trim()) || '';
}

export function calculateTicketSelectionTotals(
  ticketTypes: TicketTypeInput[],
  selections: TicketSelectionLine[],
  locale = 'en'
): TicketSelectionTotals {
  const byId = new Map(ticketTypes.filter((t) => t.isActive).map((t) => [t.id, t]));
  const lines: ComputedTicketLine[] = [];
  let totalMinor = BigInt(0);
  let totalPeople = 0;
  let totalSeats = 0;
  let currency = 'USD';

  for (const sel of selections) {
    if (!sel || sel.quantity <= 0) continue;
    const tier = byId.get(sel.ticketTypeId);
    if (!tier) {
      throw new Error(`Invalid or inactive ticket type: ${sel.ticketTypeId}`);
    }
    const qty = Math.floor(sel.quantity);
    if (tier.maxQty != null && qty > tier.maxQty) {
      throw new Error(`Maximum quantity for "${getLocalizedTicketText(tier.name, locale)}" is ${tier.maxQty}`);
    }
    const lineTotalMinor = tier.priceMinor * BigInt(qty);
    const peopleCount = Math.max(1, tier.peoplePerTicket) * qty;
    const seatsCount = Math.max(1, tier.seatsConsumed) * qty;

    currency = tier.currency || currency;
    totalMinor += lineTotalMinor;
    totalPeople += peopleCount;
    totalSeats += seatsCount;

    lines.push({
      ticketTypeId: tier.id,
      ticketNameSnapshot: getLocalizedTicketText(tier.name, 'en') || 'Ticket',
      pricingModeSnapshot: tier.pricingMode,
      quantity: qty,
      peopleCount,
      seatsCount,
      unitPriceMinor: tier.priceMinor,
      lineTotalMinor,
      currency: tier.currency || 'USD',
    });
  }

  if (lines.length === 0) {
    throw new Error('Please select at least one ticket.');
  }

  return { lines, totalMinor, totalPeople, totalSeats, currency };
}

export function getStartingTicketPrice(ticketTypes: TicketTypeInput[]): {
  priceMinor: bigint;
  originalPriceMinor: bigint | null;
  currency: string;
  discountPercent: number;
} | null {
  const active = ticketTypes.filter((t) => t.isActive && t.priceMinor >= BigInt(0));
  if (active.length === 0) return null;
  const sorted = [...active].sort((a, b) => (a.priceMinor < b.priceMinor ? -1 : a.priceMinor > b.priceMinor ? 1 : 0));
  const best = sorted[0];
  const orig = best.originalPriceMinor && best.originalPriceMinor > best.priceMinor ? best.originalPriceMinor : null;
  const discountPercent = orig
    ? Math.round((Number(orig - best.priceMinor) / Number(orig)) * 100)
    : 0;
  return {
    priceMinor: best.priceMinor,
    originalPriceMinor: orig,
    currency: best.currency || 'USD',
    discountPercent,
  };
}
