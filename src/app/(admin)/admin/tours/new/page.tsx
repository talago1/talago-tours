import { prisma } from '@/lib/prisma';
import ProductCreator from '@/components/admin/ProductCreator';

export const dynamic = 'force-dynamic';

export default async function NewProductPage() {
  const destinations = await prisma.destination.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, name: true },
  });

  return (
    <main className="min-h-screen bg-[#070F1E]">
      <ProductCreator destinations={destinations} />
    </main>
  );
}
