/** Stable date strings for SSR + client (avoids locale / timezone hydration mismatches). */

const LOCALE = 'en-US'

const shortMonthDay: Intl.DateTimeFormatOptions = {
  timeZone: 'UTC',
  month: 'short',
  day: 'numeric',
}

const mediumDate: Intl.DateTimeFormatOptions = {
  timeZone: 'UTC',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
}

const dateTime: Intl.DateTimeFormatOptions = {
  timeZone: 'UTC',
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
}

function parseIso(iso: string): Date | null {
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d
}

/** e.g. "Feb 24" — matches graph node labels */
export function formatShortMonthDayUtc(iso: string): string {
  const d = parseIso(iso)
  return d ? d.toLocaleDateString(LOCALE, shortMonthDay) : ''
}

/** e.g. "Feb 24, 2026" — journey header range */
export function formatMediumDateUtc(iso: string): string {
  const d = parseIso(iso)
  return d ? d.toLocaleDateString(LOCALE, mediumDate) : ''
}

/** Event detail line */
export function formatDateTimeUtc(iso: string): string {
  const d = parseIso(iso)
  return d ? d.toLocaleString(LOCALE, dateTime) : ''
}
