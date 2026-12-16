import { prisma } from '@/lib/prisma';
import ProductStudioShell from '@/components/admin/ProductStudioShell';

export const dynamic = 'force-dynamic';

export default async function NewProductPage() {
  const [zones, destinations] = await Promise.all([
    prisma.zone.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    }),
    prisma.destination.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    }),
  ]);

  return (
    <main className="min-h-screen bg-[#070F1E]">
      <ProductStudioShell zones={zones} destinations={destinations} />
    </main>
  );
}
