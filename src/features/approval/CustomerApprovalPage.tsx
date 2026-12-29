import React, { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AlertCircle, CheckCircle2, FileCheck2, ShieldCheck } from 'lucide-react'
import { PhotoAnnotator } from '@/components/shared/PhotoAnnotator'
import { PlateBadge } from '@/components/shared/PlateBadge'
import { formatDateTimeTR } from '@/core/time/timeUtils'
import { useDemoStore } from '@/data/mock/DemoStoreContext'

export function CustomerApprovalPage() {
  const { token } = useParams<{ token: string }>()
  const { state, submitCustomerApproval } = useDemoStore()

  const workOrder = state.workOrders.find((w) => w.approvalToken === token)
  const customer = workOrder ? state.customers.find((c) => c.id === workOrder.customerId) : null
  const vehicle = workOrder ? state.vehicles.find((v) => v.id === workOrder.vehicleId) : null

  const [damageApproved, setDamageApproved] = useState(false)
  const [serviceApproved, setServiceApproved] = useState(false)
  const [kvkkApproved, setKvkkApproved] = useState(false)
  const [signatureName, setSignatureName] = useState(customer?.fullName ?? '')
  const [error, setError] = useState<string | null>(null)
  const [justApproved, setJustApproved] = useState(false)

  if (!workOrder || !vehicle || !customer) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center space-y-3">
        <AlertCircle className="mx-auto h-10 w-10 text-amber-600" />
        <h1 className="text-lg font-bold text-slate-900">
          Onay bağlantısı geçersiz veya süresi dolmuş
        </h1>
        <p className="text-sm text-slate-600">
          Lütfen güncel onay bağlantısı için {state.organization.name} ile iletişime geçiniz.
        </p>
      </div>
    )
  }

  const existingConsents = state.consents.filter((c) => c.workOrderId === workOrder.id)
  const alreadySigned =
    justApproved ||
    (existingConsents.some((c) => c.consentType === 'damage_report' && c.accepted) &&
      existingConsents.some((c) => c.consentType === 'service_scope' && c.accepted) &&
      existingConsents.some((c) => c.consentType === 'kvkk_notice' && c.accepted))

  const intakePhotos = state.mediaAssets.filter(
    (m) => m.workOrderId === workOrder.id && m.visibility !== 'internal_only',
  )
  const workOrderPins = state.damagePins.filter((p) => p.workOrderId === workOrder.id)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!signatureName.trim()) {
      setError('Lütfen onay veren ad soyad bilgisini giriniz.')
      return
    }
    const res = submitCustomerApproval(workOrder.approvalToken, {
      damageApproved,
      serviceApproved,
      kvkkApproved,
      acceptedByName: signatureName,
    })
    if (!res.ok) {
      setError(res.error)
      return
    }
    setJustApproved(true)
  }

  return (
    <div className="space-y-5">
      {/* Header Summary */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-900">
              <FileCheck2 className="h-3.5 w-3.5" /> Fotoğraflı Araç Kabul & Dijital Onay
            </span>
            <h1 className="text-xl font-extrabold text-slate-900">
              {vehicle.brand} {vehicle.model}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <PlateBadge plate={vehicle.plateDisplay} />
              <span className="text-xs font-medium text-slate-500">
                {workOrder.odometerKm.toLocaleString('tr-TR')} km • {workOrder.fuelLevel ?? '—'} yakıt
              </span>
            </div>
          </div>
          <span className="font-mono text-xs text-slate-500">{workOrder.workOrderNumber}</span>
        </div>

        <div className="grid grid-cols-1 gap-2 rounded-2xl bg-slate-50 p-3.5 text-xs sm:grid-cols-2">
          <div>
            <p className="text-slate-500">Seçilen Hizmet Kapsamı</p>
            <p className="mt-0.5 font-bold text-slate-900">
              {workOrder.serviceNamesSnapshot.join(' + ')}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Tahmini Teslim Zamanı</p>
            <p className="mt-0.5 font-bold text-slate-900">
              {formatDateTimeTR(workOrder.estimatedEndAt)}
            </p>
          </div>
          {workOrder.belongingsNote && (
            <div className="sm:col-span-2">
              <p className="text-slate-500">Araç İçi Eşya Beyanı</p>
              <p className="mt-0.5 font-medium text-slate-800">{workOrder.belongingsNote}</p>
            </div>
          )}
        </div>
      </section>

      {/* Evidence Photos & Marked Damages */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Teslim Alma Anı Fotoğrafları ve Mevcut Hasar Tespiti
          </h2>
          <p className="text-xs text-slate-500">
            Toplam {intakePhotos.length} zaman damgalı fotoğraf ve {workOrderPins.length} işaretli kusur kaydı.
          </p>
        </div>

        <div className="space-y-4">
          {intakePhotos.map((photo) => (
            <PhotoAnnotator
              key={photo.id}
              imageUrl={photo.previewUrl}
              imageLabel={`${photo.label} • ${formatDateTimeTR(photo.capturedAtServer)}`}
              pins={workOrderPins.filter((p) => p.mediaAssetId === photo.id)}
              theme="light"
            />
          ))}
        </div>
      </section>

      {/* Already Signed OR 3 Separate Legal Consents Form */}
      {alreadySigned ? (
        <section className="rounded-3xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-4">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h2 className="text-lg font-extrabold text-emerald-950">
            Dijital Kabul Onayınız Kayıt Altına Alındı
          </h2>
          <p className="text-xs leading-relaxed text-emerald-900">
            Hasar tespit raporu, hizmet kapsamı ve KVKK aydınlatma metni (Sürüm v{state.organization.kvkkNoticeVersion}) zaman damgasıyla kaydedildi. Aracınız stüdyoda <strong>İşleme Alınacak</strong> aşamasına geçirildi.
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Link
              to={`/t/${workOrder.trackingToken}`}
              className="touch-target flex items-center justify-center rounded-2xl bg-slate-900 px-4 text-sm font-bold text-white"
            >
              Canlı Araç Takip Sayfasına Git →
            </Link>
            <Link
              to={`/app/work-orders/${workOrder.id}`}
              className="touch-target flex items-center justify-center rounded-2xl border border-emerald-300 bg-white px-4 text-sm font-bold text-emerald-900"
            >
              Demo Panelde İş Emrini Gör
            </Link>
          </div>
        </section>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            <h2 className="text-base font-extrabold text-slate-900">
              Ayrı Ayrı Dijital Onaylar (Zorunlu)
            </h2>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div className="space-y-3 text-xs">
            <label className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={damageApproved}
                onChange={(e) => setDamageApproved(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-slate-900"
              />
              <div>
                <p className="font-bold text-slate-900">1. Fotoğraflı Hasar Tespit Raporu Onayı</p>
                <p className="mt-0.5 text-slate-600">
                  Yukarıdaki teslim alma anı fotoğraflarını, kilometre kaydını ve işaretlenen mevcut çizik/kusur tespitlerini inceledim, doğruluğunu kabul ediyorum.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={serviceApproved}
                onChange={(e) => setServiceApproved(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-slate-900"
              />
              <div>
                <p className="font-bold text-slate-900">2. Hizmet Kapsamı ve Süre Onayı</p>
                <p className="mt-0.5 text-slate-600">
                  Seçilen detailing/koruma hizmetlerinin ({workOrder.serviceNamesSnapshot.join(', ')}) aracım üzerinde uygulanmasını ve tahmini teslim planını onaylıyorum.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={kvkkApproved}
                onChange={(e) => setKvkkApproved(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-slate-900"
              />
              <div>
                <p className="font-bold text-slate-900">
                  3. KVKK Aydınlatma Metni Bilgilendirmesi (v{state.organization.kvkkNoticeVersion})
                </p>
                <p className="mt-0.5 text-slate-600">{state.organization.kvkkNoticeText}</p>
              </div>
            </label>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Onaylayan Ad Soyad *
            </label>
            <input
              type="text"
              value={signatureName}
              onChange={(e) => setSignatureName(e.target.value)}
              placeholder={customer.fullName}
              className="min-h-12 w-full rounded-xl border border-slate-300 px-3.5 text-sm font-semibold text-slate-900"
            />
          </div>

          <button
            type="submit"
            className="touch-target flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3.5 text-sm font-bold text-white hover:bg-slate-800"
          >
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            Kabul Raporunu ve Hizmeti Dijital Olarak Onayla
          </button>
        </form>
      )}
    </div>
  )
}
