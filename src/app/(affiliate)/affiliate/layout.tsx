import { getPlatformFlags } from '@/lib/platformConfig';
import AffiliateShell from '@/components/affiliate/AffiliateShell';

export const dynamic = 'force-dynamic';

export default async function AffiliateLayout({ children }: { children: React.ReactNode }) {
  const flags = await getPlatformFlags();
  if (!flags.portals.affiliate) {
    return (
      <main className="min-h-screen bg-[#070F1E] text-[#F8FAFC] flex flex-col items-center justify-center px-4 text-center">
        <h1 className="text-2xl font-bold mb-2">Affiliate Portal Unavailable</h1>
        <p className="text-slate-400 max-w-md">
          The affiliate partner portal is currently closed by the marketplace administrator.
        </p>
      </main>
    );
  }
  return <AffiliateShell>{children}</AffiliateShell>;
}
