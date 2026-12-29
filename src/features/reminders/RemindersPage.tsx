import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BellRing, CalendarClock, CheckCircle2, Clock, MessageCircle } from 'lucide-react'
import { PlateBadge } from '@/components/shared/PlateBadge'
import { WhatsAppPreviewModal } from '@/components/shared/WhatsAppPreviewModal'
import { canManageReminders } from '@/core/security/roles'
import { diffCalendarDaysFromToday } from '@/core/time/timeUtils'
import { cn } from '@/core/utils/cn'
import { whatsappTemplates } from '@/core/whatsapp/whatsappUtils'
import type { ReminderStatus, ReminderTask } from '@/data/contracts/types'
import { useDemoStore } from '@/data/mock/DemoStoreContext'

type ReminderBucket = 'today' | 'upcoming' | 'overdue' | 'tomorrow_apt' | 'all'

const STATUS_BADGE: Record<ReminderStatus, { label: string; cls: string }> = {
  pending: { label: 'Bekliyor', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  draft_opened: { label: 'WhatsApp Açıldı', cls: 'bg-blue-500/15 text-blue-300 border-blue-500/30' },
  sent_confirmed: {
    label: 'Gönderildi Onaylandı',
    cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  snoozed: { label: 'Ertelendi', cls: 'bg-slate-600/20 text-slate-300 border-slate-500/30' },
  completed: { label: 'Randevuya Dönüştü', cls: 'bg-emerald-600/20 text-emerald-200 border-emerald-500/40' },
}

export function RemindersPage() {
  const {
    state,
    markReminderWhatsappOpened,
    markReminderSentConfirmed,
    snoozeReminder,
  } = useDemoStore()

  const [bucket, setBucket] = useState<ReminderBucket>('all')
  const [activeReminder, setActiveReminder] = useState<ReminderTask | null>(null)
  const canAct = canManageReminders(state.activeRole)

  const categorized = useMemo(() => {
    const today: ReminderTask[] = []
    const upcoming: ReminderTask[] = []
    const overdue: ReminderTask[] = []
    const tomorrowApt: ReminderTask[] = []

    for (const r of state.reminders) {
      if (r.reminderType === 'appointment_tomorrow') {
        tomorrowApt.push(r)
        continue
      }
      const diff = diffCalendarDaysFromToday(r.dueDate)
      if (diff === 0) today.push(r)
      else if (diff < 0) overdue.push(r)
      else upcoming.push(r)
    }
    return { today, upcoming, overdue, tomorrowApt }
  }, [state.reminders])

  const visibleList = useMemo(() => {
    if (bucket === 'today') return categorized.today
    if (bucket === 'upcoming') return categorized.upcoming
    if (bucket === 'overdue') return categorized.overdue
    if (bucket === 'tomorrow_apt') return categorized.tomorrowApt
    return state.reminders
  }, [bucket, categorized, state.reminders])

  const activeCustomer = activeReminder
    ? state.customers.find((c) => c.id === activeReminder.customerId)
    : null
  const activeVehicle = activeReminder
    ? state.vehicles.find((v) => v.id === activeReminder.vehicleId)
    : null

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-white">Bakım Hatırlatma & Tekrar Satış</h1>
        <p className="text-xs text-slate-400">
          Seramik bakım yıkaması, PPF kontrolü ve randevu teyidi için WhatsApp Click-to-Chat (wa.me) akışı.
        </p>
      </div>

      {/* 4 Required Category Tabs + All */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {[
          { id: 'all' as const, label: `Tümü (${state.reminders.length})` },
          { id: 'today' as const, label: `Bugün İletişim (${categorized.today.length})` },
          { id: 'upcoming' as const, label: `Yaklaşanlar (${categorized.upcoming.length})` },
          { id: 'overdue' as const, label: `Gecikenler (${categorized.overdue.length})` },
          { id: 'tomorrow_apt' as const, label: `Yarın Randevusu (${categorized.tomorrowApt.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setBucket(tab.id)}
            className={cn(
              'min-h-10 shrink-0 rounded-xl border px-3.5 text-xs font-bold transition',
              bucket === tab.id
                ? 'border-amber-400 bg-amber-500 text-slate-950'
                : 'border-[#2A303C] bg-[#171A21] text-slate-300',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Transparent Click-to-Chat Notice */}
      <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-200">
        <strong>Not:</strong> İlk sürümde ücretli WhatsApp API kullanılmaz. Mesajlar kişiye özel olarak hazırlanır; personel WhatsApp sohbetinde gönder düğmesine bastıktan sonra <strong>"Gönderildi Onayla"</strong> ile durumu kapatır.
      </div>

      {/* Reminder Cards */}
      {visibleList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#2A303C] bg-[#171A21] p-8 text-center text-xs text-slate-400">
          <BellRing className="mx-auto mb-2 h-6 w-6 text-slate-500" />
          Bu kategoride hatırlatma bulunmuyor.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {visibleList.map((rem) => {
            const customer = state.customers.find((c) => c.id === rem.customerId)
            const vehicle = state.vehicles.find((v) => v.id === rem.vehicleId)
            const statusMeta = STATUS_BADGE[rem.status]
            const diff = diffCalendarDaysFromToday(rem.dueDate)

            return (
              <article
                key={rem.id}
                className="flex flex-col justify-between rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <PlateBadge plate={vehicle?.plateDisplay ?? '—'} size="sm" />
                      <h2 className="text-sm font-bold text-white">{rem.title}</h2>
                    </div>
                    <span
                      className={cn(
                        'rounded-full border px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap',
                        statusMeta.cls,
                      )}
                    >
                      {statusMeta.label}
                    </span>
                  </div>

                  <div className="rounded-xl bg-[#0F1115] p-3 text-xs space-y-1">
                    <p className="font-semibold text-slate-200">
                      <Link
                        to={`/app/customers/${customer?.id}`}
                        className="text-amber-300 hover:underline"
                      >
                        {customer?.fullName}
                      </Link>{' '}
                      • {customer?.phone}
                    </p>
                    <p className="text-slate-400">
                      {vehicle?.brand} {vehicle?.model}
                    </p>
                    <p className="flex items-center gap-1.5 text-[11px] text-slate-300">
                      <CalendarClock className="h-3.5 w-3.5 text-amber-400" />
                      Tarih: <strong>{rem.dueDate}</strong>{' '}
                      {diff < 0 && <span className="text-red-400">({Math.abs(diff)} gün gecikti)</span>}
                      {diff === 0 && <span className="text-amber-300">(Bugün)</span>}
                      {diff > 0 && <span className="text-emerald-300">({diff} gün kaldı)</span>}
                    </p>
                    {rem.note && <p className="text-[11px] text-slate-400">{rem.note}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={!canAct}
                    onClick={() => setActiveReminder(rem)}
                    className="touch-target flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-40"
                  >
                    <MessageCircle className="h-4 w-4" /> WhatsApp Mesajı Hazırla
                  </button>

                  {rem.status === 'sent_confirmed' ? (
                    <span className="touch-target flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-xs font-bold text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" /> İletişim Tamamlandı
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAct}
                      onClick={() => snoozeReminder(rem.id, 7)}
                      className="touch-target flex items-center justify-center gap-1.5 rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-xs font-semibold text-slate-300 hover:border-slate-500 disabled:opacity-40"
                    >
                      <Clock className="h-4 w-4" /> 7 Gün Ertele
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {activeReminder && activeCustomer && activeVehicle && (
        <WhatsAppPreviewModal
          open
          customerName={activeCustomer.fullName}
          phone={activeCustomer.phone}
          message={whatsappTemplates.maintenanceReminder({
            customerName: activeCustomer.fullName,
            plate: activeVehicle.plateDisplay,
            vehicleLabel: `${activeVehicle.brand} ${activeVehicle.model}`,
            serviceLabel: activeReminder.title,
            studioName: state.organization.name,
          })}
          onClose={() => setActiveReminder(null)}
          onOpened={() => markReminderWhatsappOpened(activeReminder.id)}
          onConfirmedSent={() => markReminderSentConfirmed(activeReminder.id)}
        />
      )}
    </div>
  )
}
