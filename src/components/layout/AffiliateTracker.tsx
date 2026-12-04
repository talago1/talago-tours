'use client';

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';

/**
 * Captures ?ref=AFFILIATE_CODE from any landing URL and stores it in a 30-day
 * cookie + localStorage so checkout can attribute the booking cleanly.
 */
export default function AffiliateTracker() {
  const searchParams = useSearchParams();

  useEffect(() => {
    const ref = searchParams.get('ref');
    if (!ref) return;
    const cleaned = ref.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
    if (cleaned.length < 3) return;

    try {
      document.cookie = `talago_ref=${encodeURIComponent(cleaned)}; path=/; max-age=${30 * 24 * 60 * 60}; SameSite=Lax`;
      window.localStorage.setItem('talago_ref', cleaned);
    } catch {
      // ignore storage errors
    }
  }, [searchParams]);

  return null;
}
