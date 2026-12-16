import { permanentRedirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default function DestinationSlugRedirect({ params }: { params: { slug: string } }) {
  permanentRedirect(`/experiences?destination=${encodeURIComponent(params.slug)}`);
}
