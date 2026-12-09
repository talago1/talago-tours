import VerticalCatalogPage, { generateCatalogMetadata } from '@/components/catalog/VerticalCatalogPage';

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
  return <VerticalCatalogPage fixedVertical="EXPERIENCE" searchParams={searchParams} />;
}
