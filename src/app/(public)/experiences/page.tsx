import VerticalCatalogPage, { generateCatalogMetadata } from '@/components/catalog/VerticalCatalogPage';
import { getPlatformFlags } from '@/lib/platformConfig';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  return generateCatalogMetadata({ searchParams });
}

export default async function ExperiencesPage({
  searchParams,
}: {
  searchParams: Record<string, string | undefined>;
}) {
  const flags = await getPlatformFlags();
  if (!flags.portals.traveler || !flags.verticals.EXPERIENCE) {
    return (
      <main className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
        <h1 className="text-2xl font-bold text-[#0F172A] mb-2">Experiences unavailable</h1>
        <p className="text-slate-600 max-w-md">
          This vertical is currently paused by the marketplace administrator.
        </p>
      </main>
    );
  }
  return <VerticalCatalogPage fixedVertical="EXPERIENCE" searchParams={searchParams} />;
}
