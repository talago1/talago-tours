'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Building2 } from 'lucide-react';
import PublicStayCard, { type PublicStayCardData } from './PublicStayCard';

const PAGE_SIZE = 12;

export default function StaysGrid({ stays }: { stays: PublicStayCardData[] }) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [stays]);

  if (stays.length === 0) {
    return (
      <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-12 text-center">
        <Building2 className="mx-auto h-10 w-10 text-slate-500 mb-3" />
        <p className="text-base font-bold text-white">No stays match your current filters</p>
        <p className="mt-1 text-xs text-slate-400">Try clearing one or more filters to browse all stays.</p>
        <Link
          href="/stays"
          className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-5 py-2 text-xs font-bold text-[#00E5FF] hover:bg-[#00E5FF] hover:text-[#070F1E] transition-colors"
        >
          Reset Filters
        </Link>
      </div>
    );
  }

  const visible = stays.slice(0, visibleCount);
  const remaining = stays.length - visibleCount;

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:gap-6 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        {visible.map((stay) => (
          <PublicStayCard key={stay.id} stay={stay} />
        ))}
      </div>

      {remaining > 0 && (
        <div className="mt-12 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
            className="inline-flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/5 px-8 py-4 text-xs font-black uppercase tracking-[0.18em] text-white backdrop-blur-md transition-all duration-300 hover:scale-[1.03] hover:border-[#00E5FF]/40 hover:bg-[#00E5FF]/10 hover:text-[#00E5FF]"
          >
            <span>Show More</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <p className="text-xs text-slate-500">
            Showing {visible.length} of {stays.length}
          </p>
        </div>
      )}
    </>
  );
}
