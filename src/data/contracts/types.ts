import type { UserRole } from '@/core/security/roles'

export type WorkOrderStatus =
  | 'intake'
  | 'inspection'
  | 'awaiting_approval'
  | 'queued'
  | 'in_progress'
  | 'quality_check'
  | 'ready_for_delivery'
  | 'delivered'
  | 'cancelled'

export const WORK_ORDER_PIPELINE: WorkOrderStatus[] = [
  'intake',
  'inspection',
  'awaiting_approval',
  'queued',
  'in_progress',
  'quality_check',
  'ready_for_delivery',
  'delivered',
]

export const WORK_ORDER_STATUS_META: Record<
  WorkOrderStatus,
  {
    label: string
    shortLabel: string
    nextActionLabel?: string
    badgeClass: string
    dotClass: string
    publicDescription: string
  }
> = {
  intake: {
    label: 'Yeni Kabul',
    shortLabel: 'Yeni Kabul',
    nextActionLabel: 'İncelemeye Geçir',
    badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    dotClass: 'bg-blue-400',
    publicDescription: 'Aracınız stüdyomuza teslim alındı ve kayıt altına alındı.',
  },
  inspection: {
    label: 'İnceleme',
    shortLabel: 'İnceleme',
    nextActionLabel: 'Müşteri Onayına Gönder',
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    dotClass: 'bg-indigo-400',
    publicDescription: 'Boya ve yüzey durumu detaylı olarak inceleniyor.',
  },
  awaiting_approval: {
    label: 'Müşteri Onayı Bekliyor',
    shortLabel: 'Onay Bekliyor',
    nextActionLabel: 'İşleme Alınacak Yap',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dotClass: 'bg-amber-400',
    publicDescription: 'Fotoğraflı kabul raporunuz dijital onayınızı bekliyor.',
  },
  queued: {
    label: 'İşleme Alınacak',
    shortLabel: 'Sırada',
    nextActionLabel: 'İşlemi Başlat',
    badgeClass: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
    dotClass: 'bg-slate-400',
    publicDescription: 'Onayınız alındı, aracınız uygulama peronu için hazır.',
  },
  in_progress: {
    label: 'İşlem Devam Ediyor',
    shortLabel: 'İşlemde',
    nextActionLabel: 'Kalite Kontrole Al',
    badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
    dotClass: 'bg-orange-400',
    publicDescription: 'Uzman ekibimiz aracınız üzerinde uygulamaya devam ediyor.',
  },
  quality_check: {
    label: 'Kalite Kontrol',
    shortLabel: 'Kalite Kontrol',
    nextActionLabel: 'Teslime Hazır Yap',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    dotClass: 'bg-purple-400',
    publicDescription: 'Uygulama tamamlandı, ışık altında son kalite kontrolleri yapılıyor.',
  },
  ready_for_delivery: {
    label: 'Teslime Hazır',
    shortLabel: 'Teslime Hazır',
    nextActionLabel: 'Teslim Et & Karne Oluştur',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dotClass: 'bg-emerald-400',
    publicDescription: 'Aracınız tüm kontrollerden geçti, stüdyomuzda teslime hazır.',
  },
  delivered: {
    label: 'Teslim Edildi',
    shortLabel: 'Teslim Edildi',
    badgeClass: 'bg-emerald-700/25 text-emerald-200 border-emerald-600/40',
    dotClass: 'bg-emerald-500',
    publicDescription: 'Aracınız dijital teslim ve garanti karnesiyle teslim edildi.',
  },
  cancelled: {
    label: 'İptal Edildi',
    shortLabel: 'İptal',
    badgeClass: 'bg-red-500/15 text-red-300 border-red-500/30',
    dotClass: 'bg-red-400',
    publicDescription: 'Bu iş emri iptal edilmiştir.',
  },
}

export type DefectType =
  | 'scratch'
  | 'dent'
  | 'stone_chip'
  | 'paint_defect'
  | 'crack'
  | 'interior_wear'

export const DEFECT_TYPE_LABELS: Record<DefectType, string> = {
  scratch: 'Çizik',
  dent: 'Göçük',
  stone_chip: 'Taş İzi',
  paint_defect: 'Boya Kusuru',
  crack: 'Çatlak / Kırık',
  interior_wear: 'İç Mekan Aşınma',
}

export type MediaCategory =
  | 'intake_exterior'
  | 'intake_interior'
  | 'intake_odometer'
  | 'intake_damage'
  | 'process'
  | 'before'
  | 'after'
  | 'portfolio'

export type MediaVisibility =
  | 'internal_only'
  | 'customer_approval'
  | 'customer_tracking'
  | 'warranty_card'
  | 'public_storefront'

export interface Organization {
  id: string
  platformName: string
  name: string
  slug: string
  tagline: string
  description: string
  phone: string
  whatsappPhone: string
  address: string
  city: string
  brandColor: string
  timezone: string
  workingHours: { days: string; hours: string }[]
  socialLinks: { instagram: string; website: string }
  maskPlateOnTracking: boolean
  defaultWarrantyTerms: string
  manufacturerWarrantyDisclaimer: string
  kvkkNoticeText: string
  kvkkNoticeVersion: number
  storageUsedMb: number
  storageQuotaMb: number
}

export interface StaffMember {
  id: string
  fullName: string
  role: UserRole
  phone: string
  isActive: boolean
}

