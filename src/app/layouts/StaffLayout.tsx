import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  BellRing,
  CalendarDays,
  Car,
  ExternalLink,
  KanbanSquare,
  LayoutDashboard,
  Menu,
  Plus,
  RotateCcw,
  Settings,
  Shield,
  Users,
  X,
} from 'lucide-react'
import { cn } from '@/core/utils/cn'
import { ROLE_LABELS, type UserRole } from '@/core/security/roles'
import { useDemoStore } from '@/data/mock/DemoStoreContext'

const DESKTOP_NAV = [
  { to: '/app', label: 'Ana Ekran', icon: LayoutDashboard, end: true },
  { to: '/app/board', label: 'Günlük İş Tahtası', icon: KanbanSquare },
  { to: '/app/intake', label: 'Araç Kabul (2 dk)', icon: Plus },
  { to: '/app/calendar', label: 'Peron Takvimi', icon: CalendarDays },
  { to: '/app/reminders', label: 'Bakım Hatırlatma', icon: BellRing },
  { to: '/app/settings', label: 'İşletme Ayarları', icon: Settings },
]

export function StaffLayout() {
  const { state, activeStaffName, setActiveRole, resetDemoData } = useDemoStore()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const location = useLocation()

  const pendingAppointmentsCount = state.appointments.filter(
    (a) => a.status === 'pending_approval',
  ).length
  const activeRemindersCount = state.reminders.filter(
    (r) => r.status === 'pending' || r.status === 'draft_opened',
  ).length

  return (
    <div className="min-h-screen bg-[#0F1115] text-[#F4F6FA] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-[#2A303C] lg:bg-[#13161C]">
        <div className="border-b border-[#2A303C] p-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 font-extrabold text-slate-950">
              DF
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">{state.organization.name}</p>
              <p className="truncate text-[11px] text-amber-400">
                {state.organization.platformName} • DEMO
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {DESKTOP_NAV.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center justify-between rounded-xl px-3.5 py-3 text-sm font-semibold transition-colors',
                    isActive
                      ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent',
                  )
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.to === '/app/calendar' && pendingAppointmentsCount > 0 && (
                  <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-slate-950">
                    {pendingAppointmentsCount}
                  </span>
                )}
                {item.to === '/app/reminders' && activeRemindersCount > 0 && (
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                    {activeRemindersCount}
                  </span>
                )}
              </NavLink>
            )
          })}

          <div className="my-3 border-t border-[#2A303C] pt-3">
            <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              Kayıtlar & Vitrin
            </p>
            <Link
              to={`/app/vehicles/${state.vehicles[0]?.id ?? 'veh-bmw'}`}
              className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/5 hover:text-white"
            >
              <Car className="h-4 w-4 text-slate-400" /> Araçlar ({state.vehicles.length})
            </Link>
            <Link
              to={`/app/customers/${state.customers[0]?.id ?? 'cust-bmw'}`}
              className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/5 hover:text-white"
            >
              <Users className="h-4 w-4 text-slate-400" /> Müşteriler ({state.customers.length})
            </Link>
            <Link
              to={`/s/${state.organization.slug}`}
              className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-amber-300 hover:bg-amber-500/10"
            >
              <ExternalLink className="h-4 w-4" /> Online Vitrini Gör
            </Link>
          </div>
        </nav>

        <div className="border-t border-[#2A303C] p-3 space-y-2.5">
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
              <Shield className="h-3.5 w-3.5 text-amber-400" /> Demo Aktif Rol
            </label>
            <select
              value={state.activeRole}
              onChange={(e) => setActiveRole(e.target.value as UserRole)}
              aria-label="Demo rol seçici"
              className="w-full rounded-lg border border-[#2A303C] bg-[#0F1115] px-2.5 py-2 text-xs font-medium text-white focus:border-amber-500 focus:outline-none"
            >
              {(Object.keys(ROLE_LABELS) as UserRole[]).map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role].label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-slate-500">Aktif personel: {activeStaffName}</p>
          </div>

          <button
            type="button"
            onClick={() => resetDemoData()}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#2A303C] bg-[#171A21] py-2 text-xs font-semibold text-slate-300 hover:border-amber-500/50 hover:text-amber-300"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Demo Verilerini Sıfırla
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Mobile/Compact Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[#2A303C] bg-[#0F1115]/95 px-3 py-2.5 backdrop-blur-md lg:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              to="/app"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 font-extrabold text-slate-950 lg:hidden"
            >
              DF
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-bold text-white lg:text-base">
                  {state.organization.name}
                </span>
                <span className="rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-400">
                  DEMO
                </span>
              </div>
              <p className="truncate text-[11px] text-slate-400">
                {activeStaffName} • {ROLE_LABELS[state.activeRole].label.split(' ')[0]}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Link
              to={`/s/${state.organization.slug}`}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#2A303C] bg-[#171A21] px-2.5 text-xs font-semibold text-amber-300 hover:border-amber-500/50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Vitrin</span>
            </Link>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2A303C] bg-[#171A21] text-slate-200 lg:hidden"
              aria-label="Menüyü aç"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-3 pt-4 pb-24 lg:px-6 lg:pb-10">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation (5 Thumb-Zone Tabs) */}
      <nav
        aria-label="Mobil ana navigasyon"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#2A303C] bg-[#13161C]/98 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <div className="grid grid-cols-5 items-center">
          <NavLink
            to="/app/board"
            className={({ isActive }) =>
              cn(
                'flex min-h-15 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold',
                isActive || location.pathname === '/app'
                  ? 'text-amber-400'
                  : 'text-slate-400',
              )
            }
          >
            <KanbanSquare className="h-5 w-5" />
            <span>Tahta</span>
          </NavLink>

          <NavLink
            to="/app/calendar"
            className={({ isActive }) =>
              cn(
                'relative flex min-h-15 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold',
                isActive ? 'text-amber-400' : 'text-slate-400',
              )
            }
          >
            <CalendarDays className="h-5 w-5" />
            <span>Takvim</span>
            {pendingAppointmentsCount > 0 && (
              <span className="absolute top-1.5 right-3 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-slate-950">
                {pendingAppointmentsCount}
              </span>
            )}
          </NavLink>

          <div className="flex items-center justify-center">
            <Link
              to="/app/intake"
              className="flex h-12 w-12 -translate-y-1.5 items-center justify-center rounded-2xl bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/25 active:scale-95"
              aria-label="Yeni araç kabul"
            >
              <Plus className="h-6 w-6 stroke-[2.75]" />
            </Link>
          </div>

          <NavLink
            to="/app/reminders"
            className={({ isActive }) =>
              cn(
                'relative flex min-h-15 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold',
                isActive ? 'text-amber-400' : 'text-slate-400',
              )
            }
          >
            <BellRing className="h-5 w-5" />
            <span>Bakım</span>
            {activeRemindersCount > 0 && (
              <span className="absolute top-1.5 right-3 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-slate-950">
                {activeRemindersCount}
              </span>
            )}
          </NavLink>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex min-h-15 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-slate-400"
          >
            <Menu className="h-5 w-5" />
            <span>Menü</span>
          </button>
        </div>
      </nav>

      {/* Mobile Menu Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/75 lg:hidden">
          <div className="flex h-full w-[86%] max-w-xs flex-col border-l border-[#2A303C] bg-[#13161C] p-4">
            <div className="flex items-center justify-between border-b border-[#2A303C] pb-3">
              <div>
                <p className="text-sm font-bold text-white">{state.organization.name}</p>
                <p className="text-[11px] text-amber-400">{state.organization.platformName}</p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="touch-target flex items-center justify-center rounded-xl text-slate-400"
                aria-label="Menüyü kapat"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex-1 space-y-1.5 overflow-y-auto">
              {[
                { to: '/app', label: 'İşletme Ana Ekranı', icon: LayoutDashboard },
                { to: '/app/board', label: 'Günlük İş Tahtası', icon: KanbanSquare },
                { to: '/app/intake', label: 'Fotoğraflı Araç Kabul', icon: Plus },
                { to: '/app/calendar', label: 'Peron Takvimi & Talepler', icon: CalendarDays },
                { to: '/app/reminders', label: 'Bakım Hatırlatma', icon: BellRing },
                { to: `/app/vehicles/${state.vehicles[0]?.id ?? 'veh-bmw'}`, label: 'Araç Detayları', icon: Car },
                { to: `/app/customers/${state.customers[0]?.id ?? 'cust-bmw'}`, label: 'Müşteri Kartları', icon: Users },
                { to: '/app/settings', label: 'İşletme Ayarları', icon: Settings },
                { to: `/s/${state.organization.slug}`, label: 'Online İşletme Vitrini', icon: ExternalLink },
              ].map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className="flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-200 hover:bg-white/5"
                  >
                    <Icon className="h-4 w-4 text-amber-400" />
                    {item.label}
                  </Link>
                )
              })}
            </div>

            <div className="space-y-3 border-t border-[#2A303C] pt-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                  Demo Rol Değiştirici
                </label>
                <select
                  value={state.activeRole}
                  onChange={(e) => setActiveRole(e.target.value as UserRole)}
                  className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-xs font-medium text-white"
                >
                  {(Object.keys(ROLE_LABELS) as UserRole[]).map((role) => (
                    <option key={role} value={role}>
                      {ROLE_LABELS[role].label}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetDemoData()
                  setDrawerOpen(false)
                }}
                className="touch-target flex w-full items-center justify-center gap-2 rounded-xl border border-[#2A303C] bg-[#171A21] text-xs font-semibold text-slate-200"
              >
                <RotateCcw className="h-4 w-4" /> Demo Verilerini Sıfırla
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
