import { prisma } from '@/lib/prisma';
import { getManagedContentPages } from '@/lib/contentPages';

export interface RagSource {
  title: string;
  url: string;
  type: 'EXPERIENCE' | 'STAY' | 'DESTINATION' | 'POLICY';
  excerpt: string;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2)
    .slice(0, 12);
}

function scoreMatch(haystack: string, tokens: string[]): number {
  const lower = haystack.toLowerCase();
  let score = 0;
  for (const t of tokens) {
    if (lower.includes(t)) score += 1;
  }
  return score;
}

/**
 * Retrieves grounded excerpts ONLY from published site content:
 * active Experiences, published Stays, Destinations, and visible CMS/FAQ/Policy pages.
 */
export async function retrievePublishedSiteContext(
  query: string,
  lang = 'en',
  currentPath?: string
): Promise<{ sources: RagSource[]; contextText: string }> {
  const tokens = tokenize(query);
  const candidates: Array<RagSource & { score: number }> = [];

  try {
    const [tours, stays, destinations, contentPages] = await Promise.all([
      prisma.tour.findMany({
        where: { status: 'ACTIVE' },
        take: 40,
        select: {
          slug: true,
          category: true,
          adultPrice: true,
          durationHours: true,
          translations: true,
          destination: { select: { name: true, slug: true } },
        },
      }),
      prisma.stayProperty.findMany({
        where: { status: 'PUBLISHED', archivedAt: null },
        take: 40,
        select: {
          slug: true,
          purpose: true,
          propertyType: true,
          city: true,
          bedrooms: true,
          maxGuests: true,
          currency: true,
          translations: { where: { locale: { in: [lang, 'en'] } } },
        },
      }),
      prisma.destination.findMany({
        take: 25,
        select: { name: true, slug: true, countryCode: true, region: true },
      }),
      getManagedContentPages(),
    ]);

    for (const t of tours) {
      const tr = (t.translations || {}) as Record<string, { title?: string; description?: string; cardExcerpt?: string }>;
      const loc = tr[lang] || tr.en || {};
      const title = loc.title || t.slug;
      const body = [loc.cardExcerpt, loc.description, t.category, t.destination?.name]
        .filter(Boolean)
        .join(' ');
      const url = `/experiences/${t.slug}`;
      let s = scoreMatch(`${title} ${body}`, tokens);
      if (currentPath && currentPath.includes(t.slug)) s += 5;
      if (s > 0 || (tokens.length === 0 && candidates.length < 3)) {
        candidates.push({
          title,
          url,
          type: 'EXPERIENCE',
          excerpt: `${title} (${t.destination?.name || 'Global'}, ${t.durationHours || 4}h, from $${t.adultPrice || 0}): ${String(loc.cardExcerpt || loc.description || '').slice(0, 260)}`,
          score: s,
        });
      }
    }

    for (const st of stays) {
      const tr = st.translations.find((x) => x.locale === lang) || st.translations[0];
      const title = tr?.title || st.slug;
      const body = [tr?.summary, tr?.description, st.propertyType, st.purpose, st.city].filter(Boolean).join(' ');
      const url = `/stays/${st.slug}`;
      let s = scoreMatch(`${title} ${body}`, tokens);
      if (currentPath && currentPath.includes(st.slug)) s += 5;
      if (s > 0) {
        candidates.push({
          title,
          url,
          type: 'STAY',
          excerpt: `${title} (${st.propertyType}, ${st.purpose}, ${st.city || ''}, ${st.bedrooms} BR, max ${st.maxGuests} guests): ${String(tr?.summary || tr?.description || '').slice(0, 260)}`,
          score: s,
        });
      }
    }

    for (const d of destinations) {
      const s = scoreMatch(`${d.name} ${d.countryCode || ''} ${d.region || ''}`, tokens);
      if (s > 0) {
        candidates.push({
          title: d.name,
          url: `/experiences?destination=${d.slug}`,
          type: 'DESTINATION',
          excerpt: `Destination: ${d.name} (${d.countryCode || ''}, ${d.region || ''}). Browse experiences at /experiences?destination=${d.slug} and stays at /stays?destination=${d.slug}.`,
          score: s,
        });
      }
    }

    for (const p of contentPages) {
      if (!p.visible) continue;
      const loc = p.translations[lang as keyof typeof p.translations] || p.translations.en;
      if (!loc) continue;
      const blocksText = loc.blocks
        .filter((b) => b.visible)
        .map((b) => `${b.heading}: ${b.body}`)
        .join(' | ');
      const url = `/${p.slug}`;
      const s = scoreMatch(`${p.label} ${loc.title} ${loc.intro} ${blocksText}`, tokens);
      if (s > 0) {
        candidates.push({
          title: loc.title || p.label,
          url,
          type: 'POLICY',
          excerpt: `${loc.title}: ${blocksText.slice(0, 320)}`,
          score: s,
        });
      }
    }
  } catch (err) {
    console.warn('[siteRag] retrieval error:', err);
  }

  candidates.sort((a, b) => b.score - a.score);
  const top = candidates.slice(0, 6).map(({ score: _score, ...rest }) => rest);
  const contextText =
    top.length > 0
      ? top.map((s, i) => `[${i + 1}] ${s.type} — ${s.title} (${s.url})\n${s.excerpt}`).join('\n\n')
      : 'No matching published site content was found for this query.';

  return { sources: top, contextText };
}
