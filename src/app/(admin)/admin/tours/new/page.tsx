import { prisma } from '@/lib/prisma';
import ProductStudioShell from '@/components/admin/ProductStudioShell';
import { isStaysModuleEnabled } from '@/domains/stays/stayService';

export const dynamic = 'force-dynamic';

export default async function NewTourPage() {
  const [zones, destinations, staysEnabled] = await Promise.all([
    prisma.zone.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    }),
    prisma.destination.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, countryCode: true },
    }),
    isStaysModuleEnabled(),
  ]);

  return (
    <main className="min-h-screen bg-[#070F1E]">
      <ProductStudioShell zones={zones} destinations={destinations} staysEnabled={staysEnabled} />
    </main>
  );
}
