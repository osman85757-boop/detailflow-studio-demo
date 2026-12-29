import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react'
import {
  CameraCaptureModal,
  type CapturedPhotoPayload,
} from '@/components/shared/CameraCaptureModal'
import { PhotoAnnotator } from '@/components/shared/PhotoAnnotator'
import { PlateBadge } from '@/components/shared/PlateBadge'
import { WhatsAppPreviewModal } from '@/components/shared/WhatsAppPreviewModal'
import { formatPlateDisplay, normalizePlate } from '@/core/plate/plateUtils'
import { formatCurrencyTRY } from '@/core/time/timeUtils'
import { cn } from '@/core/utils/cn'
import { whatsappTemplates } from '@/core/whatsapp/whatsappUtils'
import type { DefectType, MediaCategory, WorkOrder } from '@/data/contracts/types'
import { DEMO_IMAGES } from '@/data/mock/seedData'
import { useDemoStore } from '@/data/mock/DemoStoreContext'

interface DraftPhoto {
  id: string
  label: string
  category: MediaCategory
  previewUrl: string
  sizeKb: number
}

interface DraftPin {
  id: string
  mediaAssetId: string
  defectType: DefectType
  zoneLabel: string
  posX: number
  posY: number
  note: string
}

const ANGLE_PRESETS: { label: string; category: MediaCategory; sampleUrl: string }[] = [
  { label: 'Ön Çapraz', category: 'intake_exterior', sampleUrl: DEMO_IMAGES.bmwFront },
  { label: 'Sağ Yan & Çamurluk', category: 'intake_damage', sampleUrl: DEMO_IMAGES.bmwSideDetail },
  { label: 'Uygulama Öncesi Detay', category: 'before', sampleUrl: DEMO_IMAGES.bmwSideDetail },
  { label: 'Kilometre & İç Mekan', category: 'intake_odometer', sampleUrl: DEMO_IMAGES.bmwFront },
]

