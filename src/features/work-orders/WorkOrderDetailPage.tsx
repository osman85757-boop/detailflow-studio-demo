import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react'
import { CameraCaptureModal } from '@/components/shared/CameraCaptureModal'
import { PhotoAnnotator } from '@/components/shared/PhotoAnnotator'
import { PlateBadge } from '@/components/shared/PlateBadge'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { WhatsAppPreviewModal } from '@/components/shared/WhatsAppPreviewModal'
import { canIssueWarranty } from '@/core/security/roles'
import { addDaysISO, formatCurrencyTRY, formatDateTimeTR } from '@/core/time/timeUtils'
import { whatsappTemplates } from '@/core/whatsapp/whatsappUtils'
import {
  WORK_ORDER_PIPELINE,
  WORK_ORDER_STATUS_META,
  type WorkOrderStatus,
} from '@/data/contracts/types'
import { useDemoStore } from '@/data/mock/DemoStoreContext'

export function WorkOrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const {
    state,
    advanceWorkOrderStage,
    changeWorkOrderStatus,
    addWorkOrderPhotos,
    togglePhotoCustomerVisibility,
    addDamagePin,
    updateWorkOrderInternalNotes,
    toggleLiveTrackingActive,
    regenerateTrackingToken,
    completeDeliveryAndIssueWarranty,
  } = useDemoStore()

  const workOrder = state.workOrders.find((w) => w.id === id)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [newPhotoVisibleToCustomer, setNewPhotoVisibleToCustomer] = useState(true)
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null)
  const [notesDraft, setNotesDraft] = useState(workOrder?.internalNotes ?? '')
  const [notesSaved, setNotesSaved] = useState(false)
  const [waType, setWaType] = useState<'tracking' | 'approval' | 'ready' | 'warranty' | null>(null)

  // Delivery & Warranty Modal
  const [deliveryModalOpen, setDeliveryModalOpen] = useState(searchParams.get('deliver') === '1')
  const [productBrand, setProductBrand] = useState('Gtechniq / XPEL')
  const [productName, setProductName] = useState('Crystal Serum Ultra 9H + EXO v5')
  const [productArea, setProductArea] = useState('Tüm Boyalı Yüzeyler')
  const [warrantyMonths, setWarrantyMonths] = useState(36)
  const [nextMaintenanceDate, setNextMaintenanceDate] = useState(
    addDaysISO(new Date().toISOString(), 180).slice(0, 10),
  )
  const [closeLiveTracking, setCloseLiveTracking] = useState(true)

  if (!workOrder) {
    return (
      <div className="rounded-2xl border border-[#2A303C] bg-[#171A21] p-8 text-center space-y-3">
        <p className="text-base font-bold text-white">İş emri bulunamadı.</p>
        <Link
          to="/app/board"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-500 px-4 text-sm font-bold text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" /> İş Tahtasına Dön
        </Link>
      </div>
    )
  }

  const vehicle = state.vehicles.find((v) => v.id === workOrder.vehicleId)
  const customer = state.customers.find((c) => c.id === workOrder.customerId)
  const bay = state.resources.find((r) => r.id === workOrder.resourceId)
  const staff = state.staff.find((s) => s.id === workOrder.assignedStaffId)
  const photos = state.mediaAssets.filter((m) => m.workOrderId === workOrder.id)
  const events = state.events.filter((e) => e.workOrderId === workOrder.id)
  const consents = state.consents.filter((c) => c.workOrderId === workOrder.id)
  const warranty = state.warranties.find((w) => w.workOrderId === workOrder.id)
  const activePhoto = photos.find((p) => p.id === selectedMediaId) ?? photos[0] ?? null
  const meta = WORK_ORDER_STATUS_META[workOrder.status]

  const isApprovedByCustomer =
    consents.some((c) => c.consentType === 'damage_report' && c.accepted) &&
    consents.some((c) => c.consentType === 'service_scope' && c.accepted) &&
    consents.some((c) => c.consentType === 'kvkk_notice' && c.accepted)

  const handleIssueWarranty = () => {
    const beforePhoto = photos[photos.length - 1]
    const afterPhoto = photos[0]
    const res = completeDeliveryAndIssueWarranty(workOrder.id, {
      productsUsed: [
        {
          brand: productBrand.trim() || 'Apex Sertifikalı Ürün',
          productName: productName.trim() || workOrder.serviceNamesSnapshot[0] || 'Koruma Uygulaması',
          area: productArea.trim() || 'Tüm Araç',
        },
      ],
      warrantyMonths,
      studioWarrantyTerms: state.organization.defaultWarrantyTerms,
      manufacturerWarrantyNote: state.organization.manufacturerWarrantyDisclaimer,
      careInstructions: [
        'İlk 7 gün aracı yıkamayınız ve kimyasal temasından koruyunuz.',
        'pH nötr şampuan ve mikrofiber eldiven ile çift kova yıkama yapınız.',
        'Otomatik fırçalı yıkama makinelerinden uzak durunuz.',
        'Periyodik bakım tarihinde stüdyomuza kontrol randevusu alınız.',
      ],
      nextMaintenanceDate,
      beforePhotoId: beforePhoto?.id,
      afterPhotoId: afterPhoto?.id,
      closeLiveTracking,
    })

    if (res.ok) {
      setDeliveryModalOpen(false)
      navigate(`/w/${res.warranty.token}`)
    }
  }

  const buildWaMessage = () => {
    const vLabel = `${vehicle?.brand ?? ''} ${vehicle?.model ?? ''}`.trim()
    const plate = vehicle?.plateDisplay ?? ''
    const cName = customer?.fullName ?? 'Değerli Müşterimiz'
    if (waType === 'approval') {
      return whatsappTemplates.intakeApproval({
        customerName: cName,
        plate,
        vehicleLabel: vLabel,
        studioName: state.organization.name,
        approvalUrl: `${window.location.origin}/a/${workOrder.approvalToken}`,
      })
    }
    if (waType === 'ready') {
      return whatsappTemplates.readyForDelivery({
        customerName: cName,
        plate,
        vehicleLabel: vLabel,
        studioName: state.organization.name,
      })
    }
    if (waType === 'warranty' && warranty) {
      return whatsappTemplates.warrantyCertificate({
        customerName: cName,
        plate,
        vehicleLabel: vLabel,
        studioName: state.organization.name,
        warrantyUrl: `${window.location.origin}/w/${warranty.token}`,
      })
    }
    return whatsappTemplates.liveTracking({
      customerName: cName,
      plate,
      vehicleLabel: vLabel,
      studioName: state.organization.name,
      trackingUrl: `${window.location.origin}/t/${workOrder.trackingToken}`,
    })
  }

  return (
    <div className="space-y-4">
      {/* Top Breadcrumb & Vehicle Identity */}
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/app/board"
          className="inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-amber-300"
        >
          <ArrowLeft className="h-4 w-4" /> İş Tahtası
        </Link>
        <span className="font-mono text-xs text-slate-400">{workOrder.workOrderNumber}</span>
      </div>

      <section className="rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <PlateBadge plate={vehicle?.plateDisplay ?? '—'} size="lg" />
            <h1 className="text-xl font-bold text-white">
              {vehicle?.brand} {vehicle?.model}{' '}
              {vehicle?.modelYear && (
                <span className="text-sm font-normal text-slate-400">({vehicle.modelYear})</span>
              )}
            </h1>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-400">
              <Link
                to={`/app/customers/${customer?.id}`}
                className="font-semibold text-amber-300 hover:underline"
              >
                {customer?.fullName}
              </Link>
              <span>•</span>
              <Link
                to={`/app/vehicles/${vehicle?.id}`}
                className="font-semibold text-slate-200 hover:underline"
              >
                Araç Geçmişi
              </Link>
              <span>•</span>
              <span>{workOrder.odometerKm.toLocaleString('tr-TR')} km</span>
              <span>•</span>
              <span>{bay?.name ?? 'Peron yok'}</span>
            </div>
          </div>

          <StatusBadge status={workOrder.status} />
        </div>

        {/* Services & Schedule Summary */}
        <div className="grid grid-cols-1 gap-2 rounded-xl bg-[#0F1115] p-3 text-xs sm:grid-cols-3">
          <div>
            <p className="text-slate-500">Hizmetler</p>
            <p className="mt-0.5 font-semibold text-white">
              {workOrder.serviceNamesSnapshot.join(' + ')}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Tahmini Teslim (Europe/Istanbul)</p>
            <p className="mt-0.5 font-semibold text-white">
              {formatDateTimeTR(workOrder.estimatedEndAt)}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Sorumlu Usta & Bilgi Tutar</p>
            <p className="mt-0.5 font-semibold text-white">
              {staff?.fullName} • {formatCurrencyTRY(workOrder.agreedPrice)}
            </p>
          </div>
        </div>

        {/* Primary Stage Advancement Controls */}
        <div className="flex flex-col gap-2 sm:flex-row">
          {workOrder.status === 'ready_for_delivery' && canIssueWarranty(state.activeRole) ? (
            <button
              type="button"
              onClick={() => setDeliveryModalOpen(true)}
              className="touch-target flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400"
            >
              <Award className="h-5 w-5" /> Teslim Et & Dijital Garanti Karnesi Oluştur
            </button>
          ) : meta.nextActionLabel ? (
            <button
              type="button"
              onClick={() => advanceWorkOrderStage(workOrder.id)}
              className="touch-target flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400"
            >
              <span>{meta.nextActionLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : null}

          <select
            aria-label="Aşamayı manuel değiştir"
            value={workOrder.status}
            onChange={(e) =>
              changeWorkOrderStatus(workOrder.id, e.target.value as WorkOrderStatus)
            }
            className="min-h-12 rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-xs font-semibold text-white"
          >
            {WORK_ORDER_PIPELINE.map((st) => (
              <option key={st} value={st}>
                Aşama: {WORK_ORDER_STATUS_META[st].label}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Customer Approval, Live Tracking & Warranty Links */}
      <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {/* Approval Card */}
        <div className="rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white">Müşteri Kabul Onayı</span>
            {isApprovedByCustomer ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                <CheckCircle2 className="h-3 w-3" /> Onaylandı
              </span>
            ) : (
              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                Bekliyor
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400">
            Hasar raporu, hizmet kapsamı ve KVKK ayrı kayıtlarla doğrulanır.
          </p>
          <div className="flex gap-2">
            <Link
              to={`/a/${workOrder.approvalToken}`}
              className="touch-target flex flex-1 items-center justify-center gap-1 rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-xs font-semibold text-white hover:border-amber-500"
            >
              Ekranı Aç <ExternalLink className="h-3.5 w-3.5 text-amber-400" />
            </Link>
            <button
              type="button"
              onClick={() => setWaType('approval')}
              className="touch-target flex items-center justify-center rounded-xl bg-emerald-500/15 px-3 text-emerald-300 hover:bg-emerald-500/25"
              title="WhatsApp ile Onay Linki"
            >
              <MessageCircle className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Live Tracking Card */}
        <div className="rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white">Canlı Araç Takibi</span>
            <span
              className={
                workOrder.trackingActive
                  ? 'rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-300'
                  : 'rounded-full bg-slate-700 px-2 py-0.5 text-[11px] font-bold text-slate-300'
              }
            >
              {workOrder.trackingActive ? 'Aktif' : 'Kapalı'}
            </span>
          </div>
          <p className="truncate font-mono text-[11px] text-slate-400">
            /t/{workOrder.trackingToken}
          </p>
          <div className="flex flex-wrap gap-1.5">
            <Link
              to={`/t/${workOrder.trackingToken}`}
              className="touch-target flex flex-1 items-center justify-center gap-1 rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-xs font-semibold text-white hover:border-amber-500"
            >
              Takibi Aç <ExternalLink className="h-3.5 w-3.5 text-amber-400" />
            </Link>
            <button
              type="button"
              onClick={() => setWaType('tracking')}
              className="touch-target flex items-center justify-center rounded-xl bg-emerald-500/15 px-3 text-emerald-300"
              title="WhatsApp ile Takip Linki"
            >
              <MessageCircle className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => toggleLiveTrackingActive(workOrder.id)}
              className="touch-target flex items-center justify-center rounded-xl border border-[#2A303C] px-2.5 text-xs text-slate-300"
              title={workOrder.trackingActive ? 'Bağlantıyı İptal Et / Kapat' : 'Bağlantıyı Aç'}
            >
              {workOrder.trackingActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => regenerateTrackingToken(workOrder.id)}
              className="touch-target flex items-center justify-center rounded-xl border border-[#2A303C] px-2.5 text-xs text-slate-300"
              title="Yeni Güvenli Token Üret"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Digital Warranty Card */}
        <div className="rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white">Dijital Garanti Karnesi</span>
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
          </div>
          {warranty ? (
            <>
              <p className="font-mono text-[11px] text-emerald-300">
                {warranty.certificateCode} • Bakım: {warranty.nextMaintenanceDate}
              </p>
              <div className="flex gap-2">
                <Link
                  to={`/w/${warranty.token}`}
                  className="touch-target flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-500 px-3 text-xs font-bold text-slate-950"
                >
                  Karneyi Aç <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => setWaType('warranty')}
                  className="touch-target flex items-center justify-center rounded-xl bg-emerald-500/15 px-3 text-emerald-300"
                >
                  <MessageCircle className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-[11px] text-slate-400">
                Teslim anında ayrı erişimli dijital karne ve bakım görevi oluşturulur.
              </p>
              <button
                type="button"
                disabled={!canIssueWarranty(state.activeRole)}
                onClick={() => setDeliveryModalOpen(true)}
                className="touch-target flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-40"
              >
                <Award className="h-4 w-4" /> Teslim & Garanti Oluştur
              </button>
            </>
          )}
        </div>
      </section>

      {/* Photos, Process Uploads & Damage Annotations */}
      <section className="rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 space-y-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-white">
              Kabul & Süreç Fotoğrafları ({photos.length})
            </h2>
            <p className="text-xs text-slate-400">
              Süreç fotoğrafı eklediğinizde müşterinin canlı takip ekranında anında görünür.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 py-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={newPhotoVisibleToCustomer}
                onChange={(e) => setNewPhotoVisibleToCustomer(e.target.checked)}
                className="h-4 w-4 accent-amber-500"
              />
              Müşteri takibinde göster
            </label>
            <button
              type="button"
              onClick={() => setCameraOpen(true)}
              className="touch-target inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              <Camera className="h-4 w-4" /> Süreç Fotoğrafı Ekle
            </button>
          </div>
        </div>

        {photos.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {photos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setSelectedMediaId(photo.id)}
                className={`w-32 shrink-0 overflow-hidden rounded-xl border text-left transition ${
                  activePhoto?.id === photo.id
                    ? 'border-amber-400 ring-2 ring-amber-400/30'
                    : 'border-[#2A303C]'
                }`}
              >
                <img
                  src={photo.previewUrl}
                  alt={photo.label}
                  className="aspect-[16/10] w-full object-cover"
                />
                <div className="bg-[#0F1115] p-2">
                  <p className="truncate text-[11px] font-semibold text-white">{photo.label}</p>
                  <p className="text-[10px] text-slate-400">
                    {photo.visibility === 'internal_only' ? '🔒 Yalnızca Atölye' : '👁 Müşteriye Açık'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}

        {activePhoto && (
          <div className="space-y-3 rounded-xl border border-[#2A303C] bg-[#0F1115] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2A303C] pb-2 text-xs">
              <span className="text-slate-400">
                Yükleyen: <strong className="text-white">{activePhoto.uploadedByName}</strong> •{' '}
                {formatDateTimeTR(activePhoto.capturedAtServer)}
                {activePhoto.isEvidenceLocked && ' • 🔒 Kanıt Kilitli'}
              </span>
              <button
                type="button"
                onClick={() => togglePhotoCustomerVisibility(activePhoto.id)}
                className="rounded-lg border border-[#2A303C] bg-[#171A21] px-2.5 py-1 text-[11px] font-semibold text-amber-300"
              >
                {activePhoto.visibility === 'internal_only'
                  ? 'Müşteri Takibine Aç'
                  : 'Sadece Atölye Yap'}
              </button>
            </div>
            <PhotoAnnotator
              imageUrl={activePhoto.previewUrl}
              imageLabel={activePhoto.label}
              pins={state.damagePins.filter((p) => p.mediaAssetId === activePhoto.id)}
              editable
              onAddPin={(pin) =>
                addDamagePin({
                  ...pin,
                  workOrderId: workOrder.id,
                  mediaAssetId: activePhoto.id,
                })
              }
            />
          </div>
        )}
      </section>

      {/* Internal Staff Notes (Never exposed publicly) & Audit Timeline */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-white">
              <Lock className="h-4 w-4 text-red-400" /> İç Personel Notları
            </h2>
            <span className="rounded-md bg-red-500/15 px-2 py-0.5 text-[10px] font-bold text-red-300">
              MÜŞTERİYE ASLA GÖRÜNMEZ
            </span>
          </div>
          <textarea
            rows={4}
            value={notesDraft}
            onChange={(e) => {
              setNotesDraft(e.target.value)
              setNotesSaved(false)
            }}
            className="w-full rounded-xl border border-[#2A303C] bg-[#0F1115] p-3 text-sm text-white focus:border-amber-500 focus:outline-none"
            placeholder="Maliyet, özel işçilik veya müşteri hassasiyeti notları..."
          />
          <button
            type="button"
            onClick={() => {
              updateWorkOrderInternalNotes(workOrder.id, notesDraft)
              setNotesSaved(true)
            }}
            className="touch-target w-full rounded-xl border border-[#2A303C] bg-[#1F242E] text-xs font-bold text-white hover:border-amber-500"
          >
            {notesSaved ? '✓ İç Not Kaydedildi' : 'İç Notu Kaydet'}
          </button>
        </section>

        <section className="rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 space-y-3">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-white">
            <Clock className="h-4 w-4 text-amber-400" /> Denetlenebilir İşlem Geçmişi
          </h2>
          <ol className="space-y-3 border-l-2 border-[#2A303C] pl-4">
            {events.map((evt) => (
              <li key={evt.id} className="relative text-xs">
                <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-amber-500" />
                <p className="font-semibold text-white">{evt.publicSummary}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {evt.actorName} • {formatDateTimeTR(evt.createdAt)}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* Camera Modal */}
      <CameraCaptureModal
        open={cameraOpen}
        defaultLabel="Süreç Fotoğrafı — Uygulama Aşaması"
        onClose={() => setCameraOpen(false)}
        onPhotosReady={(payloads) => {
          const added = addWorkOrderPhotos(
            workOrder.id,
            payloads.map((payload) => ({
              label: payload.label,
              category: 'process' as const,
              visibility: newPhotoVisibleToCustomer ? 'customer_tracking' : 'internal_only',
              previewUrl: payload.previewUrl,
              sizeKb: payload.sizeKb,
            })),
          )
          if (added[0]) setSelectedMediaId(added[0].id)
        }}
      />

      {/* Delivery & Digital Warranty Modal */}
      {deliveryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 sm:items-center">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#2A303C] bg-[#171A21] p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#2A303C] pb-3">
              <div>
                <h3 className="text-base font-bold text-white">
                  Dijital Teslim & Garanti Karnesi Oluştur
                </h3>
                <p className="text-xs text-slate-400">
                  {vehicle?.plateDisplay} • {customer?.fullName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeliveryModalOpen(false)}
                className="touch-target flex items-center justify-center rounded-xl text-slate-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Kullanılan Ürün Markası
                  </label>
                  <input
                    type="text"
                    value={productBrand}
                    onChange={(e) => setProductBrand(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Ürün / Seri Adı
                  </label>
                  <input
                    type="text"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Uygulanan Bölge
                </label>
                <input
                  type="text"
                  value={productArea}
                  onChange={(e) => setProductArea(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Garanti Süresi (Ay)
                  </label>
                  <select
                    value={warrantyMonths}
                    onChange={(e) => setWarrantyMonths(Number(e.target.value))}
                    className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white"
                  >
                    <option value={12}>12 Ay (1 Yıl)</option>
                    <option value={24}>24 Ay (2 Yıl)</option>
                    <option value={36}>36 Ay (3 Yıl)</option>
                    <option value={60}>60 Ay (5 Yıl)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Sonraki Bakım Tarihi
                  </label>
                  <input
                    type="date"
                    value={nextMaintenanceDate}
                    onChange={(e) => setNextMaintenanceDate(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 rounded-xl border border-[#2A303C] bg-[#0F1115] p-3 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={closeLiveTracking}
                  onChange={(e) => setCloseLiveTracking(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-emerald-500"
                />
                <span>
                  Teslim sonrası <strong>canlı operasyon takip bağlantısını kapat</strong> (Dijital Garanti Karnesi ayrı bağlantıyla aktif kalır).
                </span>
              </label>

              <button
                type="button"
                onClick={handleIssueWarranty}
                className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
              >
                <Award className="h-5 w-5" /> Teslimi Tamamla, Karne & Bakım Hatırlatması Oluştur
              </button>
            </div>
          </div>
        </div>
      )}

      {waType && customer && (
        <WhatsAppPreviewModal
          open
          customerName={customer.fullName}
          phone={customer.phone}
          message={buildWaMessage()}
          onClose={() => setWaType(null)}
        />
      )}
    </div>
  )
}
