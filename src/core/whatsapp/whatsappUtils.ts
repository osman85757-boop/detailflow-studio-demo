export function normalizePhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (digits.startsWith('90') && digits.length === 12) return digits
  if (digits.startsWith('0') && digits.length === 11) return `9${digits}`
  if (digits.length === 10) return `90${digits}`
  return digits
}

export function buildWhatsAppClickToChatUrl(phone: string, message: string): string {
  const normalized = normalizePhoneForWhatsApp(phone)
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`
}

export const whatsappTemplates = {
  intakeApproval: (params: {
    customerName: string
    plate: string
    vehicleLabel: string
    studioName: string
    approvalUrl: string
  }) =>
    `Merhaba ${params.customerName}, ${params.plate} plakalı ${params.vehicleLabel} aracınızın ${params.studioName} fotoğraflı kabul raporu hazırlandı. Mevcut durum fotoğraflarını inceleyip dijital onayınızı buradan verebilirsiniz: ${params.approvalUrl}`,

  liveTracking: (params: {
    customerName: string
    plate: string
    vehicleLabel: string
    studioName: string
    trackingUrl: string
  }) =>
    `Merhaba ${params.customerName}, ${params.plate} plakalı ${params.vehicleLabel} aracınızın ${params.studioName} işlem sürecini ve fotoğraflarını buradan canlı takip edebilirsiniz: ${params.trackingUrl}`,

  readyForDelivery: (params: {
    customerName: string
    plate: string
    vehicleLabel: string
    studioName: string
  }) =>
    `Merhaba ${params.customerName}, ${params.plate} plakalı ${params.vehicleLabel} aracınızın işlemleri tamamlandı ve kalite kontrolden geçti. ${params.studioName}'da teslime hazırdır. Teslim için uygun saatinizi paylaşabilirsiniz.`,

  warrantyCertificate: (params: {
    customerName: string
    plate: string
    vehicleLabel: string
    studioName: string
    warrantyUrl: string
  }) =>
    `Merhaba ${params.customerName}, ${params.studioName} tercihiniz için teşekkür ederiz. ${params.plate} plakalı ${params.vehicleLabel} aracınızın Dijital Teslim ve Garanti Karnesi hazır: ${params.warrantyUrl}`,

  maintenanceReminder: (params: {
    customerName: string
    plate: string
    vehicleLabel: string
    serviceLabel: string
    studioName: string
  }) =>
    `Merhaba ${params.customerName}, ${params.plate} plakalı ${params.vehicleLabel} aracınızın ${params.serviceLabel} zamanı yaklaştı. Korumanın performansını ilk günkü gibi tutmak için ${params.studioName}'da uygun olduğunuz bir güne randevu planlamak ister misiniz?`,

  appointmentConfirmed: (params: {
    customerName: string
    vehicleLabel: string
    dateLabel: string
    bayName: string
    studioName: string
  }) =>
    `Merhaba ${params.customerName}, ${params.vehicleLabel} aracınız için ${params.studioName} randevunuz ${params.dateLabel} tarihine (${params.bayName}) onaylanmıştır. Görüşmek üzere.`,
}
