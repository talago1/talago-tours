/**
 * RFC 5545 iCalendar (.ics) utilities with SSRF protection and anti-loop guards.
 */

export interface ParsedIcalBlock {
  dateStr: string; // YYYY-MM-DD (UTC)
  uid: string;
}

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^0\./,
  /^::1$/,
  /^\[::1\]$/,
  /\.local$/i,
  /\.internal$/i,
];

export function validateExternalIcalUrl(rawUrl: string): { ok: true; url: string } | { ok: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { ok: false, error: 'iCal URL is required.' };
  const normalized = trimmed.startsWith('webcal://') ? `https://${trimmed.slice(9)}` : trimmed;

  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    return { ok: false, error: 'Invalid iCal URL format.' };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Only HTTPS or webcal:// iCal URLs are permitted.' };
  }

  const host = parsed.hostname;
  if (!host || PRIVATE_HOST_PATTERNS.some((re) => re.test(host))) {
    return { ok: false, error: 'Private or local network iCal URLs are blocked.' };
  }

  if (parsed.pathname.includes('/api/public/tours/') && parsed.pathname.endsWith('/ical')) {
    return { ok: false, error: 'Cannot import Talago own export feed (loop protection).' };
  }

  return { ok: true, url: parsed.toString() };
}

function parseIcalDateValue(rawVal: string): Date | null {
  const clean = rawVal.trim();
  const match = /^(\d{4})(\d{2})(\d{2})/.exec(clean);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month, day));
  return isNaN(dt.getTime()) ? null : dt;
}

export function formatIcalDateUTC(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

export function parseIcalBlockedDates(
  icsText: string,
  windowStartUTC: Date,
  windowEndUTC: Date,
): ParsedIcalBlock[] {
  // Unfold RFC 5545 folded lines
  const unfolded = icsText.replace(/\r?\n[ \t]/g, '');
  const lines = unfolded.split(/\r?\n/);

  const blocksMap = new Map<string, string>();
  let inEvent = false;
  let dtStartRaw = '';
  let dtEndRaw = '';
  let uid = '';
  let status = '';

  const flushEvent = () => {
    if (!dtStartRaw) return;
    if (status.toUpperCase() === 'CANCELLED') return;
    if (uid.includes('@talago-tours.com')) return; // ignore self-originated events

    const start = parseIcalDateValue(dtStartRaw);
    if (!start) return;
    let end = dtEndRaw ? parseIcalDateValue(dtEndRaw) : null;
    if (!end || end <= start) {
      end = new Date(start.getTime() + 86_400_000);
    }

    // Half-open [DTSTART, DTEND): checkout day is NOT blocked
    let cursor = start < windowStartUTC ? new Date(windowStartUTC.getTime()) : new Date(start.getTime());
    const limit = end > windowEndUTC ? windowEndUTC : end;

    while (cursor < limit) {
      const dateStr = cursor.toISOString().slice(0, 10);
      if (!blocksMap.has(dateStr)) {
        blocksMap.set(dateStr, uid || `ical-${dateStr}`);
      }
      cursor = new Date(cursor.getTime() + 86_400_000);
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === 'BEGIN:VEVENT') {
      inEvent = true;
      dtStartRaw = '';
      dtEndRaw = '';
      uid = '';
      status = '';
      continue;
    }
    if (trimmed === 'END:VEVENT') {
      if (inEvent) flushEvent();
      inEvent = false;
      continue;
    }
    if (!inEvent) continue;

    const colonIdx = trimmed.indexOf(':');
    if (colonIdx <= 0) continue;
    const keyPart = trimmed.slice(0, colonIdx).toUpperCase();
    const valPart = trimmed.slice(colonIdx + 1).trim();
    const baseKey = keyPart.split(';')[0];

    if (baseKey === 'DTSTART') dtStartRaw = valPart;
    else if (baseKey === 'DTEND') dtEndRaw = valPart;
    else if (baseKey === 'UID') uid = valPart;
    else if (baseKey === 'STATUS') status = valPart;
  }

  return Array.from(blocksMap.entries()).map(([dateStr, eventUid]) => ({
    dateStr,
    uid: eventUid,
  }));
}
