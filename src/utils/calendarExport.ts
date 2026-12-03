/**
 * Generates and downloads an RFC 5545 .ics calendar event for a Talago Tours booking.
 */

export interface BookingCalendarInput {
  bookingReference: string;
  tourTitle: string;
  travelDate: string; // YYYY-MM-DD or ISO string
  pickupTime?: string | null;
  hotelName?: string | null;
  guestCount?: number;
  boardingPassUrl?: string;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function formatIcsDateOnly(dateStr: string): string {
  return dateStr.slice(0, 10).replace(/-/g, '');
}

function parsePickupTime24h(pickupTime?: string | null): { hours: number; minutes: number } | null {
  if (!pickupTime) return null;
  const match = pickupTime.trim().match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!match) return null;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const meridiem = match[3]?.toUpperCase();
  if (meridiem === 'PM' && hours < 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return { hours, minutes };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function buildBookingIcsContent(input: BookingCalendarInput): string {
  const datePart = formatIcsDateOnly(input.travelDate);
  const parsedTime = parsePickupTime24h(input.pickupTime);

  let dtStartLine: string;
  let dtEndLine: string;

  if (parsedTime) {
    const startH = pad2(parsedTime.hours);
    const startM = pad2(parsedTime.minutes);
    const endHours = Math.min(23, parsedTime.hours + 4);
    const endH = pad2(endHours);
    dtStartLine = `DTSTART:${datePart}T${startH}${startM}00`;
    dtEndLine = `DTEND:${datePart}T${endH}${startM}00`;
  } else {
    dtStartLine = `DTSTART;VALUE=DATE:${datePart}`;
    dtEndLine = `DTEND;VALUE=DATE:${datePart}`;
  }

  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const summary = escapeIcsText(`TALAGO: ${input.tourTitle} (${input.bookingReference})`);
  const location = escapeIcsText(input.hotelName || 'Hurghada / Red Sea');

  const descParts = [
    `Booking Reference: ${input.bookingReference}`,
    `Experience: ${input.tourTitle}`,
    input.guestCount ? `Travelers: ${input.guestCount}` : null,
    input.pickupTime ? `Pickup Time: ${input.pickupTime}` : null,
    input.hotelName ? `Pickup / Meeting Point: ${input.hotelName}` : null,
    input.boardingPassUrl ? `Boarding Pass: ${input.boardingPassUrl}` : null,
  ].filter(Boolean) as string[];

  const description = escapeIcsText(descParts.join('\n'));

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Talago Tours//Booking Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${input.bookingReference}@talago-tours.com`,
    `DTSTAMP:${nowStamp}`,
    dtStartLine,
    dtEndLine,
    `SUMMARY:${summary}`,
    `LOCATION:${location}`,
    `DESCRIPTION:${description}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadBookingIcs(input: BookingCalendarInput): void {
  if (typeof window === 'undefined') return;
  const content = buildBookingIcsContent(input);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `talago-${input.bookingReference}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
