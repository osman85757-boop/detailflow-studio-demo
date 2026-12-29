import React, { createContext, useContext, useEffect, useState } from 'react'
import { formatPlateDisplay, normalizePlate } from '@/core/plate/plateUtils'
import { intervalsOverlap } from '@/core/time/timeUtils'
import type { UserRole } from '@/core/security/roles'
import {
  WORK_ORDER_PIPELINE,
  type AppointmentRequest,
  type BayResource,
  type Customer,
  type DamagePin,
  type DefectType,
  type DemoState,
  type MediaAsset,
  type MediaCategory,
  type MediaVisibility,
  type Organization,
  type ServiceCatalogItem,
  type Vehicle,
  type WarrantyCertificate,
  type WorkOrder,
  type WorkOrderStatus,
} from '@/data/contracts/types'
import { createInitialDemoState } from '@/data/mock/seedData'

const STORAGE_KEY = 'detailflow_phase1_demo_state_v1'

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`
}

function makeToken(prefix: string): string {
  const bytes = new Uint8Array(12)
  crypto.getRandomValues(bytes)
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${prefix}-${hex.slice(0, 14)}`
}

function loadInitialState(): DemoState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createInitialDemoState()
    const parsed = JSON.parse(raw) as DemoState
    if (!parsed?.organization?.slug || !Array.isArray(parsed.workOrders)) {
      return createInitialDemoState()
    }
    return parsed
  } catch {
    return createInitialDemoState()
  }
}

export interface IntakeCreateInput {
  vehicleId: string
  customerId: string
  serviceIds: string[]
  resourceId: string
  assignedStaffId: string
  odometerKm: number
  fuelLevel?: string
  belongingsNote?: string
  scheduledStartAt: string
  estimatedEndAt: string
  agreedPrice?: number
  internalNotes: string
  photos: {
    id: string
    label: string
    category: MediaCategory
    visibility: MediaVisibility
    previewUrl: string
    sizeKb: number
  }[]
  damagePins: {
    mediaAssetId: string
    defectType: DefectType
    zoneLabel: string
    posX: number
    posY: number
    note: string
  }[]
  sourceAppointmentId?: string
}

export interface DeliveryWarrantyInput {
  productsUsed: { brand: string; productName: string; area: string }[]
  warrantyMonths: number
  studioWarrantyTerms: string
  manufacturerWarrantyNote: string
  careInstructions: string[]
  nextMaintenanceDate: string
  beforePhotoId?: string
  afterPhotoId?: string
  closeLiveTracking: boolean
}