export function IntakeWizardPage() {
  const {
    state,
    createCustomer,
    createVehicle,
    transferVehicleOwnership,
    checkBayConflict,
    createWorkOrderFromIntake,
  } = useDemoStore()
  const [searchParams] = useSearchParams()

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
  const [plateInput, setPlateInput] = useState(searchParams.get('plate') ?? '')
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null)
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null)

  // Quick new vehicle / customer forms
  const [showNewVehicleForm, setShowNewVehicleForm] = useState(false)
  const [newBrand, setNewBrand] = useState('')
  const [newModel, setNewModel] = useState('')
  const [newColor, setNewColor] = useState('')
  const [newYear, setNewYear] = useState('2025')
  const [showNewCustomerForm, setShowNewCustomerForm] = useState(false)
  const [newCustName, setNewCustName] = useState('')
  const [newCustPhone, setNewCustPhone] = useState('')

  // Step 2: Service, KM & Bay
  const [odometerKm, setOdometerKm] = useState('14250')
  const [fuelLevel, setFuelLevel] = useState('%50')
  const [belongingsNote, setBelongingsNote] = useState('Araçta kişisel eşya bırakılmadı.')
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(['srv-ceramic'])
  const [resourceId, setResourceId] = useState('bay-prep')
  const [assignedStaffId, setAssignedStaffId] = useState(state.staff[2]?.id ?? 'staff-3')
  const [startDate, setStartDate] = useState('2026-12-30')
  const [startTime, setStartTime] = useState('09:30')
  const [durationDays, setDurationDays] = useState(1)
  const [internalNotes, setInternalNotes] = useState('')
  const [sourceAppointmentId, setSourceAppointmentId] = useState<string | undefined>(undefined)

  // Step 3: Photos & Damage Pins
  const [photos, setPhotos] = useState<DraftPhoto[]>([])
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null)
  const [pins, setPins] = useState<DraftPin[]>([])
  const [cameraModalOpen, setCameraModalOpen] = useState(false)
  const [cameraDefaultLabel, setCameraDefaultLabel] = useState('Ön Çapraz')
  const [cameraDefaultCategory, setCameraDefaultCategory] =
    useState<MediaCategory>('intake_exterior')

  // Step 4: Created Work Order & WhatsApp
  const [createdWorkOrder, setCreatedWorkOrder] = useState<WorkOrder | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [waModalOpen, setWaModalOpen] = useState(false)

  // Pre-fill from ?plate= or ?appointmentId=
  useEffect(() => {
    const aptId = searchParams.get('appointmentId')
    if (aptId) {
      const apt = state.appointments.find((a) => a.id === aptId)
      if (apt) {
        setSourceAppointmentId(apt.id)
        setPlateInput(apt.guestPlateDisplay)
        setSelectedServiceIds(apt.requestedServiceIds.length ? apt.requestedServiceIds : ['srv-ceramic'])
        if (apt.approvedResourceId) setResourceId(apt.approvedResourceId)
        setStartDate(apt.requestedDate)
        setStartTime(apt.requestedTimeSlot)
        const existingVehicle = state.vehicles.find(
          (v) => v.plateNormalized === apt.guestPlateNormalized,
        )
        if (existingVehicle) {
          setSelectedVehicleId(existingVehicle.id)
          setSelectedCustomerId(existingVehicle.currentCustomerId)
        } else {
          setShowNewVehicleForm(true)
          setNewBrand(apt.guestVehicleBrand)
          setNewModel(apt.guestVehicleModel)
          setShowNewCustomerForm(true)
          setNewCustName(apt.guestName)
          setNewCustPhone(apt.guestPhone)
        }
      }
      return
    }

    const plateParam = searchParams.get('plate')
    if (plateParam) {
      const norm = normalizePlate(plateParam)
      const match = state.vehicles.find((v) => v.plateNormalized === norm)
      if (match) {
        setPlateInput(match.plateDisplay)
        setSelectedVehicleId(match.id)
        setSelectedCustomerId(match.currentCustomerId)
      }
    }
  }, [searchParams, state.appointments, state.vehicles])

  const normalizedPlateQuery = normalizePlate(plateInput)
  const matchingVehicles = useMemo(() => {
    if (!normalizedPlateQuery) return state.vehicles.slice(0, 5)
    return state.vehicles.filter((v) => v.plateNormalized.includes(normalizedPlateQuery))
  }, [state.vehicles, normalizedPlateQuery])

  const selectedVehicle = state.vehicles.find((v) => v.id === selectedVehicleId) ?? null
  const selectedCustomer = state.customers.find((c) => c.id === selectedCustomerId) ?? null

  const scheduledStartIso = `${startDate}T${startTime}:00+03:00`
  const estimatedEndIso = useMemo(() => {
    const start = new Date(scheduledStartIso)
    if (Number.isNaN(start.getTime())) return new Date().toISOString()
    const end = new Date(start)
    end.setHours(end.getHours() + Math.max(4, durationDays * 8))
    return end.toISOString()
  }, [scheduledStartIso, durationDays])

  const bayConflict = useMemo(
    () =>
      checkBayConflict({
        resourceId,
        startAt: new Date(scheduledStartIso).toISOString(),
        endAt: estimatedEndIso,
        ignoreAppointmentId: sourceAppointmentId,
      }),
    [checkBayConflict, resourceId, scheduledStartIso, estimatedEndIso, sourceAppointmentId],
  )

  const estimatedTotalPrice = useMemo(
    () =>
      state.services
        .filter((s) => selectedServiceIds.includes(s.id))
        .reduce((sum, s) => sum + (s.basePrice ?? 0), 0),
    [state.services, selectedServiceIds],
  )

  const handleCreateCustomerAndVehicle = () => {
    setErrorMessage(null)
    let customerId = selectedCustomerId
    if (showNewCustomerForm || !customerId) {
      if (!newCustName.trim() || !newCustPhone.trim()) {
        setErrorMessage('Lütfen müşteri adı soyadı ve telefon numarasını giriniz.')
        return
      }
      const createdCust = createCustomer({
        fullName: newCustName,
        phone: newCustPhone,
      })
      customerId = createdCust.id
      setSelectedCustomerId(customerId)
      setShowNewCustomerForm(false)
    }

    if (!normalizedPlateQuery || !newBrand.trim() || !newModel.trim()) {
      setErrorMessage('Plaka, marka ve model alanları zorunludur.')
      return
    }

    const res = createVehicle({
      plate: plateInput,
      brand: newBrand,
      model: newModel,
      color: newColor,
      modelYear: Number(newYear) || undefined,
      customerId,
    })

    if (!res.ok) {
      setErrorMessage(res.error)
      return
    }
    setSelectedVehicleId(res.vehicle.id)
    setShowNewVehicleForm(false)
  }

  const handleAddDraftPhotos = (payloads: CapturedPhotoPayload[]) => {
    if (payloads.length === 0) return
    const batch: DraftPhoto[] = payloads.map((payload, idx) => ({
      id: `draft-med-${Date.now().toString(36)}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      label: payload.label,
      category: cameraDefaultCategory,
      previewUrl: payload.previewUrl,
      sizeKb: payload.sizeKb,
    }))
    setPhotos((prev) => [...prev, ...batch])
    setActivePhotoId(batch[batch.length - 1]!.id)
  }

  const handleQuickAddPresetPhoto = (preset: (typeof ANGLE_PRESETS)[number]) => {
    const newPhoto: DraftPhoto = {
      id: `draft-med-${Math.random().toString(36).slice(2, 8)}`,
      label: preset.label,
      category: preset.category,
      previewUrl: preset.sampleUrl,
      sizeKb: 220,
    }
    setPhotos((prev) => [...prev, newPhoto])
    setActivePhotoId(newPhoto.id)
  }

  const handleSubmitIntake = () => {
    setErrorMessage(null)
    if (!selectedVehicle || !selectedCustomer) {
      setErrorMessage('Araç ve müşteri seçimi eksik.')
      return
    }
    if (selectedServiceIds.length === 0) {
      setErrorMessage('En az bir detailing hizmeti seçmelisiniz.')
      return
    }
    if (photos.length === 0) {
      setErrorMessage('Kanıt güvenliği için en az 1 kabul fotoğrafı eklemelisiniz.')
      return
    }

    const result = createWorkOrderFromIntake({
      vehicleId: selectedVehicle.id,
      customerId: selectedCustomer.id,
      serviceIds: selectedServiceIds,
      resourceId,
      assignedStaffId,
      odometerKm: Math.max(0, Number(odometerKm) || 0),
      fuelLevel,
      belongingsNote,
      scheduledStartAt: new Date(scheduledStartIso).toISOString(),
      estimatedEndAt: estimatedEndIso,
      agreedPrice: estimatedTotalPrice || undefined,
      internalNotes,
      photos: photos.map((p) => ({
        ...p,
        visibility: 'customer_approval',
      })),
      damagePins: pins.map((pin) => ({
        mediaAssetId: pin.mediaAssetId,
        defectType: pin.defectType,
        zoneLabel: pin.zoneLabel,
        posX: pin.posX,
        posY: pin.posY,
        note: pin.note,
      })),
      sourceAppointmentId,
    })

    if (!result.ok) {
      setErrorMessage(result.error)
      return
    }

    setCreatedWorkOrder(result.workOrder)
    setStep(4)
  }

  const activePhoto = photos.find((p) => p.id === activePhotoId) ?? photos[0] ?? null

  const approvalUrl = createdWorkOrder
    ? `${window.location.origin}/a/${createdWorkOrder.approvalToken}`
    : ''

  return (
    <div className="space-y-4">
      {/* Header & Step Progress */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">Fotoğraflı Araç Kabul</h1>
            <p className="text-xs text-slate-400">
              2 dakikada plaka, fotoğraf, hasar işaretleme ve dijital müşteri onayı.
            </p>
          </div>
          <span className="rounded-xl border border-amber-500/30 bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-300">
            Adım {step} / 4
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {[
            { n: 1, label: 'Plaka & Araç' },
            { n: 2, label: 'Hizmet & Peron' },
            { n: 3, label: 'Foto & Hasar' },
            { n: 4, label: 'Onay & Kayıt' },
          ].map((s) => (
            <div key={s.n} className="space-y-1">
              <div
                className={cn(
                  'h-1.5 rounded-full transition-colors',
                  step >= s.n ? 'bg-amber-500' : 'bg-[#2A303C]',
                )}
              />
              <p
                className={cn(
                  'truncate text-[10px] font-semibold',
                  step === s.n ? 'text-amber-300' : 'text-slate-500',
                )}
              >
                {s.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {errorMessage && (
        <div className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/15 p-3 text-xs text-red-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* STEP 1: Plate, Vehicle & Customer */}
      {step === 1 && (
        <section className="space-y-4 rounded-2xl border border-[#2A303C] bg-[#171A21] p-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Plaka Ara veya Yeni Plaka Gir (ör. 34 BMW 320)
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={plateInput}
                onChange={(e) => {
                  setPlateInput(e.target.value)
                  setErrorMessage(null)
                }}
                placeholder="34 BMW 320"
                className="min-h-13 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] pr-4 pl-10 font-mono text-base font-bold tracking-wider text-white uppercase placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
              />
            </div>
            {normalizedPlateQuery && (
              <p className="mt-1.5 text-[11px] text-slate-400">
                Normalize plaka: <span className="font-mono text-amber-300">{normalizedPlateQuery}</span>{' '}
                → Gösterim: <span className="font-mono text-white">{formatPlateDisplay(plateInput)}</span>
              </p>
            )}
          </div>

          {/* Matching Vehicles List */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-400">Kayıtlı Araçlar</p>
            {matchingVehicles.map((v) => {
              const owner = state.customers.find((c) => c.id === v.currentCustomerId)
              const isSelected = selectedVehicleId === v.id
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setSelectedVehicleId(v.id)
                    setSelectedCustomerId(v.currentCustomerId)
                    setPlateInput(v.plateDisplay)
                    setShowNewVehicleForm(false)
                  }}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition',
                    isSelected
                      ? 'border-amber-400 bg-amber-500/15'
                      : 'border-[#2A303C] bg-[#0F1115] hover:border-slate-500',
                  )}
                >
                  <div className="space-y-1">
                    <PlateBadge plate={v.plateDisplay} size="sm" />
                    <p className="text-sm font-bold text-white">
                      {v.brand} {v.model} {v.color ? `• ${v.color}` : ''}
                    </p>
                    <p className="text-xs text-slate-400">
                      Müşteri: {owner?.fullName} ({owner?.phone})
                    </p>
                  </div>
                  {isSelected && (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-500 text-slate-950">
                      <Check className="h-4 w-4 stroke-[3]" />
                    </span>
                  )}
                </button>
              )
            })}

            <button
              type="button"
              onClick={() => {
                setShowNewVehicleForm((v) => !v)
                setSelectedVehicleId(null)
              }}
              className="touch-target flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-amber-500/50 bg-amber-500/5 px-4 py-3 text-xs font-bold text-amber-300 hover:bg-amber-500/10"
            >
              <Plus className="h-4 w-4" /> Yeni Araç & Müşteri Oluştur
            </button>
          </div>

          {/* Inline New Vehicle & Customer Form */}
          {showNewVehicleForm && (
            <div className="space-y-3 rounded-xl border border-amber-500/35 bg-[#0F1115] p-3.5">
              <p className="text-xs font-bold text-amber-300">Hızlı Araç Kaydı</p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  value={newBrand}
                  onChange={(e) => setNewBrand(e.target.value)}
                  placeholder="Marka (ör. BMW)"
                  className="min-h-11 rounded-xl border border-[#2A303C] bg-[#171A21] px-3 text-sm text-white"
                />
                <input
                  type="text"
                  value={newModel}
                  onChange={(e) => setNewModel(e.target.value)}
                  placeholder="Model (ör. 320i M Sport)"
                  className="min-h-11 rounded-xl border border-[#2A303C] bg-[#171A21] px-3 text-sm text-white"
                />
                <input
                  type="text"
                  value={newColor}
                  onChange={(e) => setNewColor(e.target.value)}
                  placeholder="Renk (ör. Safir Siyah)"
                  className="min-h-11 rounded-xl border border-[#2A303C] bg-[#171A21] px-3 text-sm text-white"
                />
                <input
                  type="number"
                  value={newYear}
                  onChange={(e) => setNewYear(e.target.value)}
                  placeholder="Model Yılı"
                  className="min-h-11 rounded-xl border border-[#2A303C] bg-[#171A21] px-3 text-sm text-white"
                />
              </div>

              <div className="space-y-2 border-t border-[#2A303C] pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300">Araç Sahibi / Müşteri</span>
                  <button
                    type="button"
                    onClick={() => setShowNewCustomerForm((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    {showNewCustomerForm ? 'Kayıtlı Müşteriden Seç' : 'Yeni Müşteri Ekle'}
                  </button>
                </div>

                {showNewCustomerForm ? (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={newCustName}
                      onChange={(e) => setNewCustName(e.target.value)}
                      placeholder="Ad Soyad"
                      className="min-h-11 rounded-xl border border-[#2A303C] bg-[#171A21] px-3 text-sm text-white"
                    />
                    <input
                      type="tel"
                      value={newCustPhone}
                      onChange={(e) => setNewCustPhone(e.target.value)}
                      placeholder="Telefon (05XX ...)"
                      className="min-h-11 rounded-xl border border-[#2A303C] bg-[#171A21] px-3 text-sm text-white"
                    />
                  </div>
                ) : (
                  <select
                    value={selectedCustomerId ?? ''}
                    onChange={(e) => setSelectedCustomerId(e.target.value || null)}
                    className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#171A21] px-3 text-sm text-white"
                  >
                    <option value="">Kayıtlı müşteri seçin...</option>
                    {state.customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName} — {c.phone}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <button
                type="button"
                onClick={handleCreateCustomerAndVehicle}
                className="touch-target w-full rounded-xl bg-amber-500 text-sm font-bold text-slate-950"
              >
                Aracı Kaydet ve Seç
              </button>
            </div>
          )}

          {/* Selected vehicle ownership option */}
          {selectedVehicle && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  Seçili Araç: <strong>{selectedVehicle.plateDisplay}</strong> ({selectedVehicle.brand}{' '}
                  {selectedVehicle.model}) • Müşteri: <strong>{selectedCustomer?.fullName}</strong>
                </span>
                <select
                  aria-label="Araç sahibi değiştir"
                  value={selectedCustomerId ?? ''}
                  onChange={(e) => {
                    const nextCust = e.target.value
                    setSelectedCustomerId(nextCust)
                    transferVehicleOwnership(selectedVehicle.id, nextCust)
                  }}
                  className="rounded-lg border border-emerald-500/40 bg-[#0F1115] px-2 py-1 text-[11px] text-white"
                >
                  {state.customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      Sahip: {c.fullName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={!selectedVehicle || !selectedCustomer}
            onClick={() => setStep(2)}
            className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3.5 text-sm font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Devam Et: Hizmet & Peron Seç <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      )}

      {/* STEP 2: KM, Services & Bay */}
      {step === 2 && (
        <section className="space-y-4 rounded-2xl border border-[#2A303C] bg-[#171A21] p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Kilometre (KM) *
              </label>
              <input
                type="number"
                value={odometerKm}
                onChange={(e) => setOdometerKm(e.target.value)}
                className="min-h-12 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3.5 font-mono text-base font-bold text-white focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Yakıt Seviyesi (Opsiyonel)
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {['%25', '%50', '%75', '%100'].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setFuelLevel(lvl)}
                    className={cn(
                      'min-h-12 rounded-xl border text-xs font-bold',
                      fuelLevel === lvl
                        ? 'border-amber-400 bg-amber-500 text-slate-950'
                        : 'border-[#2A303C] bg-[#0F1115] text-slate-300',
                    )}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Uygulanacak Hizmetler *
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {state.services
                .filter((s) => s.isActive)
                .map((srv) => {
                  const active = selectedServiceIds.includes(srv.id)
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() =>
                        setSelectedServiceIds((prev) =>
                          prev.includes(srv.id)
                            ? prev.filter((id) => id !== srv.id)
                            : [...prev, srv.id],
                        )
                      }
                      className={cn(
                        'flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition',
                        active
                          ? 'border-amber-400 bg-amber-500/15'
                          : 'border-[#2A303C] bg-[#0F1115] hover:border-slate-500',
                      )}
                    >
                      <div>
                        <p className="text-xs font-bold text-white">{srv.name}</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {srv.durationLabel} • {formatCurrencyTRY(srv.basePrice)}
                        </p>
                      </div>
                      <span
                        className={cn(
                          'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border',
                          active
                            ? 'border-amber-400 bg-amber-500 text-slate-950'
                            : 'border-slate-600',
                        )}
                      >
                        {active && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>
                    </button>
                  )
                })}
            </div>
          </div>

          {/* Bay & Multi-day Scheduling */}
          <div className="space-y-3 rounded-xl border border-[#2A303C] bg-[#0F1115] p-3.5">
            <p className="text-xs font-bold text-white">Peron ve Süre Planlaması</p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Uygulama Peronu</label>
                <select
                  value={resourceId}
                  onChange={(e) => setResourceId(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#171A21] px-3 text-sm text-white"
                >
                  {state.resources
                    .filter((r) => r.isActive)
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Atanan Usta</label>
                <select
                  value={assignedStaffId}
                  onChange={(e) => setAssignedStaffId(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#171A21] px-3 text-sm text-white"
                >
                  {state.staff.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Başlangıç Tarihi</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#171A21] px-3 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">Saat</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#171A21] px-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">Gün Sayısı</label>
                  <select
                    value={durationDays}
                    onChange={(e) => setDurationDays(Number(e.target.value))}
                    className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#171A21] px-2.5 text-sm text-white"
                  >
                    <option value={1}>1 Gün</option>
                    <option value={2}>2 Gün</option>
                    <option value={3}>3 Gün (PPF)</option>
                    <option value={4}>4 Gün</option>
                  </select>
                </div>
              </div>
            </div>

            {bayConflict.hasConflict ? (
              <div className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/15 p-3 text-xs text-red-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <span>
                  Peron çakışması: Seçilen aralıkta <strong>{bayConflict.conflictingTitle}</strong>{' '}
                  bulunuyor. Lütfen boş bir peron veya tarih seçin.
                </span>
              </div>
            ) : (
              <p className="text-[11px] font-medium text-emerald-400">
                ✓ Seçilen peron ve tarih aralığı müsait. Tahmini toplam: {formatCurrencyTRY(estimatedTotalPrice)}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Araç İçi Eşya Notu
              </label>
              <input
                type="text"
                value={belongingsNote}
                onChange={(e) => setBelongingsNote(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                İç Personel Notu (Müşteriye Görünmez)
              </label>
              <input
                type="text"
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                placeholder="Ör. Kaput kenarı ekstra temizlenecek"
                className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white placeholder:text-slate-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="touch-target flex items-center justify-center gap-2 rounded-xl border border-[#2A303C] bg-[#1F242E] text-sm font-semibold text-white"
            >
              <ArrowLeft className="h-4 w-4" /> Geri
            </button>
            <button
              type="button"
              disabled={bayConflict.hasConflict || selectedServiceIds.length === 0}
              onClick={() => setStep(3)}
              className="touch-target flex items-center justify-center gap-2 rounded-xl bg-amber-500 text-sm font-bold text-slate-950 disabled:opacity-40"
            >
              Fotoğraf & Hasar <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* STEP 3: Photos & Damage Marking */}
      {step === 3 && (
        <section className="space-y-4 rounded-2xl border border-[#2A303C] bg-[#171A21] p-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-white">
                Kabul Fotoğrafları & Hasar İşaretleme ({photos.length})
              </h2>
              <p className="text-xs text-slate-400">
                Galeriden toplu seçin veya canlı kamerayla art arda çekin; ardından fotoğraf üstüne dokunarak hasar işaretleyin.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setCameraDefaultLabel('Araç Kabul Fotoğrafı')
                setCameraDefaultCategory('intake_exterior')
                setCameraModalOpen(true)
              }}
              className="touch-target flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400"
            >
              <Camera className="h-5 w-5" /> Kamera / Fotoğraf Ekle
            </button>
          </div>

          {/* Quick Studio Preset Buttons */}
          <div>
            <p className="mb-2 text-[11px] font-semibold text-slate-400">
              Hızlı Açı Rehberi (Tek dokunuşla örnek stüdyo fotoğrafı ekle):
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {ANGLE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handleQuickAddPresetPhoto(preset)}
                  className="min-h-11 rounded-xl border border-[#2A303C] bg-[#0F1115] px-2.5 py-2 text-xs font-semibold text-slate-200 hover:border-amber-500"
                >
                  + {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Photo Thumbnails */}
          {photos.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {photos.map((photo) => {
                const count = pins.filter((p) => p.mediaAssetId === photo.id).length
                return (
                  <div
                    key={photo.id}
                    className={cn(
                      'relative w-28 shrink-0 overflow-hidden rounded-xl border transition',
                      activePhoto?.id === photo.id
                        ? 'border-amber-400 ring-2 ring-amber-400/30'
                        : 'border-[#2A303C]',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setActivePhotoId(photo.id)}
                      className="block w-full text-left"
                    >
                      <img
                        src={photo.previewUrl}
                        alt={photo.label}
                        className="aspect-[16/10] w-full object-cover"
                      />
                      <div className="bg-[#0F1115] px-2 py-1">
                        <p className="truncate text-[10px] font-semibold text-white">{photo.label}</p>
                        <p className="text-[10px] text-amber-400">{count} hasar işareti</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPhotos((prev) => prev.filter((p) => p.id !== photo.id))
                        setPins((prev) => prev.filter((pin) => pin.mediaAssetId !== photo.id))
                      }}
                      className="absolute top-1 right-1 rounded-md bg-black/70 p-1 text-red-400 hover:bg-red-500 hover:text-white"
                      aria-label="Fotoğrafı kaldır"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                )
              })}
            </div>
          )}

          {/* Active Photo Annotator */}
          {activePhoto ? (
            <div className="rounded-xl border border-[#2A303C] bg-[#0F1115] p-3">
              <PhotoAnnotator
                imageUrl={activePhoto.previewUrl}
                imageLabel={activePhoto.label}
                pins={pins.filter((p) => p.mediaAssetId === activePhoto.id)}
                editable
                onAddPin={(pin) =>
                  setPins((prev) => [
                    ...prev,
                    {
                      ...pin,
                      id: `draft-pin-${Math.random().toString(36).slice(2, 7)}`,
                      mediaAssetId: activePhoto.id,
                    },
                  ])
                }
                onRemovePin={(pinId) =>
                  setPins((prev) => prev.filter((p) => p.id !== pinId))
                }
              />
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#2A303C] bg-[#0F1115] p-8 text-center">
              <Camera className="mx-auto h-8 w-8 text-amber-400" />
              <p className="mt-2 text-sm font-semibold text-white">Henüz kabul fotoğrafı eklenmedi</p>
              <p className="mt-1 text-xs text-slate-400">
                Yukarıdaki büyük kamera butonundan fotoğraf çekebilir veya hızlı açı rehberinden örnek fotoğraf ekleyebilirsiniz.
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="touch-target flex items-center justify-center gap-2 rounded-xl border border-[#2A303C] bg-[#1F242E] text-sm font-semibold text-white"
            >
              <ArrowLeft className="h-4 w-4" /> Geri
            </button>
            <button
              type="button"
              disabled={photos.length === 0}
              onClick={handleSubmitIntake}
              className="touch-target flex items-center justify-center gap-2 rounded-xl bg-emerald-500 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-40"
            >
              <CheckCircle2 className="h-4 w-4" /> Kabulü Tamamla & İş Emri Aç
            </button>
          </div>
        </section>
      )}

      {/* STEP 4: Created Success & Customer Digital Approval Handoff */}
      {step === 4 && createdWorkOrder && selectedVehicle && selectedCustomer && (
        <section className="space-y-4 rounded-2xl border border-emerald-500/40 bg-[#171A21] p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-white">
                İş Emri Oluşturuldu ({createdWorkOrder.workOrderNumber})
              </h2>
              <p className="mt-0.5 text-xs text-slate-300">
                <strong>{selectedVehicle.plateDisplay}</strong> ({selectedVehicle.brand}{' '}
                {selectedVehicle.model}) perona yerleştirildi ve <strong>Müşteri Onayı Bekliyor</strong>{' '}
                aşamasında iş tahtasına eklendi.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Link
              to={`/a/${createdWorkOrder.approvalToken}`}
              className="touch-target flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
            >
              Müşteri Kabul Onay Ekranını Aç <ExternalLink className="h-4 w-4" />
            </Link>

            <button
              type="button"
              onClick={() => setWaModalOpen(true)}
              className="touch-target flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
            >
              <MessageCircle className="h-4 w-4" /> WhatsApp ile Onay Linki Hazırla
            </button>

            <Link
              to={`/app/work-orders/${createdWorkOrder.id}`}
              className="touch-target flex items-center justify-center rounded-xl border border-[#2A303C] bg-[#0F1115] px-4 py-3 text-sm font-semibold text-white hover:border-slate-500"
            >
              İş Emri Detayına Git
            </Link>

            <Link
              to="/app/board"
              className="touch-target flex items-center justify-center rounded-xl border border-[#2A303C] bg-[#0F1115] px-4 py-3 text-sm font-semibold text-slate-200 hover:border-amber-500/50"
            >
              Günlük İş Tahtasında Gör
            </Link>
          </div>
        </section>
      )}

      <CameraCaptureModal
        open={cameraModalOpen}
        defaultLabel={cameraDefaultLabel}
        onClose={() => setCameraModalOpen(false)}
        onPhotosReady={handleAddDraftPhotos}
      />

      {createdWorkOrder && selectedCustomer && selectedVehicle && (
        <WhatsAppPreviewModal
          open={waModalOpen}
          customerName={selectedCustomer.fullName}
          phone={selectedCustomer.phone}
          message={whatsappTemplates.intakeApproval({
            customerName: selectedCustomer.fullName,
            plate: selectedVehicle.plateDisplay,
            vehicleLabel: `${selectedVehicle.brand} ${selectedVehicle.model}`,
            studioName: state.organization.name,
            approvalUrl,
          })}
          onClose={() => setWaModalOpen(false)}
        />
      )}
    </div>
  )
}
