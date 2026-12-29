import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BellRing,
  CalendarClock,
  Camera,
  CheckCircle2,
  ExternalLink,
  KanbanSquare,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react'
import { PlateBadge } from '@/components/shared/PlateBadge'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { formatDateTimeTR } from '@/core/time/timeUtils'
import { useDemoStore } from '@/data/mock/DemoStoreContext'

export function DashboardPage() {
  const { state } = useDemoStore()

  const activeWorkOrders = state.workOrders.filter(
    (w) => w.status !== 'delivered' && w.status !== 'cancelled',
  )
  const awaitingApproval = activeWorkOrders.filter((w) => w.status === 'awaiting_approval')
  const pendingAppointments = state.appointments.filter((a) => a.status === 'pending_approval')
  const pendingReminders = state.reminders.filter(
    (r) => r.status === 'pending' || r.status === 'draft_opened',
  )

  const storagePercent = Math.min(
    100,
    Math.round((state.organization.storageUsedMb / state.organization.storageQuotaMb) * 100),
  )

  const sampleWarranty = state.warranties[0]
  const sampleTrackingWo = activeWorkOrders[0] ?? state.workOrders[0]

  return (
    <div className="space-y-5">
      {/* Hero & Primary CTA */}
      <section className="rounded-2xl border border-[#2A303C] bg-gradient-to-br from-[#171A21] via-[#171A21] to-[#1F242E] p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
              <Sparkles className="h-3 w-3" /> Günlük Operasyon Özeti
            </span>
            <h1 className="mt-2 text-xl font-bold tracking-tight text-white sm:text-2xl">
              {state.organization.name}
            </h1>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              Stüdyoda aktif <strong className="text-white">{activeWorkOrders.length} araç</strong>,{' '}
              onay bekleyen <strong className="text-amber-300">{pendingAppointments.length} randevu talebi</strong> var.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Link
              to="/app/intake"
              className="touch-target flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-400"
            >
              <Camera className="h-4 w-4" /> Yeni Araç Kabul (2 dk)
            </Link>
            <Link
              to="/app/board"
              className="touch-target flex items-center justify-center gap-2 rounded-xl border border-[#2A303C] bg-[#0F1115] px-4 py-3 text-sm font-semibold text-white hover:border-slate-500"
            >
              <KanbanSquare className="h-4 w-4 text-amber-400" /> İş Tahtasına Git
            </Link>
          </div>
        </div>
      </section>

      {/* BMW 320i Guided Demo Banner */}
      <section className="rounded-2xl border border-amber-500/35 bg-amber-500/8 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-xs font-bold tracking-wide text-amber-300 uppercase">
              Örnek Uçtan Uca Senaryo — BMW 320i (34 BMW 320)
            </p>
            <p className="text-xs leading-relaxed text-slate-300">
              Kerem Yılmaz’ın <strong>34 BMW 320</strong> plakalı BMW 320i aracı sistemde hazır. Araç kabulü başlatıp fotoğraf ve çizik işaretleyebilir, dijital müşteri onayını verip canlı takip ve garanti karnesine kadar tüm akışı test edebilirsin.
            </p>
          </div>
          <Link
            to="/app/intake?plate=34BMW320"
            className="touch-target inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/20 px-4 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-500/30"
          >
            34 BMW 320 Kabulünü Başlat <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* KPI Cards */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Link
          to="/app/board"
          className="rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 transition hover:border-slate-600"
        >
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Aktif Araç</span>
            <Wrench className="h-4 w-4 text-orange-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-white">{activeWorkOrders.length}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">Atölyede işlemde / sırada</p>
        </Link>

        <Link
          to="/app/board?status=awaiting_approval"
          className="rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 transition hover:border-amber-500/50"
        >
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Onay Bekleyen</span>
            <ShieldCheck className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-amber-300">{awaitingApproval.length}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">Müşteri kabul onayı</p>
        </Link>

        <Link
          to="/app/calendar"
          className="rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 transition hover:border-blue-500/50"
        >
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Randevu Talebi</span>
            <CalendarClock className="h-4 w-4 text-blue-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-blue-300">{pendingAppointments.length}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">Peron onayı bekliyor</p>
        </Link>

        <Link
          to="/app/reminders"
          className="rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 transition hover:border-emerald-500/50"
        >
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Bakım & İletişim</span>
            <BellRing className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-emerald-300">{pendingReminders.length}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">Bugün & yaklaşan bakım</p>
        </Link>
      </section>

      {/* Active Studio Vehicles */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">Stüdyodaki Aktif Araçlar</h2>
          <Link to="/app/board" className="text-xs font-semibold text-amber-400 hover:underline">
            Tüm İş Tahtası →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {activeWorkOrders.map((wo) => {
            const vehicle = state.vehicles.find((v) => v.id === wo.vehicleId)
            const customer = state.customers.find((c) => c.id === wo.customerId)
            const bay = state.resources.find((r) => r.id === wo.resourceId)
            const cover = state.mediaAssets.find((m) => m.workOrderId === wo.id)

            return (
              <Link
                key={wo.id}
                to={`/app/work-orders/${wo.id}`}
                className="group flex flex-col justify-between rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 transition hover:border-amber-500/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1.5">
                    <PlateBadge plate={vehicle?.plateDisplay ?? '—'} size="sm" />
                    <h3 className="text-sm font-bold text-white group-hover:text-amber-300">
                      {vehicle?.brand} {vehicle?.model}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {customer?.fullName} • {bay?.name ?? 'Peron Atanmadı'}
                    </p>
                  </div>
                  <StatusBadge status={wo.status} compact />
                </div>

                <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#2A303C] pt-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-slate-200">
                      {wo.serviceNamesSnapshot.join(' + ')}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Tahmini Teslim: {formatDateTimeTR(wo.estimatedEndAt)}
                    </p>
                  </div>
                  {cover && (
                    <img
                      src={cover.previewUrl}
                      alt={cover.label}
                      className="h-12 w-18 shrink-0 rounded-lg border border-[#2A303C] object-cover"
                    />
                  )}
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Customer Experience Quick Links & Storage Quota */}
      <section className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 space-y-3">
          <h2 className="text-sm font-bold text-white">Müşteri Ekranlarını Önizle (Üyeliksiz)</h2>
          <p className="text-xs text-slate-400">
            Müşterilerin uygulama indirmeden mobil tarayıcıdan gördüğü ekranları tek dokunuşla incele:
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Link
              to={`/s/${state.organization.slug}`}
              className="touch-target flex items-center justify-between rounded-xl border border-[#2A303C] bg-[#0F1115] px-3.5 py-2.5 text-xs font-semibold text-white hover:border-amber-500/50"
            >
              <span>Online İşletme Vitrini</span>
              <ExternalLink className="h-3.5 w-3.5 text-amber-400" />
            </Link>
            {sampleTrackingWo && (
              <Link
                to={`/t/${sampleTrackingWo.trackingToken}`}
                className="touch-target flex items-center justify-between rounded-xl border border-[#2A303C] bg-[#0F1115] px-3.5 py-2.5 text-xs font-semibold text-white hover:border-amber-500/50"
              >
                <span>Örnek Canlı Araç Takip</span>
                <ExternalLink className="h-3.5 w-3.5 text-amber-400" />
              </Link>
            )}
            {awaitingApproval[0] && (
              <Link
                to={`/a/${awaitingApproval[0].approvalToken}`}
                className="touch-target flex items-center justify-between rounded-xl border border-[#2A303C] bg-[#0F1115] px-3.5 py-2.5 text-xs font-semibold text-white hover:border-amber-500/50"
              >
                <span>Örnek Kabul Onay Ekranı</span>
                <ExternalLink className="h-3.5 w-3.5 text-amber-400" />
              </Link>
            )}
            {sampleWarranty && (
              <Link
                to={`/w/${sampleWarranty.token}`}
                className="touch-target flex items-center justify-between rounded-xl border border-[#2A303C] bg-[#0F1115] px-3.5 py-2.5 text-xs font-semibold text-white hover:border-emerald-500/50"
              >
                <span>Örnek Dijital Garanti Karnesi</span>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              </Link>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Medya Depolama Kotası (Demo)</h2>
            <span className="text-xs font-bold text-amber-300">
              {state.organization.storageUsedMb} MB / {state.organization.storageQuotaMb} MB (%{storagePercent})
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#0F1115]">
            <div
              className="h-full rounded-full bg-amber-500 transition-all"
              style={{ width: `${storagePercent}%` }}
            />
          </div>
          <p className="text-xs text-slate-400">
            Fotoğraflar istemci tarafında WebP’ye sıkıştırılır ve EXIF konum verisi temizlenir. Kullanım %80’e ulaştığında yönetici uyarılır ve Cloudflare R2 geçişi önerilir.
          </p>
        </div>
      </section>
    </div>
  )
}