export interface DemoStoreContextValue {
  state: DemoState
  activeStaffName: string
  setActiveRole: (role: UserRole) => void
  updateOrganization: (patch: Partial<Organization>) => void
  addService: (service: Omit<ServiceCatalogItem, 'id'>) => void
  toggleServiceActive: (serviceId: string) => void
  addBayResource: (bay: Omit<BayResource, 'id'>) => void
  toggleBayActive: (bayId: string) => void
  createCustomer: (input: { fullName: string; phone: string; email?: string; internalNotes?: string }) => Customer
  updateCustomerNotes: (customerId: string, internalNotes: string) => void
  createVehicle: (input: {
    plate: string
    brand: string
    model: string
    modelYear?: number
    color?: string
    customerId: string
    notes?: string
  }) => { ok: true; vehicle: Vehicle } | { ok: false; error: string }
  transferVehicleOwnership: (vehicleId: string, newCustomerId: string) => void
  checkBayConflict: (params: {
    resourceId: string
    startAt: string
    endAt: string
    ignoreWorkOrderId?: string
    ignoreAppointmentId?: string
  }) => { hasConflict: boolean; conflictingTitle?: string }
  createWorkOrderFromIntake: (
    input: IntakeCreateInput,
  ) => { ok: true; workOrder: WorkOrder } | { ok: false; error: string }
  submitCustomerApproval: (
    token: string,
    input: {
      damageApproved: boolean
      serviceApproved: boolean
      kvkkApproved: boolean
      acceptedByName: string
    },
  ) => { ok: true; workOrder: WorkOrder } | { ok: false; error: string }
  changeWorkOrderStatus: (workOrderId: string, nextStatus: WorkOrderStatus) => WorkOrderStatus | null
  advanceWorkOrderStage: (workOrderId: string) => { prev: WorkOrderStatus; next: WorkOrderStatus } | null
  addWorkOrderPhoto: (
    workOrderId: string,
    photo: {
      label: string
      category: MediaCategory
      visibility: MediaVisibility
      previewUrl: string
      sizeKb?: number
    },
  ) => MediaAsset
  addWorkOrderPhotos: (
    workOrderId: string,
    photos: {
      label: string
      category: MediaCategory
      visibility: MediaVisibility
      previewUrl: string
      sizeKb?: number
    }[],
  ) => MediaAsset[]
  togglePhotoCustomerVisibility: (mediaId: string) => void
  addDamagePin: (pin: Omit<DamagePin, 'id' | 'createdAt'>) => DamagePin
  updateWorkOrderInternalNotes: (workOrderId: string, notes: string) => void
  moveWorkOrderBooking: (
    workOrderId: string,
    resourceId: string,
    startAt: string,
    endAt: string,
  ) => { ok: true } | { ok: false; error: string }
  toggleLiveTrackingActive: (workOrderId: string) => void
  regenerateTrackingToken: (workOrderId: string) => string
  createAppointmentRequest: (
    input: Omit<AppointmentRequest, 'id' | 'status' | 'guestPlateNormalized' | 'guestPlateDisplay' | 'createdAt'> & {
      guestPlate: string
    },
  ) => AppointmentRequest
  approveAppointment: (
    appointmentId: string,
    resourceId: string,
    startAt: string,
    endAt: string,
  ) => { ok: true } | { ok: false; error: string }
  rejectAppointment: (appointmentId: string, note: string) => void
  completeDeliveryAndIssueWarranty: (
    workOrderId: string,
    input: DeliveryWarrantyInput,
  ) => { ok: true; warranty: WarrantyCertificate } | { ok: false; error: string }
  markReminderWhatsappOpened: (reminderId: string) => void
  markReminderSentConfirmed: (reminderId: string) => void
  snoozeReminder: (reminderId: string, days: number) => void
  resetDemoData: () => void
}

const DemoStoreContext = createContext<DemoStoreContextValue | null>(null)

