const TR_CHAR_MAP: Record<string, string> = {
  İ: 'I',
  I: 'I',
  ı: 'I',
  Ş: 'S',
  ş: 'S',
  Ğ: 'G',
  ğ: 'G',
  Ü: 'U',
  ü: 'U',
  Ö: 'O',
  ö: 'O',
  Ç: 'C',
  ç: 'C',
}

/**
 * Normalizes a Turkish license plate string for reliable lookup and uniqueness.
 * Example: " 34 bmw-320 " -> "34BMW320"
 */
export function normalizePlate(raw: string): string {
  const mapped = raw
    .trim()
    .split('')
    .map((ch) => TR_CHAR_MAP[ch] ?? ch)
    .join('')
    .toUpperCase()

  return mapped.replace(/[^A-Z0-9]/g, '')
}

/**
 * Formats a normalized Turkish license plate for crisp display.
 * Example: "34BMW320" -> "34 BMW 320"
 */
export function formatPlateDisplay(raw: string): string {
  const norm = normalizePlate(raw)
  const match = norm.match(/^(\d{2})([A-Z]{1,3})(\d{2,4})$/)
  if (match) {
    return `${match[1]} ${match[2]} ${match[3]}`
  }
  return norm
}

/**
 * Masks the middle letter group of a license plate for privacy on public tracking links.
 * Example: "34BMW320" -> "34 *** 320"
 */
export function maskPlate(raw: string): string {
  const norm = normalizePlate(raw)
  const match = norm.match(/^(\d{2})([A-Z]{1,3})(\d{2,4})$/)
  if (match) {
    return `${match[1]} ${'*'.repeat(match[2]!.length)} ${match[3]}`
  }
  if (norm.length <= 4) return '****'
  return `${norm.slice(0, 2)} *** ${norm.slice(-2)}`
}

export function isValidTurkishPlate(raw: string): boolean {
  const norm = normalizePlate(raw)
  const match = norm.match(/^(\d{2})([A-Z]{1,3})(\d{2,4})$/)
  if (!match) return false
  const cityCode = Number(match[1])
  return cityCode >= 1 && cityCode <= 81
}
