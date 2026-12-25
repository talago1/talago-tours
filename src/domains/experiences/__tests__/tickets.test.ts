import { describe, expect, it } from 'vitest';
import {
  calculateTicketSelectionTotals,
  getStartingTicketPrice,
  type TicketTypeInput,
} from '../tickets';

const STANDARD: TicketTypeInput = {
  id: 't-std',
  name: { en: 'Standard', ar: 'تذكرة عادية' },
  pricingMode: 'PER_PERSON',
  peoplePerTicket: 1,
  priceMinor: BigInt(6500),
  originalPriceMinor: BigInt(8500),
  currency: 'USD',
  minAge: null,
  maxAge: null,
  minQty: 1,
  maxQty: 10,
  seatsConsumed: 1,
  isDefault: true,
  isActive: true,
  sortOrder: 0,
};

const FAMILY_PACK: TicketTypeInput = {
  id: 't-fam',
  name: { en: 'Family Pack (4 Guests)' },
  pricingMode: 'PER_GROUP',
  peoplePerTicket: 4,
  priceMinor: BigInt(20000),
  originalPriceMinor: null,
  currency: 'USD',
  minAge: null,
  maxAge: null,
  minQty: 1,
  maxQty: 2,
  seatsConsumed: 4,
  isDefault: false,
  isActive: true,
  sortOrder: 1,
};

describe('Dynamic Experience Ticket Tiers', () => {
  it('computes totals accurately with mixed PER_PERSON and PER_GROUP tickets', () => {
    const result = calculateTicketSelectionTotals(
      [STANDARD, FAMILY_PACK],
      [
        { ticketTypeId: 't-std', quantity: 2 },
        { ticketTypeId: 't-fam', quantity: 1 },
      ]
    );
    expect(result.totalMinor).toBe(BigInt(33000)); // 2*65 + 200
    expect(result.totalPeople).toBe(6); // 2 + 4
    expect(result.totalSeats).toBe(6); // 2 + 4
    expect(result.lines).toHaveLength(2);
  });

  it('finds lowest starting price and discount percentage', () => {
    const start = getStartingTicketPrice([STANDARD, FAMILY_PACK]);
    expect(start).not.toBeNull();
    expect(start?.priceMinor).toBe(BigInt(6500));
    expect(start?.discountPercent).toBe(24);
  });

  it('rejects quantity exceeding tier maxQty', () => {
    expect(() =>
      calculateTicketSelectionTotals([FAMILY_PACK], [{ ticketTypeId: 't-fam', quantity: 3 }])
    ).toThrow(/Maximum quantity/i);
  });
});
