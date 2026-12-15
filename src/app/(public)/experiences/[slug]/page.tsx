import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getPublishedExperienceBySlug } from '@/domains/experiences/experienceService';
import ExperienceBookingWidget from '@/domains/experiences/components/ExperienceBookingWidget';
import { ExperienceExtraOption } from '@/domains/experiences/pricing';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const exp = await getPublishedExperienceBySlug(params.slug);
  if (!exp) {
    return { title: 'Experience Not Found | TALAGO' };
  }
  return {
    title: exp.localized?.seoTitle || `${exp.localized?.title || exp.slug} | TALAGO`,
    description: exp.localized?.seoDescription || exp.localized?.summary || undefined,
    alternates: { canonical: `/experiences/${exp.slug}` },
  };
}

export default async function ExperienceDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const slug = params.slug.trim().toLowerCase();
  const exp = await getPublishedExperienceBySlug(slug);

  if (!exp) {
    const legacyRedirect = await prisma.tourRedirect.findUnique({
      where: { sourceSlug: slug },
      select: { targetSlug: true },
    });
    if (legacyRedirect) {
      redirect(`/experiences/${legacyRedirect.targetSlug}`);
    }
    notFound();
  }

  const extrasCatalog = Array.isArray(exp.extrasJson)
    ? (exp.extrasJson as unknown as ExperienceExtraOption[])
    : [];

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-sky-600 dark:text-sky-400">
              {exp.destination?.name || exp.city?.name || exp.category}
            </p>
            <h1 className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">
              {exp.localized?.title || exp.slug}
            </h1>
          </div>

          {exp.coverImage && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
              <img
                src={exp.coverImage}
                alt={exp.localized?.title || exp.slug}
                className="aspect-[16/9] w-full object-cover"
              />
            </div>
          )}

          {exp.localized?.description && (
            <section className="prose max-w-none dark:prose-invert">
              <p className="whitespace-pre-line text-slate-700 dark:text-slate-300">
                {exp.localized.description}
              </p>
            </section>
          )}

          {exp.highlights.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Highlights</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-300">
                {exp.highlights.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            </section>
          )}

          {exp.meetingPoint && (
            <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Meeting Point</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{exp.meetingPoint}</p>
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <ExperienceBookingWidget
            experienceId={exp.id}
            experienceSlug={exp.slug}
            currency={exp.currency}
            basePriceMinor={exp.basePriceMinor}
            scheduleSlots={exp.scheduleSlots}
            extrasCatalog={extrasCatalog}
            minGuests={exp.minGuests}
            maxGuests={exp.maxGuests}
            pickupRequired={Boolean(exp.pickupNotes)}
          />
        </aside>
      </div>
    </main>
  );
}
