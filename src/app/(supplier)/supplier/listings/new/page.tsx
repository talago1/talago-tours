'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import UnifiedTourEditor from '@/components/admin/UnifiedTourEditor';

interface DestinationOption {
  id: string;
  name: string;
}

export default function NewSupplierListingPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [hasProfile, setHasProfile] = useState(false);
  const [destinations, setDestinations] = useState<DestinationOption[]>([]);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    fetch('/api/supplier/listings', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setHasProfile(Boolean(d.hasSupplierProfile));
          setDestinations(d.destinations || []);
        }
      })
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated]);

  if (authLoading || loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-slate-400">
        <Loader2 className="h-6 w-6 animate-spin text-[#00E5FF]" />
      </div>
    );
  }

  if (!isAuthenticated || !hasProfile) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center space-y-4">
        <ShieldAlert className="mx-auto h-10 w-10 text-amber-400" />
        <h1 className="text-xl font-bold text-white">Supplier Profile Required</h1>
        <p className="text-sm text-slate-400">
          Complete your supplier onboarding in the Partner Hub before creating a listing.
        </p>
        <Link
          href="/supplier"
          className="inline-flex rounded-xl bg-[#00E5FF] px-5 py-2.5 text-xs font-black text-[#070F1E]"
        >
          Go to Partner Hub
        </Link>
      </div>
    );
  }

  return <UnifiedTourEditor portalMode="supplier" zones={[]} destinations={destinations} />;
}
