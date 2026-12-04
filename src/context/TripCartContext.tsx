'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  PendingOnlineCartItem,
  TripCartContextValue,
  TripCartItem,
} from '@/types/tripCart';

const STORAGE_KEY = 'talago_trip_cart_v1';
const PENDING_KEY = 'talago_trip_cart_pending_v1';

const TripCartContext = createContext<TripCartContextValue | null>(null);

export function buildCartItemId(
  tourId: string,
  departureDate: string,
  selectedTime = '',
  checkOutDate = '',
): string {
  return `${tourId}__${departureDate}__${selectedTime}__${checkOutDate}`;
}

export function TripCartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<TripCartItem[]>([]);
  const [pendingOnlinePayment, setPendingState] = useState<PendingOnlineCartItem | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed);
      }
      const rawPending = localStorage.getItem(PENDING_KEY);
      if (rawPending) {
        const parsedPending = JSON.parse(rawPending);
        if (parsedPending?.cartItemId) setPendingState(parsedPending);
      }
    } catch {
      /* ignore */
    } finally {
      setIsLoaded(true);
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        try {
          const next = e.newValue ? JSON.parse(e.newValue) : [];
          if (Array.isArray(next)) setItems(next);
        } catch {
          /* ignore */
        }
      }
      if (e.key === PENDING_KEY) {
        try {
          setPendingState(e.newValue ? JSON.parse(e.newValue) : null);
        } catch {
          /* ignore */
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const persistItems = useCallback((next: TripCartItem[]) => {
    setItems(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }, []);

  const setPendingOnlinePayment = useCallback((pending: PendingOnlineCartItem | null) => {
    setPendingState(pending);
    try {
      if (pending) localStorage.setItem(PENDING_KEY, JSON.stringify(pending));
      else localStorage.removeItem(PENDING_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const addToCart = useCallback(
    (input: Omit<TripCartItem, 'cartItemId' | 'addedAt' | 'checkoutStatus'>): TripCartItem => {
      const cartItemId = buildCartItemId(
        input.tourId,
        input.departureDate,
        input.selectedTime || '',
        input.checkOutDate || '',
      );
      const nextItem: TripCartItem = {
        ...input,
        cartItemId,
        checkoutStatus: 'IDLE',
        addedAt: Date.now(),
      };
      setItems((prev) => {
        const filtered = prev.filter((i) => i.cartItemId !== cartItemId);
        const updated = [nextItem, ...filtered];
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        } catch {
          /* ignore */
        }
        return updated;
      });
      return nextItem;
    },
    [],
  );

  const removeFromCart = useCallback(
    (cartItemId: string) => {
      setItems((prev) => {
        const updated = prev.filter((i) => i.cartItemId !== cartItemId);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        } catch {
          /* ignore */
        }
        return updated;
      });
    },
    [],
  );

  const updateItemState = useCallback(
    (
      cartItemId: string,
      patch: Partial<
        Pick<
          TripCartItem,
          'checkoutStatus' | 'bookingReference' | 'accessToken' | 'confirmationUrl' | 'errorMessage'
        >
      >,
    ) => {
      setItems((prev) => {
        const updated = prev.map((i) => (i.cartItemId === cartItemId ? { ...i, ...patch } : i));
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        } catch {
          /* ignore */
        }
        return updated;
      });
    },
    [],
  );

  const clearCart = useCallback(() => {
    persistItems([]);
    setPendingOnlinePayment(null);
  }, [persistItems, setPendingOnlinePayment]);

  const openCart = useCallback(() => setDrawerOpen(true), []);
  const closeCart = useCallback(() => setDrawerOpen(false), []);

  return (
    <TripCartContext.Provider
      value={{
        items,
        count: items.length,
        isLoaded,
        drawerOpen,
        pendingOnlinePayment,
        openCart,
        closeCart,
        addToCart,
        removeFromCart,
        updateItemState,
        setPendingOnlinePayment,
        clearCart,
      }}
    >
      {children}
    </TripCartContext.Provider>
  );
}

export function useTripCart(): TripCartContextValue {
  const ctx = useContext(TripCartContext);
  if (!ctx) {
    throw new Error('useTripCart must be used within a TripCartProvider');
  }
  return ctx;
}
