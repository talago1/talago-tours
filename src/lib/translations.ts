export interface ListingTranslationEntry {
  locale: string;
  title: string;
  description: string;
  cardExcerpt?: string | null;
  status?: 'DRAFT' | 'APPROVED';
}

/**
 * Resolves a listing translation with the AGENTS.md §0A fallback chain:
 * requested language -> English ('en') -> sourceLanguage.
 * Public views pass approvedOnly = true so unreviewed drafts stay hidden.
 */
export function resolveListingTranslation<T extends ListingTranslationEntry>(
  entries: T[],
  requestedLocale: string,
  sourceLanguage = 'en',
  approvedOnly = true
): T | null {
  if (!entries || entries.length === 0) return null;

  const pool = approvedOnly
    ? entries.filter((e) => e.status === 'APPROVED' || e.locale === sourceLanguage)
    : entries;

  const candidates = [requestedLocale, 'en', sourceLanguage].filter(Boolean);
  for (const loc of candidates) {
    const match = pool.find((e) => e.locale.toLowerCase() === loc.toLowerCase());
    if (match && match.title.trim().length > 0) return match;
  }

  return pool[0] || entries[0] || null;
}