export interface ServiceCatalogItem {
  id: string
  name: string
  category: 'ppf' | 'ceramic' | 'polish' | 'interior' | 'wash'
  description: string
  estimatedDurationHours: number
  durationLabel: string
  basePrice?: number
  showPriceOnStorefront: boolean
  showOnStorefront: boolean
  defaultWarrantyMonths: number
  defaultMaintenanceIntervalDays: number
  isActive: boolean
}

export interface BayResource {
  id: string
  name: string
  description: string
  colorHex: string
  isActive: boolean
}

export interface Customer {
  id: string
  fullName: string
  phone: string
  email?: string
  internalNotes: string
  createdAt: string
}

export interface VehicleOwnership {
  customerId: string
  startedAt: string
  endedAt?: string
  isCurrent: boolean
}

export interface Vehicle {
  id: string
  plateDisplay: string
  plateNormalized: string
  brand: string
  model: string
  modelYear?: number
  color?: string
  currentCustomerId: string
  ownershipHistory: VehicleOwnership[]
  notes?: string
  createdAt: string
}

export interface MediaAsset {
  id: string
  workOrderId?: string
  vehicleId?: string
  category: MediaCategory
  label: string
  visibility: MediaVisibility
  previewUrl: string
  capturedAtServer: string
  uploadedByName: string
  isEvidenceLocked: boolean
  exifStripped: boolean
  sizeKb: number
}

export interface DamagePin {
  id: string
  workOrderId: string
  mediaAssetId: string
  defectType: DefectType
  zoneLabel: string
  posX: number // 0..100 percentage
  posY: number // 0..100 percentage
  note: string
  createdAt: string
}

export interface ConsentRecord {
  id: string
  workOrderId: string
  consentType: 'damage_report' | 'service_scope' | 'kvkk_notice'
  documentVersion: number
  accepted: boolean
  acceptedByName: string
  acceptedAt: string
}

export interface WorkOrderEvent {
  id: string
  workOrderId: string
  eventType: 'status_changed' | 'bay_changed' | 'approval_signed' | 'photo_added' | 'warranty_issued'
  fromStatus?: WorkOrderStatus
  toStatus?: WorkOrderStatus
  actorName: string
  actorType: 'staff' | 'customer' | 'system'
  publicSummary: string
  createdAt: string
}

export interface ResourceBooking {
  id: string
  resourceId: string
  workOrderId?: string
  appointmentId?: string
  title: string
  status: 'active' | 'released' | 'cancelled'
  startAt: string // UTC ISO
  endAt: string // UTC ISO
}

export interface WorkOrder {
  id: string
  workOrderNumber: string
  customerId: string
  vehicleId: string
  assignedStaffId: string
  resourceId: string
  status: WorkOrderStatus
  serviceIds: string[]
  serviceNamesSnapshot: string[]
  odometerKm: number
  fuelLevel?: string
  belongingsNote?: string
  scheduledStartAt: string
  estimatedEndAt: string
  actualEndAt?: string
  agreedPrice?: number
  internalNotes: string
  approvalToken: string
  trackingToken: string
  trackingActive: boolean
  warrantyId?: string
  createdAt: string
  updatedAt: string
}

export interface AppointmentRequest {
  id: string
  source: 'storefront' | 'phone'
  status: 'pending_approval' | 'approved' | 'rejected' | 'converted_to_work_order'
  guestName: string
  guestPhone: string
  guestPlateDisplay: string
  guestPlateNormalized: string
  guestVehicleBrand: string
  guestVehicleModel: string
  requestedServiceIds: string[]
  requestedDate: string // YYYY-MM-DD
  requestedTimeSlot: string
  approvedResourceId?: string
  approvedStartAt?: string
  approvedEndAt?: string
  customerNote?: string
  internalNote?: string
  createdAt: string
}

export interface WarrantyCertificate {
  id: string
  workOrderId: string
  vehicleId: string
  customerId: string
  certificateCode: string
  token: string
  appliedDate: string
  warrantyStartDate: string
  warrantyEndDate: string
  productsUsed: { brand: string; productName: string; area: string }[]
  studioWarrantyTerms: string
  manufacturerWarrantyNote: string
  careInstructions: string[]
  nextMaintenanceDate: string
  beforePhotoId?: string
  afterPhotoId?: string
  issuedByName: string
  createdAt: string
}

export type ReminderStatus = 'pending' | 'draft_opened' | 'sent_confirmed' | 'snoozed' | 'completed'

export interface ReminderTask {
  id: string
  customerId: string
  vehicleId: string
  workOrderId?: string
  warrantyId?: string
  reminderType: 'maintenance_due' | 'ppf_check' | 'ceramic_maintenance' | 'appointment_tomorrow'
  title: string
  dueDate: string // YYYY-MM-DD
  status: ReminderStatus
  whatsappOpenedAt?: string
  sentConfirmedAt?: string
  note?: string
}

export interface DemoState {
  organization: Organization
  activeRole: UserRole
  staff: StaffMember[]
  services: ServiceCatalogItem[]
  resources: BayResource[]
  customers: Customer[]
  vehicles: Vehicle[]
  workOrders: WorkOrder[]
  bookings: ResourceBooking[]
  mediaAssets: MediaAsset[]
  damagePins: DamagePin[]
  consents: ConsentRecord[]
  events: WorkOrderEvent[]
  appointments: AppointmentRequest[]
  warranties: WarrantyCertificate[]
  reminders: ReminderTask[]
}
