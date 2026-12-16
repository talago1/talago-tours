import { prisma } from '@/lib/prisma';
import StayStudioEditor from '@/components/admin/StayStudioEditor';

export const dynamic = 'force-dynamic';

export default async function NewStayPage() {
  const destinations = await prisma.destination.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, name: true, countryCode: true },
  });

  return <StayStudioEditor destinations={destinations} />;
}
