import React, { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, CalendarCheck2, Check, CheckCircle2 } from 'lucide-react'
import { useDemoStore } from '@/data/mock/DemoStoreContext'

export function AppointmentRequestPage() {
  const { slug } = useParams<{ slug: string }>()
  const [searchParams] = useSearchParams()
  const { state, createAppointmentRequest } = useDemoStore()

  const preselectedService = searchParams.get('service')
  const [selectedServices, setSelectedServices] = useState<string[]>(
    preselectedService ? [preselectedService] : ['srv-ceramic'],
  )
  const [requestedDate, setRequestedDate] = useState('2026-12-31')
  const [requestedTimeSlot, setRequestedTimeSlot] = useState('10:00')
  const [guestName, setGuestName] = useState('')
  const [guestPhone, setGuestPhone] = useState('')
  const [guestPlate, setGuestPlate] = useState('')
  const [guestVehicleBrand, setGuestVehicleBrand] = useState('')
  const [guestVehicleModel, setGuestVehicleModel] = useState('')
  const [customerNote, setCustomerNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submittedId, setSubmittedId] = useState<string | null>(null)

  const publicServices = state.services.filter((s) => s.isActive && s.showOnStorefront)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (selectedServices.length === 0) {
      setError('Lütfen en az bir hizmet seçiniz.')
      return
    }
    if (!guestName.trim() || !guestPhone.trim() || !guestPlate.trim() || !guestVehicleBrand.trim()) {
      setError('Lütfen ad soyad, telefon, plaka ve araç marka bilgilerini doldurunuz.')
      return
    }

    const created = createAppointmentRequest({
      source: 'storefront',
      guestName,
      guestPhone,
      guestPlate,
      guestVehicleBrand,
      guestVehicleModel: guestVehicleModel || 'Model Belirtilecek',
      requestedServiceIds: selectedServices,
      requestedDate,
      requestedTimeSlot,
      customerNote,
    })
    setSubmittedId(created.id)
  }

  if (submittedId) {
    return (
      <div className="rounded-3xl border border-emerald-200 bg-white p-6 text-center shadow-sm space-y-4">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-8 w-8" />
        </span>
        <h1 className="text-xl font-extrabold text-slate-900">Randevu Talebiniz Alındı</h1>
        <p className="text-sm leading-relaxed text-slate-600">
          <strong>{state.organization.name}</strong> ekibi seçtiğiniz tarih için peron müsaitliğini kontrol ettikten sonra size onay bilgisi paylaşacaktır.
        </p>
        <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
          Bu talep işletme tarafından onaylanana kadar <strong>kesinleşmiş peron rezervasyonu</strong> sayılmaz.
        </div>
        <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
          <Link
            to={`/s/${slug ?? state.organization.slug}`}
            className="touch-target flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-800"
          >
            Stüdyo Vitrinine Dön
          </Link>
          <Link
            to="/app/calendar"
            className="touch-target flex items-center justify-center rounded-xl bg-slate-900 px-4 text-sm font-bold text-white"
          >
            Demo Panelde Talebi Onayla →
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Link
        to={`/s/${slug ?? state.organization.slug}`}
        className="inline-flex min-h-10 items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" /> Stüdyo Vitrinine Dön
      </Link>

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-5"
      >
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Online Randevu Talebi</h1>
          <p className="mt-1 text-xs text-slate-500">
            Üyelik gerektirmez. Talebiniz işletme tarafından onaylandığında uygun perona yerleştirilir.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {/* Services */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700">İstediğiniz Hizmetler *</label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {publicServices.map((srv) => {
              const active = selectedServices.includes(srv.id)
              return (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() =>
                    setSelectedServices((prev) =>
                      prev.includes(srv.id) ? prev.filter((id) => id !== srv.id) : [...prev, srv.id],
                    )
                  }
                  className={`flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition ${
                    active
                      ? 'border-amber-500 bg-amber-50'
                      : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900">{srv.name}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{srv.durationLabel}</p>
                  </div>
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      active ? 'border-amber-600 bg-amber-500 text-white' : 'border-slate-300 bg-white'
                    }`}
                  >
                    {active && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Date & Time */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Tercih Edilen Tarih *</label>
            <input
              type="date"
              value={requestedDate}
              onChange={(e) => setRequestedDate(e.target.value)}
              className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Saat Tercihi *</label>
            <select
              value={requestedTimeSlot}
              onChange={(e) => setRequestedTimeSlot(e.target.value)}
              className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
            >
              <option value="09:00">09:00</option>
              <option value="10:00">10:00</option>
              <option value="11:30">11:30</option>
              <option value="14:00">14:00</option>
              <option value="16:00">16:00</option>
            </select>
          </div>
        </div>

        {/* Vehicle & Contact */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Ad Soyad *</label>
            <input
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Ör. Caner Demir"
              className="min-h-12 w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Telefon Numarası *</label>
            <input
              type="tel"
              value={guestPhone}
              onChange={(e) => setGuestPhone(e.target.value)}
              placeholder="05XX XXX XX XX"
              className="min-h-12 w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Plaka *</label>
            <input
              type="text"
              value={guestPlate}
              onChange={(e) => setGuestPlate(e.target.value)}
              placeholder="34 ABC 123"
              className="min-h-12 w-full rounded-xl border border-slate-300 px-3 font-mono text-sm uppercase text-slate-900"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Marka *</label>
              <input
                type="text"
                value={guestVehicleBrand}
                onChange={(e) => setGuestVehicleBrand(e.target.value)}
                placeholder="BMW"
                className="min-h-12 w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Model</label>
              <input
                type="text"
                value={guestVehicleModel}
                onChange={(e) => setGuestVehicleModel(e.target.value)}
                placeholder="320i"
                className="min-h-12 w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">Ek Not (Opsiyonel)</label>
          <textarea
            rows={2}
            value={customerNote}
            onChange={(e) => setCustomerNote(e.target.value)}
            placeholder="Araç durumu veya özel talebiniz varsa yazabilirsiniz..."
            className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900"
          />
        </div>

        <button
          type="submit"
          className="touch-target flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3.5 text-sm font-bold text-white hover:bg-slate-800"
        >
          <CalendarCheck2 className="h-5 w-5 text-amber-400" /> Randevu Talebini Gönder
        </button>
      </form>
    </div>
  )
}