export function DemoStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DemoState>(loadInitialState)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore quota errors in private browser modes
    }
  }, [state])

  const activeStaff =
    state.staff.find((s) => s.role === state.activeRole) ?? state.staff[0]
  const activeStaffName = activeStaff?.fullName ?? 'Emre Karahan'

  const checkBayConflict: DemoStoreContextValue['checkBayConflict'] = ({
    resourceId,
    startAt,
    endAt,
    ignoreWorkOrderId,
    ignoreAppointmentId,
  }) => {
    for (const bk of state.bookings) {
      if (bk.status !== 'active') continue
      if (bk.resourceId !== resourceId) continue
      if (ignoreWorkOrderId && bk.workOrderId === ignoreWorkOrderId) continue
      if (ignoreAppointmentId && bk.appointmentId === ignoreAppointmentId) continue
      if (intervalsOverlap(startAt, endAt, bk.startAt, bk.endAt)) {
        return { hasConflict: true, conflictingTitle: bk.title }
      }
    }
    return { hasConflict: false }
  }

  const value: DemoStoreContextValue = {
    state,
    activeStaffName,
    setActiveRole: (role) => setState((prev) => ({ ...prev, activeRole: role })),

    updateOrganization: (patch) =>
      setState((prev) => ({
        ...prev,
        organization: { ...prev.organization, ...patch },
      })),

    addService: (service) =>
      setState((prev) => ({
        ...prev,
        services: [...prev.services, { ...service, id: makeId('srv') }],
      })),

    toggleServiceActive: (serviceId) =>
      setState((prev) => ({
        ...prev,
        services: prev.services.map((s) =>
          s.id === serviceId ? { ...s, isActive: !s.isActive } : s,
        ),
      })),

    addBayResource: (bay) =>
      setState((prev) => ({
        ...prev,
        resources: [...prev.resources, { ...bay, id: makeId('bay') }],
      })),

    toggleBayActive: (bayId) =>
      setState((prev) => ({
        ...prev,
        resources: prev.resources.map((r) =>
          r.id === bayId ? { ...r, isActive: !r.isActive } : r,
        ),
      })),

    createCustomer: (input) => {
      const customer: Customer = {
        id: makeId('cust'),
        fullName: input.fullName.trim(),
        phone: input.phone.trim(),
        email: input.email?.trim() || undefined,
        internalNotes: input.internalNotes?.trim() ?? '',
        createdAt: new Date().toISOString(),
      }
      setState((prev) => ({ ...prev, customers: [customer, ...prev.customers] }))
      return customer
    },

    updateCustomerNotes: (customerId, internalNotes) =>
      setState((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          c.id === customerId ? { ...c, internalNotes } : c,
        ),
      })),

    createVehicle: (input) => {
      const plateNormalized = normalizePlate(input.plate)
      if (!plateNormalized) {
        return { ok: false, error: 'Geçerli bir plaka giriniz.' }
      }
      const existing = state.vehicles.find((v) => v.plateNormalized === plateNormalized)
      if (existing) {
        return {
          ok: false,
          error: `${existing.plateDisplay} plakalı araç sistemde zaten kayıtlı.`,
        }
      }
      const now = new Date().toISOString()
      const vehicle: Vehicle = {
        id: makeId('veh'),
        plateDisplay: formatPlateDisplay(plateNormalized),
        plateNormalized,
        brand: input.brand.trim(),
        model: input.model.trim(),
        modelYear: input.modelYear,
        color: input.color?.trim() || undefined,
        currentCustomerId: input.customerId,
        ownershipHistory: [{ customerId: input.customerId, startedAt: now, isCurrent: true }],
        notes: input.notes?.trim() || undefined,
        createdAt: now,
      }
      setState((prev) => ({ ...prev, vehicles: [vehicle, ...prev.vehicles] }))
      return { ok: true, vehicle }
    },

    transferVehicleOwnership: (vehicleId, newCustomerId) => {
      const now = new Date().toISOString()
      setState((prev) => ({
        ...prev,
        vehicles: prev.vehicles.map((v) => {
          if (v.id !== vehicleId || v.currentCustomerId === newCustomerId) return v
          return {
            ...v,
            currentCustomerId: newCustomerId,
            ownershipHistory: [
              ...v.ownershipHistory.map((o) =>
                o.isCurrent ? { ...o, isCurrent: false, endedAt: now } : o,
              ),
              { customerId: newCustomerId, startedAt: now, isCurrent: true },
            ],
          }
        }),
      }))
    },

    checkBayConflict,

    createWorkOrderFromIntake: (input) => {
      const conflict = checkBayConflict({
        resourceId: input.resourceId,
        startAt: input.scheduledStartAt,
        endAt: input.estimatedEndAt,
        ignoreAppointmentId: input.sourceAppointmentId,
      })
      if (conflict.hasConflict) {
        return {
          ok: false,
          error: `Peron çakışması tespit edildi (${conflict.conflictingTitle}). Lütfen başka bir peron veya tarih aralığı seçin.`,
        }
      }

      const now = new Date().toISOString()
      const woId = makeId('wo')
      const nextNum = 145 + state.workOrders.length
      const selectedServices = state.services.filter((s) => input.serviceIds.includes(s.id))
      const vehicle = state.vehicles.find((v) => v.id === input.vehicleId)

      const workOrder: WorkOrder = {
        id: woId,
        workOrderNumber: `WO-2026-0${nextNum}`,
        customerId: input.customerId,
        vehicleId: input.vehicleId,
        assignedStaffId: input.assignedStaffId,
        resourceId: input.resourceId,
        status: 'awaiting_approval',
        serviceIds: input.serviceIds,
        serviceNamesSnapshot: selectedServices.map((s) => s.name),
        odometerKm: input.odometerKm,
        fuelLevel: input.fuelLevel,
        belongingsNote: input.belongingsNote,
        scheduledStartAt: input.scheduledStartAt,
        estimatedEndAt: input.estimatedEndAt,
        agreedPrice: input.agreedPrice,
        internalNotes: input.internalNotes,
        approvalToken: makeToken('apr'),
        trackingToken: makeToken('trk'),
        trackingActive: true,
        createdAt: now,
        updatedAt: now,
      }

      const newMedia: MediaAsset[] = input.photos.map((p) => ({
        id: p.id,
        workOrderId: woId,
        vehicleId: input.vehicleId,
        category: p.category,
        label: p.label,
        visibility: p.visibility,
        previewUrl: p.previewUrl,
        capturedAtServer: now,
        uploadedByName: activeStaffName,
        isEvidenceLocked: true,
        exifStripped: true,
        sizeKb: p.sizeKb,
      }))

      const newPins: DamagePin[] = input.damagePins.map((pin) => ({
        id: makeId('pin'),
        workOrderId: woId,
        mediaAssetId: pin.mediaAssetId,
        defectType: pin.defectType,
        zoneLabel: pin.zoneLabel,
        posX: pin.posX,
        posY: pin.posY,
        note: pin.note,
        createdAt: now,
      }))

      const newBooking = {
        id: makeId('bk'),
        resourceId: input.resourceId,
        workOrderId: woId,
        title: `${vehicle?.plateDisplay ?? 'Araç'} • ${selectedServices[0]?.name.slice(0, 20) ?? 'Detailing'}`,
        status: 'active' as const,
        startAt: input.scheduledStartAt,
        endAt: input.estimatedEndAt,
      }

      const addedStorageMb = Math.round(
        newMedia.reduce((acc, m) => acc + m.sizeKb, 0) / 1024,
      )

      setState((prev) => ({
        ...prev,
        organization: {
          ...prev.organization,
          storageUsedMb: prev.organization.storageUsedMb + Math.max(1, addedStorageMb),
        },
        workOrders: [workOrder, ...prev.workOrders],
        mediaAssets: [...newMedia, ...prev.mediaAssets],
        damagePins: [...newPins, ...prev.damagePins],
        bookings: [
          ...prev.bookings.map((b) =>
            input.sourceAppointmentId && b.appointmentId === input.sourceAppointmentId
              ? { ...b, status: 'released' as const }
              : b,
          ),
          newBooking,
        ],
        appointments: prev.appointments.map((a) =>
          input.sourceAppointmentId && a.id === input.sourceAppointmentId
            ? { ...a, status: 'converted_to_work_order' as const }
            : a,
        ),
        events: [
          {
            id: makeId('evt'),
            workOrderId: woId,
            eventType: 'status_changed',
            toStatus: 'awaiting_approval',
            actorName: activeStaffName,
            actorType: 'staff',
            publicSummary: `Araç fotoğraflı kabul ile teslim alındı (${newMedia.length} fotoğraf, ${newPins.length} hasar işareti). Müşteri dijital onayı bekleniyor.`,
            createdAt: now,
          },
          ...prev.events,
        ],
      }))

      return { ok: true, workOrder }
    },

    submitCustomerApproval: (token, input) => {
      const wo = state.workOrders.find((w) => w.approvalToken === token)
      if (!wo) {
        return { ok: false, error: 'Onay bağlantısı bulunamadı veya geçersiz.' }
      }
      if (!input.damageApproved || !input.serviceApproved || !input.kvkkApproved) {
        return {
          ok: false,
          error: 'Devam etmek için hasar raporu, hizmet kapsamı ve KVKK aydınlatmasının ayrı ayrı onaylanması gerekir.',
        }
      }
      const now = new Date().toISOString()
      const version = state.organization.kvkkNoticeVersion
      const newConsents = [
        {
          id: makeId('con'),
          workOrderId: wo.id,
          consentType: 'damage_report' as const,
          documentVersion: version,
          accepted: true,
          acceptedByName: input.acceptedByName.trim(),
          acceptedAt: now,
        },
        {
          id: makeId('con'),
          workOrderId: wo.id,
          consentType: 'service_scope' as const,
          documentVersion: version,
          accepted: true,
          acceptedByName: input.acceptedByName.trim(),
          acceptedAt: now,
        },
        {
          id: makeId('con'),
          workOrderId: wo.id,
          consentType: 'kvkk_notice' as const,
          documentVersion: version,
          accepted: true,
          acceptedByName: input.acceptedByName.trim(),
          acceptedAt: now,
        },
      ]

      const updatedWo: WorkOrder = {
        ...wo,
        status: wo.status === 'awaiting_approval' || wo.status === 'intake' || wo.status === 'inspection' ? 'queued' : wo.status,
        updatedAt: now,
      }

      setState((prev) => ({
        ...prev,
        consents: [...newConsents, ...prev.consents],
        workOrders: prev.workOrders.map((w) => (w.id === wo.id ? updatedWo : w)),
        events: [
          {
            id: makeId('evt'),
            workOrderId: wo.id,
            eventType: 'approval_signed',
            fromStatus: wo.status,
            toStatus: updatedWo.status,
            actorName: input.acceptedByName.trim(),
            actorType: 'customer',
            publicSummary: 'Müşteri hasar tespit raporunu, hizmet kapsamını ve KVKK aydınlatmasını dijital olarak onayladı.',
            createdAt: now,
          },
          ...prev.events,
        ],
      }))

      return { ok: true, workOrder: updatedWo }
    },

    changeWorkOrderStatus: (workOrderId, nextStatus) => {
      const wo = state.workOrders.find((w) => w.id === workOrderId)
      if (!wo || wo.status === nextStatus) return null
      const now = new Date().toISOString()
      const prevStatus = wo.status

      setState((prev) => ({
        ...prev,
        workOrders: prev.workOrders.map((w) =>
          w.id === workOrderId
            ? {
                ...w,
                status: nextStatus,
                actualEndAt: nextStatus === 'delivered' ? now : w.actualEndAt,
                updatedAt: now,
              }
            : w,
        ),
        events: [
          {
            id: makeId('evt'),
            workOrderId,
            eventType: 'status_changed',
            fromStatus: prevStatus,
            toStatus: nextStatus,
            actorName: activeStaffName,
            actorType: 'staff',
            publicSummary: `İşlem aşaması güncellendi.`,
            createdAt: now,
          },
          ...prev.events,
        ],
      }))
      return prevStatus
    },

    advanceWorkOrderStage: (workOrderId) => {
      const wo = state.workOrders.find((w) => w.id === workOrderId)
      if (!wo) return null
      const idx = WORK_ORDER_PIPELINE.indexOf(wo.status)
      if (idx === -1 || idx >= WORK_ORDER_PIPELINE.length - 1) return null
      const next = WORK_ORDER_PIPELINE[idx + 1]!
      value.changeWorkOrderStatus(workOrderId, next)
      return { prev: wo.status, next }
    },

    addWorkOrderPhoto: (workOrderId, photo) => {
      const [created] = value.addWorkOrderPhotos(workOrderId, [photo])
      return created!
    },

    addWorkOrderPhotos: (workOrderId, photos) => {
      if (photos.length === 0) return []
      const wo = state.workOrders.find((w) => w.id === workOrderId)
      const now = new Date().toISOString()
      const assets: MediaAsset[] = photos.map((photo) => ({
        id: makeId('med'),
        workOrderId,
        vehicleId: wo?.vehicleId,
        category: photo.category,
        label: photo.label,
        visibility: photo.visibility,
        previewUrl: photo.previewUrl,
        capturedAtServer: now,
        uploadedByName: activeStaffName,
        isEvidenceLocked: photo.category.startsWith('intake_'),
        exifStripped: true,
        sizeKb: photo.sizeKb ?? 210,
      }))

      const customerVisibleCount = assets.filter(
        (a) => a.visibility === 'customer_tracking',
      ).length
      const addedStorageMb = Math.round(
        assets.reduce((acc, m) => acc + m.sizeKb, 0) / 1024,
      )

      const summary =
        assets.length === 1
          ? customerVisibleCount > 0
            ? `Yeni süreç fotoğrafı paylaşıldı: ${assets[0]!.label}`
            : `Atölye içi fotoğraf kaydı eklendi: ${assets[0]!.label}`
          : customerVisibleCount > 0
            ? `${assets.length} yeni süreç fotoğrafı eklendi (${customerVisibleCount} müşteri takibine açık).`
            : `${assets.length} atölye içi fotoğraf kaydı eklendi.`

      setState((prev) => ({
        ...prev,
        organization: {
          ...prev.organization,
          storageUsedMb: prev.organization.storageUsedMb + Math.max(1, addedStorageMb),
        },
        mediaAssets: [...assets, ...prev.mediaAssets],
        events: [
          {
            id: makeId('evt'),
            workOrderId,
            eventType: 'photo_added',
            actorName: activeStaffName,
            actorType: 'staff',
            publicSummary: summary,
            createdAt: now,
          },
          ...prev.events,
        ],
      }))
      return assets
    },

    togglePhotoCustomerVisibility: (mediaId) =>
      setState((prev) => ({
        ...prev,
        mediaAssets: prev.mediaAssets.map((m) =>
          m.id === mediaId
            ? {
                ...m,
                visibility:
                  m.visibility === 'customer_tracking' ? 'internal_only' : 'customer_tracking',
              }
            : m,
        ),
      })),

    addDamagePin: (pin) => {
      const created: DamagePin = {
        ...pin,
        id: makeId('pin'),
        createdAt: new Date().toISOString(),
      }
      setState((prev) => ({ ...prev, damagePins: [created, ...prev.damagePins] }))
      return created
    },

    updateWorkOrderInternalNotes: (workOrderId, notes) =>
      setState((prev) => ({
        ...prev,
        workOrders: prev.workOrders.map((w) =>
          w.id === workOrderId ? { ...w, internalNotes: notes, updatedAt: new Date().toISOString() } : w,
        ),
      })),

    moveWorkOrderBooking: (workOrderId, resourceId, startAt, endAt) => {
      if (new Date(endAt).getTime() <= new Date(startAt).getTime()) {
        return { ok: false, error: 'Bitiş zamanı başlangıç zamanından sonra olmalıdır.' }
      }
      const conflict = checkBayConflict({
        resourceId,
        startAt,
        endAt,
        ignoreWorkOrderId: workOrderId,
      })
      if (conflict.hasConflict) {
        return {
          ok: false,
          error: `Seçilen peronda zaman çakışması var (${conflict.conflictingTitle}). PostgreSQL btree_gist kuralı gereği çakışan rezervasyona izin verilmez.`,
        }
      }
      const now = new Date().toISOString()
      const bay = state.resources.find((r) => r.id === resourceId)
      const wo = state.workOrders.find((w) => w.id === workOrderId)
      const vehicle = state.vehicles.find((v) => v.id === wo?.vehicleId)

      setState((prev) => {
        const exists = prev.bookings.some((b) => b.workOrderId === workOrderId && b.status === 'active')
        const bookings = exists
          ? prev.bookings.map((b) =>
              b.workOrderId === workOrderId && b.status === 'active'
                ? { ...b, resourceId, startAt, endAt }
                : b,
            )
          : [
              ...prev.bookings,
              {
                id: makeId('bk'),
                resourceId,
                workOrderId,
                title: `${vehicle?.plateDisplay ?? 'Araç'} • ${wo?.serviceNamesSnapshot[0]?.slice(0, 20) ?? 'İş Emri'}`,
                status: 'active' as const,
                startAt,
                endAt,
              },
            ]

        return {
          ...prev,
          bookings,
          workOrders: prev.workOrders.map((w) =>
            w.id === workOrderId
              ? {
                  ...w,
                  resourceId,
                  scheduledStartAt: startAt,
                  estimatedEndAt: endAt,
                  updatedAt: now,
                }
              : w,
          ),
          events: [
            {
              id: makeId('evt'),
              workOrderId,
              eventType: 'bay_changed',
              actorName: activeStaffName,
              actorType: 'staff',
              publicSummary: `Uygulama peronu güncellendi (${bay?.name ?? 'Peron'}).`,
              createdAt: now,
            },
            ...prev.events,
          ],
        }
      })

      return { ok: true }
    },

    toggleLiveTrackingActive: (workOrderId) =>
      setState((prev) => ({
        ...prev,
        workOrders: prev.workOrders.map((w) =>
          w.id === workOrderId ? { ...w, trackingActive: !w.trackingActive } : w,
        ),
      })),

    regenerateTrackingToken: (workOrderId) => {
      const nextToken = makeToken('trk')
      setState((prev) => ({
        ...prev,
        workOrders: prev.workOrders.map((w) =>
          w.id === workOrderId ? { ...w, trackingToken: nextToken, trackingActive: true } : w,
        ),
      }))
      return nextToken
    },

    createAppointmentRequest: (input) => {
      const plateNorm = normalizePlate(input.guestPlate)
      const apt: AppointmentRequest = {
        id: makeId('apt'),
        source: input.source,
        status: 'pending_approval',
        guestName: input.guestName.trim(),
        guestPhone: input.guestPhone.trim(),
        guestPlateDisplay: formatPlateDisplay(plateNorm),
        guestPlateNormalized: plateNorm,
        guestVehicleBrand: input.guestVehicleBrand.trim(),
        guestVehicleModel: input.guestVehicleModel.trim(),
        requestedServiceIds: input.requestedServiceIds,
        requestedDate: input.requestedDate,
        requestedTimeSlot: input.requestedTimeSlot,
        customerNote: input.customerNote?.trim() || undefined,
        createdAt: new Date().toISOString(),
      }
      setState((prev) => ({ ...prev, appointments: [apt, ...prev.appointments] }))
      return apt
    },

    approveAppointment: (appointmentId, resourceId, startAt, endAt) => {
      const apt = state.appointments.find((a) => a.id === appointmentId)
      if (!apt) return { ok: false, error: 'Randevu talebi bulunamadı.' }
      const conflict = checkBayConflict({
        resourceId,
        startAt,
        endAt,
        ignoreAppointmentId: appointmentId,
      })
      if (conflict.hasConflict) {
        return {
          ok: false,
          error: `Peron seçilen aralıkta dolu (${conflict.conflictingTitle}). Başka bir peron veya saat seçiniz.`,
        }
      }

      const srvName =
        state.services.find((s) => s.id === apt.requestedServiceIds[0])?.name.slice(0, 20) ??
        'Randevu'

      setState((prev) => ({
        ...prev,
        appointments: prev.appointments.map((a) =>
          a.id === appointmentId
            ? {
                ...a,
                status: 'approved',
                approvedResourceId: resourceId,
                approvedStartAt: startAt,
                approvedEndAt: endAt,
              }
            : a,
        ),
        bookings: [
          ...prev.bookings,
          {
            id: makeId('bk'),
            resourceId,
            appointmentId,
            title: `${apt.guestPlateDisplay} • ${srvName} (Randevu)`,
            status: 'active',
            startAt,
            endAt,
          },
        ],
      }))
      return { ok: true }
    },

    rejectAppointment: (appointmentId, note) =>
      setState((prev) => ({
        ...prev,
        appointments: prev.appointments.map((a) =>
          a.id === appointmentId ? { ...a, status: 'rejected', internalNote: note } : a,
        ),
      })),

    completeDeliveryAndIssueWarranty: (workOrderId, input) => {
      const wo = state.workOrders.find((w) => w.id === workOrderId)
      if (!wo) return { ok: false, error: 'İş emri bulunamadı.' }
      const now = new Date()
      const nowIso = now.toISOString()
      const startDate = nowIso.slice(0, 10)
      const endDateObj = new Date(now)
      endDateObj.setMonth(endDateObj.getMonth() + Math.max(1, input.warrantyMonths))
      const endDate = endDateObj.toISOString().slice(0, 10)

      const warrantyId = makeId('war')
      const certCode = `APX-2026-${String(200 + state.warranties.length).padStart(4, '0')}`
      const warranty: WarrantyCertificate = {
        id: warrantyId,
        workOrderId: wo.id,
        vehicleId: wo.vehicleId,
        customerId: wo.customerId,
        certificateCode: certCode,
        token: makeToken('wrn'),
        appliedDate: startDate,
        warrantyStartDate: startDate,
        warrantyEndDate: endDate,
        productsUsed: input.productsUsed,
        studioWarrantyTerms: input.studioWarrantyTerms,
        manufacturerWarrantyNote: input.manufacturerWarrantyNote,
        careInstructions: input.careInstructions,
        nextMaintenanceDate: input.nextMaintenanceDate,
        beforePhotoId: input.beforePhotoId,
        afterPhotoId: input.afterPhotoId,
        issuedByName: activeStaffName,
        createdAt: nowIso,
      }

      const newReminder = {
        id: makeId('rem'),
        customerId: wo.customerId,
        vehicleId: wo.vehicleId,
        workOrderId: wo.id,
        warrantyId,
        reminderType: 'ceramic_maintenance' as const,
        title: `${wo.serviceNamesSnapshot[0]?.slice(0, 28) ?? 'Koruma'} Periyodik Bakım`,
        dueDate: input.nextMaintenanceDate,
        status: 'pending' as const,
        note: `Dijital garanti karnesi (${certCode}) tesliminde otomatik planlandı.`,
      }

      setState((prev) => ({
        ...prev,
        warranties: [warranty, ...prev.warranties],
        reminders: [newReminder, ...prev.reminders],
        workOrders: prev.workOrders.map((w) =>
          w.id === wo.id
            ? {
                ...w,
                status: 'delivered',
                actualEndAt: nowIso,
                warrantyId,
                trackingActive: !input.closeLiveTracking,
                updatedAt: nowIso,
              }
            : w,
        ),
        bookings: prev.bookings.map((b) =>
          b.workOrderId === wo.id ? { ...b, status: 'released' as const } : b,
        ),
        events: [
          {
            id: makeId('evt'),
            workOrderId: wo.id,
            eventType: 'warranty_issued',
            fromStatus: wo.status,
            toStatus: 'delivered',
            actorName: activeStaffName,
            actorType: 'staff',
            publicSummary: `Araç teslim edildi ve Dijital Garanti Karnesi (${certCode}) oluşturuldu.`,
            createdAt: nowIso,
          },
          ...prev.events,
        ],
      }))

      return { ok: true, warranty }
    },

    markReminderWhatsappOpened: (reminderId) =>
      setState((prev) => ({
        ...prev,
        reminders: prev.reminders.map((r) =>
          r.id === reminderId
            ? {
                ...r,
                status: r.status === 'sent_confirmed' ? 'sent_confirmed' : 'draft_opened',
                whatsappOpenedAt: new Date().toISOString(),
              }
            : r,
        ),
      })),

    markReminderSentConfirmed: (reminderId) =>
      setState((prev) => ({
        ...prev,
        reminders: prev.reminders.map((r) =>
          r.id === reminderId
            ? {
                ...r,
                status: 'sent_confirmed',
                sentConfirmedAt: new Date().toISOString(),
              }
            : r,
        ),
      })),

    snoozeReminder: (reminderId, days) =>
      setState((prev) => ({
        ...prev,
        reminders: prev.reminders.map((r) => {
          if (r.id !== reminderId) return r
          const next = new Date(`${r.dueDate}T00:00:00Z`)
          next.setUTCDate(next.getUTCDate() + days)
          return {
            ...r,
            status: 'snoozed',
            dueDate: next.toISOString().slice(0, 10),
          }
        }),
      })),

    resetDemoData: () => {
      const fresh = createInitialDemoState()
      setState(fresh)
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh))
      } catch {
        // ignore
      }
    },
  }

  return <DemoStoreContext.Provider value={value}>{children}</DemoStoreContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useDemoStore(): DemoStoreContextValue {
  const ctx = useContext(DemoStoreContext)
  if (!ctx) {
    throw new Error('useDemoStore must be used inside DemoStoreProvider')
  }
  return ctx
}
