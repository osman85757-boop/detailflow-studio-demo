import { useEffect } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { ArrowLeft, Phone, ShieldCheck } from 'lucide-react'
import { useDemoStore } from '@/data/mock/DemoStoreContext'

interface PublicLayoutProps {
  noIndex?: boolean
}

export function PublicLayout({ noIndex = false }: PublicLayoutProps) {
  const { state } = useDemoStore()

  useEffect(() => {
    if (!noIndex) return
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow, noarchive'
    document.head.appendChild(meta)
    return () => {
      document.head.removeChild(meta)
    }
  }, [noIndex])

  return (
    <div className="min-h-screen bg-[#F8F9FB] text-[#111827]">
      {/* Studio Brand Top Bar */}
      <header className="no-print border-b border-slate-800 bg-[#111318] text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-3.5">
          <Link to={`/s/${state.organization.slug}`} className="flex min-w-0 items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-extrabold text-slate-950"
              style={{ backgroundColor: state.organization.brandColor }}
            >
              AX
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-white">
                {state.organization.name}
              </p>
              <p className="truncate text-[11px] text-slate-400">
                {state.organization.city} • Profesyonel Boya Koruma & Detailing
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <a
              href={`tel:${state.organization.phone.replace(/\s/g, '')}`}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 text-xs font-semibold text-white hover:bg-slate-700"
            >
              <Phone className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline">Ara</span>
            </a>
            <Link
              to="/app/board"
              className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-amber-500/40 bg-amber-500/15 px-2.5 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/25"
              title="Demo İşletme Paneline Dön"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Panel</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 py-6 pb-16">
        <Outlet />
      </main>

      <footer className="no-print border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-1.5 px-4">
          <div className="flex items-center gap-1.5 font-medium text-slate-700">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>
              {state.organization.name} • {state.organization.platformName} Altyapısı (Demo)
            </span>
          </div>
          {noIndex && (
            <p className="text-[11px] text-slate-400">
              Bu sayfa kişiye özel korumalı bağlantı ile görüntülenmektedir ve arama motorlarına kapalıdır.
            </p>
          )}
        </div>
      </footer>
    </div>
  )
}
