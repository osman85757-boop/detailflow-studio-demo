import { describe, expect, it } from 'vitest'
import { describeCameraError } from '@/core/media/imageProcessor'
import {
  formatPlateDisplay,
  isValidTurkishPlate,
  maskPlate,
  normalizePlate,
} from '@/core/plate/plateUtils'
import {
  canApproveAppointments,
  canIssueWarranty,
  canManageSettings,
} from '@/core/security/roles'
import { intervalsOverlap } from '@/core/time/timeUtils'
import {
  buildWhatsAppClickToChatUrl,
  normalizePhoneForWhatsApp,
} from '@/core/whatsapp/whatsappUtils'

describe('Turkish plate normalization & masking', () => {
  it('normalizes spaces, hyphens, and Turkish characters consistently', () => {
    expect(normalizePlate(' 34 bmw-320 ')).toBe('34BMW320')
    expect(normalizePlate('06 ist 45')).toBe('06IST45')
    expect(normalizePlate('34-İST-99')).toBe('34IST99')
  })

  it('formats and masks plates properly', () => {
    expect(formatPlateDisplay('34bmw320')).toBe('34 BMW 320')
    expect(maskPlate('34BMW320')).toBe('34 *** 320')
    expect(isValidTurkishPlate('34 BMW 320')).toBe(true)
    expect(isValidTurkishPlate('99 ABC 123')).toBe(false)
  })
})

describe('Bay booking overlap detection (half-open [start, end) semantics)', () => {
  it('detects overlapping multi-day PPF bookings', () => {
    expect(
      intervalsOverlap(
        '2026-12-28T06:30:00Z',
        '2026-12-30T15:00:00Z',
        '2026-12-29T09:00:00Z',
        '2026-12-31T12:00:00Z',
      ),
    ).toBe(true)
  })

  it('allows back-to-back bookings touching at exact boundary', () => {
    expect(
      intervalsOverlap(
        '2026-12-29T08:00:00Z',
        '2026-12-29T14:00:00Z',
        '2026-12-29T14:00:00Z',
        '2026-12-29T18:00:00Z',
      ),
    ).toBe(false)
  })
})

describe('WhatsApp Click-to-Chat URL generation', () => {
  it('normalizes Turkish mobile numbers to 90 prefix and encodes text', () => {
    expect(normalizePhoneForWhatsApp('0533 412 88 20')).toBe('905334128820')
    expect(normalizePhoneForWhatsApp('5334128820')).toBe('905334128820')
    const url = buildWhatsAppClickToChatUrl('0533 412 88 20', 'Merhaba Kerem Bey')
    expect(url).toBe('https://wa.me/905334128820?text=Merhaba%20Kerem%20Bey')
  })
})

describe('Role permission guards', () => {
  it('restricts settings and warranty issuance appropriately', () => {
    expect(canManageSettings('owner')).toBe(true)
    expect(canManageSettings('manager')).toBe(true)
    expect(canManageSettings('technician')).toBe(false)
    expect(canApproveAppointments('receptionist')).toBe(true)
    expect(canApproveAppointments('technician')).toBe(false)
    expect(canIssueWarranty('technician')).toBe(false)
    expect(canIssueWarranty('owner')).toBe(true)
  })
})

describe('Camera error localization and HTTPS guidance', () => {
  it('explains insecure HTTP context, permission denial, and missing camera clearly in Turkish', () => {
    expect(describeCameraError(null, false)).toContain('HTTPS')
    expect(describeCameraError({ name: 'NotAllowedError' }, true)).toContain('Kamera izni reddedildi')
    expect(describeCameraError({ name: 'NotFoundError' }, true)).toContain('kamera bulunamadı')
    expect(describeCameraError({ name: 'NotReadableError' }, true)).toContain('başka bir uygulama')
  })
})
