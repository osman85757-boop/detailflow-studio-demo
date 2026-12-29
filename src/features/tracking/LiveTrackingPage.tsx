import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  Award,
  Check,
  Clock,
  MessageCircle,
  Phone,
  ShieldCheck,
} from 'lucide-react'
import { PlateBadge } from '@/components/shared/PlateBadge'
import { maskPlate } from '@/core/plate/plateUtils'
import { formatDateTimeTR } from '@/core/time/timeUtils'
import { buildWhatsAppClickToChatUrl } from '@/core/whatsapp/whatsappUtils'
import { WORK_ORDER_PIPELINE, WORK_ORDER_STATUS_META } from '@/data/contracts/types'
import { useDemoStore } from '@/data/mock/DemoStoreContext'

export function LiveTrackingPage() {
  const { token } = useParams<{ token: string }>()
  const { state } = useDemoStore()

  const workOrder = state.workOrders.find((w) => w.trackingToken === token)

  if (!workOrder) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center space-y-3">
        <AlertCircle className="mx-auto h-10 w-10 text-slate-400" />
        <h1 className="text-lg font-extrabold text-slate-900">
          Takip bağlantısı geçersiz veya süresi dolmuş
        </h1>
        <p className="text-sm text-slate-600">
          Güvenlik politikamız gereği geçersiz bağlantılarda detay görüntülenmez. Güncel bilgi için stüdyo ile iletişime geçebilirsiniz.
        </p>
      </div>
    )
  }

  const warranty = state.warranties.find((w) => w.workOrderId === workOrder.id)

  if (!workOrder.trackingActive) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center space-y-4">
        <ShieldCheck className="mx-auto h-10 w-10 text-emerald-600" />
        <h1 className="text-lg font-extrabold text-slate-900">
          Canlı Operasyon Takibi Kapatıldı
        </h1>
        <p className="text-sm text-slate-600">
          Aracınızın stüdyo içi canlı takip bağlantısı teslimat tamamlandığı veya işletme tarafından kapatıldığı için artık aktif değildir.
        </p>
        {warranty && (
          <Link
            to={`/w/${warranty.token}`}
            className="touch-target inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-bold text-white"
          >
            <Award className="h-4 w-4 text-amber-400" /> Dijital Teslim ve Garanti Karnesini Aç
          </Link>
        )}
      </div>
    )
  }

  const vehicle = state.vehicles.find((v) => v.id === workOrder.vehicleId)
  const currentMeta = WORK_ORDER_STATUS_META[workOrder.status]
  const currentIdx = WORK_ORDER_PIPELINE.indexOf(workOrder.status)

  // Strictly filtered: NEVER show internal_only photos, NEVER show internalNotes or prices
  const customerPhotos = state.mediaAssets.filter(
    (m) =>
      m.workOrderId === workOrder.id &&
      (m.visibility === 'customer_tracking' ||
        m.visibility === 'customer_approval' ||
        m.visibility === 'warranty_card'),
  )
  const timeline = state.events.filter((e) => e.workOrderId === workOrder.id)

  const displayPlate = vehicle
    ? state.organization.maskPlateOnTracking
      ? maskPlate(vehicle.plateNormalized)
      : vehicle.plateDisplay
    : '—'

  const waUrl = buildWhatsAppClickToChatUrl(
    state.organization.whatsappPhone,
    `Merhaba ${state.organization.name}, ${displayPlate} plakalı aracımın (${workOrder.workOrderNumber}) durumu hakkında bilgi almak istiyorum.`,
  )

  return (
    <div className="space-y-5">
      {/* Vehicle Status Hero */}
      <section className="rounded-3xl border border-slate-200 bg-[#111318] p-5 text-white shadow-lg space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-bold text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" /> Canlı Araç Takibi
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              {vehicle?.brand} {vehicle?.model}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <PlateBadge plate={displayPlate} />
              {vehicle?.color && <span className="text-xs text-slate-400">{vehicle.color}</span>}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-700 bg-slate-800/70 px-3.5 py-2.5 text-right">
            <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              Mevcut Aşama
            </p>
            <p className="mt-0.5 text-sm font-extrabold text-amber-400">{currentMeta.label}</p>
          </div>
        </div>

        <p className="text-sm text-slate-300">{currentMeta.publicDescription}</p>

        <div className="grid grid-cols-1 gap-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5 text-xs sm:grid-cols-2">
          <div>
            <p className="text-slate-400">Uygulanan İşlemler</p>
            <p className="mt-0.5 font-semibold text-white">
              {workOrder.serviceNamesSnapshot.join(' + ')}
            </p>
          </div>
          <div>
            <p className="text-slate-400">Tahmini Teslim (Europe/Istanbul)</p>
            <p className="mt-0.5 font-semibold text-amber-300">
              {formatDateTimeTR(workOrder.estimatedEndAt)}
            </p>
          </div>
        </div>
      </section>

      {/* Visual Stepper */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <h2 className="text-sm font-extrabold text-slate-900">İşlem Aşamaları</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {WORK_ORDER_PIPELINE.map((stage, idx) => {
            const done = idx < currentIdx
            const current = idx === currentIdx
            return (
              <div
                key={stage}
                className={`rounded-xl border p-2.5 text-xs ${
                  current
                    ? 'border-amber-500 bg-amber-50 font-bold text-amber-950'
                    : done
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 bg-slate-50 text-slate-400'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold">0{idx + 1}</span>
                  {done && <Check className="h-3.5 w-3.5 text-emerald-600" />}
                </div>
                <p className="mt-1 truncate">{WORK_ORDER_STATUS_META[stage].shortLabel}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Warranty Banner if Issued */}
      {warranty && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-emerald-300 bg-emerald-50 p-5">
          <div className="space-y-1">
            <p className="text-sm font-extrabold text-emerald-950">
              Dijital Teslim ve Garanti Karneniz Hazır!
            </p>
            <p className="text-xs text-emerald-800">
              Öncesi/sonrası fotoğraflar, bakım önerileri ve garanti tarihlerinizi görüntüleyin.
            </p>
          </div>
          <Link
            to={`/w/${warranty.token}`}
            className="touch-target inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white"
          >
            <Award className="h-4 w-4" /> Garanti Karnesini Aç
          </Link>
        </section>
      )}

      {/* Customer-Visible Process Photos */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Stüdyo Süreç Fotoğrafları ({customerPhotos.length})
          </h2>
          <p className="text-xs text-slate-500">
            Stüdyomuzun sizinle paylaştığı zaman damgalı güncel kareler.
          </p>
        </div>

        {customerPhotos.length === 0 ? (
          <p className="rounded-2xl bg-slate-50 p-4 text-xs text-slate-500">
            Henüz paylaşılmış süreç fotoğrafı bulunmuyor; yeni kareler eklendiğinde burada otomatik görünecektir.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {customerPhotos.map((photo) => (
              <figure
                key={photo.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50"
              >
                <img
                  src={photo.previewUrl}
                  alt={photo.label}
                  className="aspect-[16/10] w-full object-cover"
                />
                <figcaption className="p-3 text-xs">
                  <p className="font-bold text-slate-900">{photo.label}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {formatDateTimeTR(photo.capturedAtServer)}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </section>

      {/* Public Process Timeline */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
          <Clock className="h-4 w-4 text-amber-600" /> İşlem Geçmişi
        </h2>
        <ol className="space-y-3 border-l-2 border-slate-200 pl-4">
          {timeline.map((evt) => (
            <li key={evt.id} className="relative text-xs">
              <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-amber-500" />
              <p className="font-semibold text-slate-900">{evt.publicSummary}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {formatDateTimeTR(evt.createdAt)}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Studio Contact */}
      <section className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="touch-target flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3.5 text-sm font-bold text-white hover:bg-emerald-700"
        >
          <MessageCircle className="h-5 w-5" /> WhatsApp ile Stüdyoya Yaz
        </a>
        <a
          href={`tel:${state.organization.phone.replace(/\s/g, '')}`}
          className="touch-target flex items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-3.5 text-sm font-bold text-slate-900"
        >
          <Phone className="h-5 w-5 text-amber-600" /> {state.organization.phone}
        </a>
      </section>
    </div>
  )
}
