import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  MoveHorizontal,
  X,
} from 'lucide-react'
import { PlateBadge } from '@/components/shared/PlateBadge'
import { canApproveAppointments } from '@/core/security/roles'
import { formatDateTimeTR, intervalsOverlap, toLocalDateInputValue } from '@/core/time/timeUtils'
import { cn } from '@/core/utils/cn'
import { useDemoStore } from '@/data/mock/DemoStoreContext'

type CalendarView = 'day' | 'week' | 'month'

const WEEK_DATES = [
  '2026-12-28',
  '2026-12-29',
  '2026-12-30',
  '2026-12-31',
  '2027-01-01',
  '2027-01-02',
]

export function BayCalendarPage() {
  const { state, approveAppointment, rejectAppointment, moveWorkOrderBooking } = useDemoStore()
  const [view, setView] = useState<CalendarView>('week')
  const [selectedDay, setSelectedDay] = useState('2026-12-29')
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  // Move booking modal
  const [movingWorkOrderId, setMovingWorkOrderId] = useState<string | null>(null)
  const [moveBayId, setMoveBayId] = useState('bay-ppf-1')
  const [moveStartDate, setMoveStartDate] = useState('2026-12-29')
  const [moveStartTime, setMoveStartTime] = useState('09:00')
  const [moveDurationDays, setMoveDurationDays] = useState(1)

  // Approve appointment modal
  const [approvingAptId, setApprovingAptId] = useState<string | null>(null)
  const [aptBayId, setAptBayId] = useState('bay-ppf-2')
  const [aptDate, setAptDate] = useState('2026-12-30')
  const [aptStartTime, setAptStartTime] = useState('10:00')
  const [aptDurationHours, setAptDurationHours] = useState(8)

  const activeBookings = useMemo(
    () => state.bookings.filter((b) => b.status === 'active'),
    [state.bookings],
  )
  const pendingAppointments = useMemo(
    () => state.appointments.filter((a) => a.status === 'pending_approval'),
    [state.appointments],
  )
  const approvedAppointments = useMemo(
    () => state.appointments.filter((a) => a.status === 'approved'),
    [state.appointments],
  )

  const visibleDays = useMemo(() => {
    if (view === 'day') return [selectedDay]
    if (view === 'week') return WEEK_DATES
    // 14-day compact month grid preview
    return Array.from({ length: 14 }, (_, i) => {
      const d = new Date('2026-12-28T00:00:00Z')
      d.setUTCDate(d.getUTCDate() + i)
      return d.toISOString().slice(0, 10)
    })
  }, [view, selectedDay])

  const openMoveModal = (workOrderId: string) => {
    const wo = state.workOrders.find((w) => w.id === workOrderId)
    if (!wo) return
    setMovingWorkOrderId(workOrderId)
    setMoveBayId(wo.resourceId)
    setMoveStartDate(toLocalDateInputValue(wo.scheduledStartAt))
    setMoveStartTime('09:30')
    setMoveDurationDays(1)
    setFeedback(null)
  }

  const handleConfirmMove = () => {
    if (!movingWorkOrderId) return
    const start = new Date(`${moveStartDate}T${moveStartTime}:00+03:00`)
    const end = new Date(start)
    end.setHours(end.getHours() + moveDurationDays * 8)
    const res = moveWorkOrderBooking(
      movingWorkOrderId,
      moveBayId,
      start.toISOString(),
      end.toISOString(),
    )
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error })
      return
    }
    setFeedback({ type: 'ok', text: 'Peron rezervasyonu çakışma olmadan güncellendi.' })
    setMovingWorkOrderId(null)
  }

  const handleConfirmApproveApt = () => {
    if (!approvingAptId) return
    const start = new Date(`${aptDate}T${aptStartTime}:00+03:00`)
    const end = new Date(start)
    end.setHours(end.getHours() + aptDurationHours)
    const res = approveAppointment(approvingAptId, aptBayId, start.toISOString(), end.toISOString())
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error })
      return
    }
    setFeedback({
      type: 'ok',
      text: 'Randevu talebi onaylandı ve peron takvimine kesin rezervasyon olarak yerleştirildi.',
    })
    setApprovingAptId(null)
  }

  return (
    <div className="space-y-5">
      {/* Header & View Switch */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Peron Takvimi & Randevular</h1>
          <p className="text-xs text-slate-400">
            Çok günlük PPF/seramik planlama • Saat dilimi: Europe/Istanbul • Çakışma korumalı
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#2A303C] bg-[#171A21] p-1">
          {(
            [
              { id: 'day', label: 'Günlük' },
              { id: 'week', label: 'Haftalık' },
              { id: 'month', label: 'Aylık' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setView(tab.id)}
              className={cn(
                'min-h-10 rounded-lg px-3.5 text-xs font-bold transition',
                view === tab.id ? 'bg-amber-500 text-slate-950' : 'text-slate-300',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div
          className={cn(
            'flex items-start gap-2 rounded-xl border p-3 text-xs',
            feedback.type === 'err'
              ? 'border-red-500/40 bg-red-500/15 text-red-200'
              : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200',
          )}
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Pending Appointment Requests (Not Yet Confirmed Bay Reservations) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-amber-300">
            Onay Bekleyen Randevu Talepleri ({pendingAppointments.length})
          </h2>
          <Link
            to={`/s/${state.organization.slug}/request`}
            className="text-xs font-semibold text-slate-300 hover:text-amber-300"
          >
            + Vitrinden Yeni Talep Simüle Et
          </Link>
        </div>

        {pendingAppointments.length === 0 ? (
          <div className="rounded-xl border border-[#2A303C] bg-[#171A21] p-4 text-xs text-slate-400">
            Bekleyen randevu talebi yok. Online vitrinden yeni talep oluşturabilirsiniz.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {pendingAppointments.map((apt) => {
              const serviceNames = state.services
                .filter((s) => apt.requestedServiceIds.includes(s.id))
                .map((s) => s.name)
              return (
                <div
                  key={apt.id}
                  className="rounded-2xl border border-amber-500/35 bg-[#171A21] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <PlateBadge plate={apt.guestPlateDisplay} size="sm" />
                      <h3 className="mt-1.5 text-sm font-bold text-white">
                        {apt.guestVehicleBrand} {apt.guestVehicleModel}
                      </h3>
                      <p className="text-xs text-slate-400">
                        {apt.guestName} • {apt.guestPhone}
                      </p>
                    </div>
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                      Onaysız Talep
                    </span>
                  </div>

                  <div className="rounded-xl bg-[#0F1115] p-2.5 text-xs space-y-1">
                    <p className="font-semibold text-slate-200">{serviceNames.join(' + ')}</p>
                    <p className="text-slate-400">
                      Talep Tarihi: <strong>{apt.requestedDate}</strong> saat{' '}
                      <strong>{apt.requestedTimeSlot}</strong>
                    </p>
                    {apt.customerNote && <p className="text-slate-400">Not: {apt.customerNote}</p>}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={!canApproveAppointments(state.activeRole)}
                      onClick={() => {
                        setApprovingAptId(apt.id)
                        setAptDate(apt.requestedDate)
                        setAptStartTime(apt.requestedTimeSlot)
                        setAptBayId('bay-ppf-2')
                        setFeedback(null)
                      }}
                      className="touch-target flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 text-xs font-bold text-slate-950 disabled:opacity-40"
                    >
                      <Check className="h-4 w-4" /> Onayla & Perona Al
                    </button>
                    <button
                      type="button"
                      disabled={!canApproveAppointments(state.activeRole)}
                      onClick={() => rejectAppointment(apt.id, 'Müsaitlik yok, alternatif önerildi.')}
                      className="touch-target flex items-center justify-center gap-1.5 rounded-xl border border-[#2A303C] bg-[#0F1115] text-xs font-semibold text-slate-300 disabled:opacity-40"
                    >
                      <X className="h-4 w-4" /> Reddet
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Approved Appointments Ready to Convert to Intake */}
      {approvedAppointments.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-bold text-emerald-300">
            Onaylı Randevular — Kabul Bekliyor ({approvedAppointments.length})
          </h2>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {approvedAppointments.map((apt) => {
              const bay = state.resources.find((r) => r.id === apt.approvedResourceId)
              return (
                <div
                  key={apt.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-[#171A21] p-3.5"
                >
                  <div className="text-xs space-y-1">
                    <div className="flex items-center gap-2">
                      <PlateBadge plate={apt.guestPlateDisplay} size="sm" />
                      <span className="font-bold text-white">
                        {apt.guestVehicleBrand} {apt.guestVehicleModel}
                      </span>
                    </div>
                    <p className="text-slate-400">
                      {apt.guestName} • {bay?.name} •{' '}
                      {apt.approvedStartAt ? formatDateTimeTR(apt.approvedStartAt) : apt.requestedDate}
                    </p>
                  </div>
                  <Link
                    to={`/app/intake?appointmentId=${apt.id}`}
                    className="touch-target inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 text-xs font-bold text-slate-950"
                  >
                    Araç Kabulüne Dönüştür <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Day Picker when in Day view */}
      {view === 'day' && (
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-amber-400" />
          <input
            type="date"
            value={selectedDay}
            onChange={(e) => setSelectedDay(e.target.value)}
            className="min-h-11 rounded-xl border border-[#2A303C] bg-[#171A21] px-3 text-sm text-white"
          />
        </div>
      )}

      {/* Bay Schedule Grid */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-white">Peron Doluluk Planı</h2>
        <div className="space-y-3">
          {state.resources
            .filter((r) => r.isActive)
            .map((bay) => {
              const bayBookings = activeBookings.filter((b) => b.resourceId === bay.id)
              return (
                <div
                  key={bay.id}
                  className="rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-3.5 w-3.5 rounded-full"
                        style={{ backgroundColor: bay.colorHex }}
                      />
                      <div>
                        <h3 className="text-sm font-bold text-white">{bay.name}</h3>
                        <p className="text-[11px] text-slate-400">{bay.description}</p>
                      </div>
                    </div>
                    <span className="rounded-lg bg-[#0F1115] px-2.5 py-1 text-[11px] font-semibold text-slate-300">
                      {bayBookings.length} aktif blok
                    </span>
                  </div>

                  {/* Multi-day strips */}
                  <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                    {visibleDays.map((dayStr) => {
                      const dayStart = `${dayStr}T00:00:00+03:00`
                      const dayEnd = `${dayStr}T23:59:59+03:00`
                      const hits = bayBookings.filter((b) =>
                        intervalsOverlap(b.startAt, b.endAt, dayStart, dayEnd),
                      )
                      return (
                        <div
                          key={dayStr}
                          className={cn(
                            'min-w-[104px] flex-1 rounded-xl border p-2 text-[11px]',
                            hits.length > 0
                              ? 'border-amber-500/40 bg-amber-500/10'
                              : 'border-[#2A303C] bg-[#0F1115]',
                          )}
                        >
                          <p className="font-mono font-bold text-slate-300">{dayStr.slice(5)}</p>
                          {hits.length === 0 ? (
                            <p className="mt-1 text-[10px] text-slate-500">Müsait</p>
                          ) : (
                            hits.map((h) => (
                              <p
                                key={h.id}
                                className="mt-1 truncate font-semibold text-amber-200"
                                title={h.title}
                              >
                                {h.title}
                              </p>
                            ))
                          )}
                        </div>
                      )
                    })}
                  </div>

                  {/* Active Booking Rows with Move Button */}
                  {bayBookings.length > 0 && (
                    <div className="space-y-1.5">
                      {bayBookings.map((bk) => (
                        <div
                          key={bk.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 py-2 text-xs"
                        >
                          <div>
                            <p className="font-bold text-white">{bk.title}</p>
                            <p className="flex items-center gap-1 text-[11px] text-slate-400">
                              <Clock className="h-3 w-3" />
                              {formatDateTimeTR(bk.startAt)} → {formatDateTimeTR(bk.endAt)}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {bk.workOrderId && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openMoveModal(bk.workOrderId!)}
                                  className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#2A303C] bg-[#171A21] px-2.5 text-[11px] font-semibold text-amber-300 hover:border-amber-500"
                                >
                                  <MoveHorizontal className="h-3.5 w-3.5" /> Peron Taşı
                                </button>
                                <Link
                                  to={`/app/work-orders/${bk.workOrderId}`}
                                  className="inline-flex min-h-9 items-center rounded-lg bg-[#1F242E] px-2.5 text-[11px] font-semibold text-white"
                                >
                                  Detay
                                </Link>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
        </div>
      </section>

      {/* Move Bay Modal (with Conflict Check) */}
      {movingWorkOrderId && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 sm:items-center">
          <div className="w-full max-w-md rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 space-y-3.5">
            <div className="flex items-center justify-between border-b border-[#2A303C] pb-2.5">
              <h3 className="text-sm font-bold text-white">İş Emrini Başka Perona / Tarihe Taşı</h3>
              <button
                type="button"
                onClick={() => setMovingWorkOrderId(null)}
                className="p-1 text-slate-400"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block text-slate-300">Hedef Peron</label>
                <select
                  value={moveBayId}
                  onChange={(e) => setMoveBayId(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white"
                >
                  {state.resources.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-slate-300">Başlangıç Tarihi</label>
                  <input
                    type="date"
                    value={moveStartDate}
                    onChange={(e) => setMoveStartDate(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-300">Saat</label>
                  <input
                    type="time"
                    value={moveStartTime}
                    onChange={(e) => setMoveStartTime(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-slate-300">Süre (Gün)</label>
                <select
                  value={moveDurationDays}
                  onChange={(e) => setMoveDurationDays(Number(e.target.value))}
                  className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white"
                >
                  <option value={1}>1 Gün</option>
                  <option value={2}>2 Gün</option>
                  <option value={3}>3 Gün</option>
                </select>
              </div>
              <button
                type="button"
                onClick={handleConfirmMove}
                className="touch-target w-full rounded-xl bg-amber-500 text-sm font-bold text-slate-950"
              >
                Çakışma Kontrolü Yap ve Taşı
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Approve Appointment Modal */}
      {approvingAptId && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 sm:items-center">
          <div className="w-full max-w-md rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 space-y-3.5">
            <div className="flex items-center justify-between border-b border-[#2A303C] pb-2.5">
              <h3 className="text-sm font-bold text-white">Randevuyu Onayla ve Perona Yerleştir</h3>
              <button
                type="button"
                onClick={() => setApprovingAptId(null)}
                className="p-1 text-slate-400"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block text-slate-300">Atanacak Peron</label>
                <select
                  value={aptBayId}
                  onChange={(e) => setAptBayId(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white"
                >
                  {state.resources.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-slate-300">Tarih</label>
                  <input
                    type="date"
                    value={aptDate}
                    onChange={(e) => setAptDate(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-300">Saat</label>
                  <input
                    type="time"
                    value={aptStartTime}
                    onChange={(e) => setAptStartTime(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-slate-300">Tahmini Süre</label>
                <select
                  value={aptDurationHours}
                  onChange={(e) => setAptDurationHours(Number(e.target.value))}
                  className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white"
                >
                  <option value={2}>2 Saat (Bakım)</option>
                  <option value={8}>1 Gün (8 Saat)</option>
                  <option value={16}>2 Gün (Seramik)</option>
                  <option value={24}>3 Gün (Tam PPF)</option>
                </select>
              </div>
              <button
                type="button"
                onClick={handleConfirmApproveApt}
                className="touch-target w-full rounded-xl bg-emerald-500 text-sm font-bold text-slate-950"
              >
                Randevuyu Kesinleştir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
