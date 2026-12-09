'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, Loader2 } from 'lucide-react';
import UnifiedTourEditor from '@/components/admin/UnifiedTourEditor';
import type { TourEditorData } from '@/types/tourEditor';

export default function EditSupplierListingPage() {
  const params = useParams();
  const id = params.id as string;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [initialData, setInitialData] = useState<Partial<TourEditorData> | null>(null);
  const [destinations, setDestinations] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    fetch(`/api/supplier/listings/${id}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data?.listing) {
          setError('Listing not found or access denied.');
          return;
        }
        const l = data.listing;
        setDestinations(data.destinations || []);
        setInitialData({
          id: l.id,
          slug: l.slug,
          vertical: l.vertical || 'EXPERIENCE',
          experienceType: l.experienceType || undefined,
          stayType: l.stayType || undefined,
          verticalSpecs: (l.verticalSpecs as Record<string, unknown>) || {},
          type: l.type || 'SHARED',
          status: l.status || 'DRAFT',
          category: l.category || '',
          destinationId: l.destinationId || '',
          basePriceUSD: (l.basePriceMinor || l.adultPriceMinor || 0) / 100,
          adultPrice: (l.adultPriceMinor || l.basePriceMinor || 0) / 100,
          durationHours: l.durationHours || 4,
          maxCapacity: l.maxCapacity || 10,
          coverImage: l.coverImage || '',
          galleryImages: l.galleryImages || [],
          highlights: l.highlights || [],
          inclusions: l.inclusions || [],
          exclusions: l.exclusions || [],
          hotelPickupIncluded: l.hotelPickupIncluded ?? true,
          allowFullOnline: l.allowFullOnline ?? true,
          allowDeposit: l.allowDeposit ?? false,
          depositPercentage: l.depositPercentage ?? 20,
          allowPayAtLocation: l.allowPayAtLocation ?? true,
          confirmationMode: l.confirmationMode || 'INSTANT',
          instantConfirmation: (l.confirmationMode || 'INSTANT') === 'INSTANT',
          itinerary: (l.itinerary as any[]) || [],
          addons: (l.tourOptions as any[]) || [],
          bookingQuestions: (l.bookingQuestions as any[]) || [],
          translations: l.translations || {},
        });
      })
      .catch(() => setError('Failed to load listing.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-slate-400">
        <Loader2 className="h-6 w-6 animate-spin text-[#00E5FF]" />
      </div>
    );
  }

  if (error || !initialData) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center space-y-4">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-400" />
        <p className="text-sm text-rose-300">{error || 'Listing not found.'}</p>
        <Link href="/supplier" className="inline-flex rounded-xl bg-white/10 px-4 py-2 text-xs font-bold text-white">
          Back to Partner Hub
        </Link>
      </div>
    );
  }

  return <UnifiedTourEditor portalMode="supplier" zones={[]} destinations={destinations} initialData={initialData} />;
}
