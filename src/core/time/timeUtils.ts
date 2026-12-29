export const DEFAULT_TIMEZONE = 'Europe/Istanbul'

export function formatDateTR(iso: string, timeZone = DEFAULT_TIMEZONE): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone,
  }).format(d)
}

export function formatDateTimeTR(iso: string, timeZone = DEFAULT_TIMEZONE): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(d)
}

export function formatTimeTR(iso: string, timeZone = DEFAULT_TIMEZONE): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(d)
}

export function formatCurrencyTRY(amount?: number): string {
  if (amount == null) return 'Teklif Üzerine'
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(amount)
}

/**
 * Checks whether two half-open intervals [startA, endA) and [startB, endB) overlap.
 * Mirrors PostgreSQL tstzrange(..., '[)') && semantics: back-to-back intervals do NOT overlap.
 */
export function intervalsOverlap(
  startA: string | Date,
  endA: string | Date,
  startB: string | Date,
  endB: string | Date,
): boolean {
  const a1 = new Date(startA).getTime()
  const a2 = new Date(endA).getTime()
  const b1 = new Date(startB).getTime()
  const b2 = new Date(endB).getTime()
  return a1 < b2 && b1 < a2
}

export function toLocalDateInputValue(iso: string): string {
  const d = new Date(iso)
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: DEFAULT_TIMEZONE,
  }).formatToParts(d)
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026'
  const m = parts.find((p) => p.type === 'month')?.value ?? '12'
  const day = parts.find((p) => p.type === 'day')?.value ?? '29'
  return `${y}-${m}-${day}`
}

export function addDaysISO(baseIso: string, days: number): string {
  const d = new Date(baseIso)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString()
}

export function diffCalendarDaysFromToday(targetDateStr: string, now = new Date()): number {
  const todayStr = toLocalDateInputValue(now.toISOString())
  const t1 = new Date(`${todayStr}T00:00:00Z`).getTime()
  const t2 = new Date(`${targetDateStr.slice(0, 10)}T00:00:00Z`).getTime()
  return Math.round((t2 - t1) / 86_400_000)
}
