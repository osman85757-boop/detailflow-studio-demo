export type UserRole = 'owner' | 'manager' | 'technician' | 'receptionist'

export const ROLE_LABELS: Record<UserRole, { label: string; description: string }> = {
  owner: {
    label: 'İşletme Sahibi (Owner)',
    description: 'Tüm ayarlar, personel yetkileri, operasyon, garanti ve kota takibi.',
  },
  manager: {
    label: 'Operasyon Yöneticisi (Manager)',
    description: 'Günlük iş tahtası, peron planlama, randevu onayı, garanti ve hatırlatma.',
  },
  technician: {
    label: 'Uygulama Ustası (Technician)',
    description: 'Fotoğraflı araç kabulü, hasar işaretleme, iş aşamaları ve süreç fotoğrafları.',
  },
  receptionist: {
    label: 'Karşılama / Danışma (Receptionist)',
    description: 'Müşteri & araç kayıtları, araç kabulü, randevu onayı ve WhatsApp iletişimi.',
  },
}

export function canManageSettings(role: UserRole): boolean {
  return role === 'owner' || role === 'manager'
}

export function canApproveAppointments(role: UserRole): boolean {
  return role === 'owner' || role === 'manager' || role === 'receptionist'
}

export function canIssueWarranty(role: UserRole): boolean {
  return role === 'owner' || role === 'manager' || role === 'receptionist'
}

export function canManageReminders(role: UserRole): boolean {
  return role === 'owner' || role === 'manager' || role === 'receptionist'
}
