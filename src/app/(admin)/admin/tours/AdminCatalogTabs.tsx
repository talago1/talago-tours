'use client';

import { useState } from 'react';
import { Compass, Building2 } from 'lucide-react';
import AdminToursClient from './AdminToursClient';
import AdminStaysTab, { type AdminStaySummary } from '@/components/admin/AdminStaysTab';

interface AdminCatalogTabsProps {
  initialTours: Parameters<typeof AdminToursClient>[0]['initialTours'];
  destinations: Parameters<typeof AdminToursClient>[0]['destinations'];
  zones: Parameters<typeof AdminToursClient>[0]['zones'];
  initialStays: AdminStaySummary[];
}

export default function AdminCatalogTabs({
  initialTours,
  destinations,
  zones,
  initialStays,
}: AdminCatalogTabsProps) {
  const [activeTab, setActiveTab] = useState<'experiences' | 'stays'>('experiences');

  return (
    <div className="min-h-screen bg-[#070F1E]">
      <div className="border-b border-white/10 bg-[#0B1528] px-6 pt-4">
        <div className="mx-auto max-w-7xl flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('experiences')}
            className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-bold border-b-2 transition-colors ${
              activeTab === 'experiences'
                ? 'border-[#00E5FF] text-[#00E5FF]'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Compass className="h-4 w-4" />
            Experiences ({initialTours.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('stays')}
            className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-bold border-b-2 transition-colors ${
              activeTab === 'stays'
                ? 'border-[#FFD700] text-[#FFD700]'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Building2 className="h-4 w-4" />
            Stays & Properties ({initialStays.length})
          </button>
        </div>
      </div>

      {activeTab === 'experiences' ? (
        <AdminToursClient
          initialTours={initialTours}
          destinations={destinations}
          zones={zones}
        />
      ) : (
        <div className="mx-auto max-w-7xl px-6 py-8">
          <AdminStaysTab initialStays={initialStays} />
        </div>
      )}
    </div>
  );
}
