import { useParams } from 'react-router-dom'
import {
  AlertCircle,
  Award,
  CalendarHeart,
  CheckCircle2,
  Printer,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { PlateBadge } from '@/components/shared/PlateBadge'
import { formatDateTR } from '@/core/time/timeUtils'
import { DEMO_IMAGES } from '@/data/mock/seedData'
import { useDemoStore } from '@/data/mock/DemoStoreContext'

export function WarrantyCardPage() {
  const { token } = useParams<{ token: string }>()
  const { state } = useDemoStore()

  const warranty = state.warranties.find((w) => w.token === token)
  if (!warranty) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center space-y-3">
        <AlertCircle className="mx-auto h-10 w-10 text-slate-400" />
        <h1 className="text-lg font-extrabold text-slate-900">
          Dijital Garanti Karnesi Bulunamadı
        </h1>
        <p className="text-sm text-slate-600">
          Bağlantı geçersiz olabilir. Güncel dijital teslim karneniz için {state.organization.name} ile iletişime geçebilirsiniz.
        </p>
      </div>
    )
  }

  const vehicle = state.vehicles.find((v) => v.id === warranty.vehicleId)
  const workOrder = state.workOrders.find((w) => w.id === warranty.workOrderId)
  const beforePhoto = state.mediaAssets.find((m) => m.id === warranty.beforePhotoId)
  const afterPhoto = state.mediaAssets.find((m) => m.id === warranty.afterPhotoId)

  return (
    <div className="space-y-5">
      {/* Certificate Hero */}
      <section className="print-card overflow-hidden rounded-3xl border border-slate-200 bg-[#111318] p-6 text-white shadow-xl space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-[11px] font-bold text-amber-300">
              <Award className="h-3.5 w-3.5" /> DİJİTAL TESLİM & GARANTİ KARNESİ
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              {vehicle?.brand} {vehicle?.model}
            </h1>
            <div className="flex flex-wrap items-center gap-2.5">
              <PlateBadge plate={vehicle?.plateDisplay ?? '—'} />
              <span className="font-mono text-xs text-amber-300">{warranty.certificateCode}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="no-print touch-target inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 text-xs font-bold text-white hover:bg-slate-700"
          >
            <Printer className="h-4 w-4 text-amber-400" /> Yazdır / PDF Kaydet
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 text-xs sm:grid-cols-4">
          <div>
            <p className="text-slate-400">Uygulama Tarihi</p>
            <p className="mt-0.5 font-bold text-white">{formatDateTR(warranty.appliedDate)}</p>
          </div>
          <div>
            <p className="text-slate-400">Garanti Başlangıç</p>
            <p className="mt-0.5 font-bold text-white">{formatDateTR(warranty.warrantyStartDate)}</p>
          </div>
          <div>
            <p className="text-slate-400">Garanti Bitiş</p>
            <p className="mt-0.5 font-bold text-emerald-400">{formatDateTR(warranty.warrantyEndDate)}</p>
          </div>
          <div>
            <p className="text-slate-400">Sonraki Bakım</p>
            <p className="mt-0.5 font-bold text-amber-300">
              {formatDateTR(warranty.nextMaintenanceDate)}
            </p>
          </div>
        </div>
      </section>

      {/* Applied Services & Products */}
      <section className="print-card rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
          <Sparkles className="h-4 w-4 text-amber-600" /> Yapılan İşlemler & Kullanılan Ürünler
        </h2>

        {workOrder && (
          <div className="rounded-2xl bg-slate-50 p-3.5 text-xs">
            <p className="font-semibold text-slate-500">Uygulama Kapsamı</p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              {workOrder.serviceNamesSnapshot.join(' + ')}
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {warranty.productsUsed.map((prod, idx) => (
            <div key={idx} className="rounded-2xl border border-slate-200 p-3.5 text-xs">
              <p className="font-bold text-amber-700">{prod.brand}</p>
              <p className="mt-0.5 text-sm font-extrabold text-slate-900">{prod.productName}</p>
              <p className="mt-1 text-slate-500">Bölge: {prod.area}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Before / After Showcase */}
      <section className="print-card rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <h2 className="text-base font-extrabold text-slate-900">Öncesi ve Sonrası</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <figure className="overflow-hidden rounded-2xl border border-slate-200">
            <img
              src={beforePhoto?.previewUrl ?? DEMO_IMAGES.bmwSideDetail}
              alt="Uygulama Öncesi"
              className="aspect-[16/10] w-full object-cover"
            />
            <figcaption className="bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700">
              ÖNCESİ • {beforePhoto?.label ?? 'Kabul Durumu'}
            </figcaption>
          </figure>
          <figure className="overflow-hidden rounded-2xl border border-emerald-200">
            <img
              src={afterPhoto?.previewUrl ?? DEMO_IMAGES.ceramicAfter}
              alt="Uygulama Sonrası"
              className="aspect-[16/10] w-full object-cover"
            />
            <figcaption className="bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900">
              SONRASI • {afterPhoto?.label ?? 'Teslim Final'}
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Care Instructions & Next Maintenance */}
      <section className="print-card rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
            <CalendarHeart className="h-4 w-4 text-emerald-600" /> Bakım Önerileri
          </h2>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
            Sonraki Bakım: {formatDateTR(warranty.nextMaintenanceDate)}
          </span>
        </div>
        <ul className="space-y-2 text-xs text-slate-700">
          {warranty.careInstructions.map((item, i) => (
            <li key={i} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Separated Studio Warranty Terms vs Manufacturer Disclaimer */}
      <section className="print-card rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 text-xs">
        <div className="space-y-1.5">
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            {state.organization.name} Hizmet ve Uygulama Koşulları
          </h2>
          <p className="leading-relaxed text-slate-600">{warranty.studioWarrantyTerms}</p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 space-y-1">
          <p className="font-bold text-amber-950">
            Üretici Garantisi ve Hukuki Bilgilendirme (Ayrı Kapsam)
          </p>
          <p className="leading-relaxed text-amber-900">{warranty.manufacturerWarrantyNote}</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
          <span>
            {state.organization.name} • {state.organization.phone} • {state.organization.address}
          </span>
          <span>Düzenleyen: {warranty.issuedByName}</span>
        </div>
      </section>
    </div>
  )
}
