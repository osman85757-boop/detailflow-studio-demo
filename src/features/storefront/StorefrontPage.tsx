import { Link, useParams } from 'react-router-dom'
import {
  CalendarPlus,
  Clock,
  Instagram,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { formatCurrencyTRY } from '@/core/time/timeUtils'
import { buildWhatsAppClickToChatUrl } from '@/core/whatsapp/whatsappUtils'
import { DEMO_IMAGES } from '@/data/mock/seedData'
import { useDemoStore } from '@/data/mock/DemoStoreContext'

const PORTFOLIO_GALLERY = [
  { title: 'BMW 320i — 9H Seramik Final', url: DEMO_IMAGES.ceramicAfter },
  { title: 'Tam Araç 190 Mikron TPU PPF', url: DEMO_IMAGES.ppfProcess },
  { title: 'Toz İzoleli Stüdyo Kabul & Işık İnceleme', url: DEMO_IMAGES.bmwFront },
  { title: 'Boya Düzeltme Öncesi Yüzey Analizi', url: DEMO_IMAGES.bmwSideDetail },
]

export function StorefrontPage() {
  const { slug } = useParams<{ slug: string }>()
  const { state } = useDemoStore()
  const org = state.organization

  if (slug && slug !== org.slug) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-3">
        <h1 className="text-lg font-bold text-slate-900">Stüdyo sayfası bulunamadı</h1>
        <p className="text-sm text-slate-600">
          Bu demo ortamında örnek stüdyo adresi <span className="font-mono">/s/{org.slug}</span> olarak tanımlıdır.
        </p>
        <Link
          to={`/s/${org.slug}`}
          className="inline-flex min-h-11 items-center rounded-xl bg-slate-900 px-5 text-sm font-bold text-white"
        >
          {org.name} Vitrinine Git
        </Link>
      </div>
    )
  }

  const publicServices = state.services.filter((s) => s.isActive && s.showOnStorefront)
  const waUrl = buildWhatsAppClickToChatUrl(
    org.whatsappPhone,
    `Merhaba ${org.name}, aracım için detailing/koruma uygulamaları hakkında bilgi almak istiyorum.`,
  )

  return (
    <div className="space-y-6">
      {/* Studio Hero */}
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-[#111318] text-white shadow-xl">
        <div className="relative aspect-[16/9] w-full overflow-hidden">
          <img
            src={DEMO_IMAGES.ceramicAfter}
            alt={org.name}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111318] via-[#111318]/45 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-[11px] font-bold text-amber-300 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" /> Kurumsal Detailing Stüdyosu
            </span>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {org.name}
            </h1>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">{org.tagline}</p>
          </div>
        </div>

        <div className="space-y-4 p-5 sm:p-7">
          <p className="text-sm leading-relaxed text-slate-300">{org.description}</p>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Link
              to={`/s/${org.slug}/request`}
              className="touch-target flex items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-950 shadow-lg transition hover:opacity-95"
              style={{ backgroundColor: org.brandColor }}
            >
              <CalendarPlus className="h-5 w-5" /> Randevu Talebi Oluştur
            </Link>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="touch-target flex items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800/80 px-5 py-3.5 text-sm font-semibold text-white hover:bg-slate-700"
            >
              <MessageCircle className="h-5 w-5 text-emerald-400" /> WhatsApp ile Danış
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-400" /> Fotoğraflı Dijital Kabul
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-400" /> Canlı Araç Takip Bağlantısı
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-400" /> Dijital Garanti Karnesi
            </span>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-900">Hizmetlerimiz</h2>
          <span className="text-xs font-medium text-slate-500">Üyelik gerekmez</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {publicServices.map((srv) => (
            <div
              key={srv.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">{srv.name}</h3>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                    {srv.durationLabel}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-600">{srv.description}</p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-sm font-extrabold text-slate-900">
                  {srv.showPriceOnStorefront ? `${formatCurrencyTRY(srv.basePrice)}’den` : 'Araç Bazlı Teklif'}
                </span>
                <Link
                  to={`/s/${org.slug}/request?service=${srv.id}`}
                  className="text-xs font-bold text-amber-700 hover:underline"
                >
                  Talep Oluştur →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Portfolio */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-900">Stüdyodan Çalışmalar</h2>
        <div className="grid grid-cols-2 gap-3">
          {PORTFOLIO_GALLERY.map((item) => (
            <div
              key={item.title}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
            >
              <img
                src={item.url}
                alt={item.title}
                className="aspect-[16/10] w-full object-cover"
              />
              <p className="p-2.5 text-xs font-semibold text-slate-800">{item.title}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Working Hours & Contact */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Clock className="h-4 w-4 text-amber-600" /> Çalışma Saatleri
          </h3>
          {org.workingHours.map((wh) => (
            <div key={wh.days} className="flex justify-between text-xs">
              <span className="text-slate-600">{wh.days}</span>
              <span className="font-semibold text-slate-900">{wh.hours}</span>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5 text-xs">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <MapPin className="h-4 w-4 text-amber-600" /> Stüdyo İletişim
          </h3>
          <p className="text-slate-600">{org.address}</p>
          <div className="flex flex-wrap gap-3 pt-1 font-semibold text-slate-900">
            <span className="inline-flex items-center gap-1">
              <Phone className="h-3.5 w-3.5 text-amber-600" /> {org.phone}
            </span>
            <span className="inline-flex items-center gap-1">
              <Instagram className="h-3.5 w-3.5 text-amber-600" /> {org.socialLinks.instagram}
            </span>
          </div>
        </div>
      </section>
    </div>
  )
}
