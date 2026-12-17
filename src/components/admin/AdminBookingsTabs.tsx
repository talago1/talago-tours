'use client';

import { useState } from 'react';
import { Compass, Building2 } from 'lucide-react';
import AdminStayBookingsPanel from './AdminStayBookingsPanel';

export default function AdminBookingsTabs({ children }: { children: React.ReactNode }) {
  const [tab, setTab] = useState<'experiences' | 'stays'>('experiences');

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 border-b border-white/10 pb-3">
        <button
          type="button"
          onClick={() => setTab('experiences')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black transition-colors ${
            tab === 'experiences'
              ? 'bg-[#00E5FF] text-[#070F1E]'
              : 'border border-white/10 bg-white/5 text-slate-300 hover:text-white'
          }`}
        >
          <Compass className="h-4 w-4" />
          Experience Bookings
        </button>
        <button
          type="button"
          onClick={() => setTab('stays')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black transition-colors ${
            tab === 'stays'
              ? 'bg-[#FFD700] text-[#070F1E]'
              : 'border border-white/10 bg-white/5 text-slate-300 hover:text-white'
          }`}
        >
          <Building2 className="h-4 w-4" />
          Stay Bookings &amp; Enquiries
        </button>
      </div>

      {tab === 'experiences' ? children : <AdminStayBookingsPanel />}
    </div>
  );
}
