import ManagedContentPage from '@/components/public/ManagedContentPage';

export const dynamic = 'force-dynamic';

export default function AffiliateTermsPage({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  return <ManagedContentPage slug="affiliate-terms" searchParams={searchParams} />;
}
