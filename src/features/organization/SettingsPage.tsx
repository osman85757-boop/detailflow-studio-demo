import { useState } from 'react'
import { Check, Plus, RotateCcw, Shield, Sparkles } from 'lucide-react'
import { canManageSettings, ROLE_LABELS, type UserRole } from '@/core/security/roles'
import { formatCurrencyTRY } from '@/core/time/timeUtils'
import { useDemoStore } from '@/data/mock/DemoStoreContext'

export function SettingsPage() {
  const {
    state,
    setActiveRole,
    updateOrganization,
    addService,
    toggleServiceActive,
    addBayResource,
    toggleBayActive,
    resetDemoData,
  } = useDemoStore()

  const canEdit = canManageSettings(state.activeRole)
  const [name, setName] = useState(state.organization.name)
  const [phone, setPhone] = useState(state.organization.phone)
  const [whatsappPhone, setWhatsappPhone] = useState(state.organization.whatsappPhone)
  const [address, setAddress] = useState(state.organization.address)
  const [brandColor, setBrandColor] = useState(state.organization.brandColor)
  const [warrantyTerms, setWarrantyTerms] = useState(state.organization.defaultWarrantyTerms)
  const [savedBanner, setSavedBanner] = useState(false)

  // Add service form
  const [srvName, setSrvName] = useState('')
  const [srvDuration, setSrvDuration] = useState('1 İş Günü')
  const [srvPrice, setSrvPrice] = useState('15000')

  // Add bay form
  const [bayName, setBayName] = useState('')
  const [bayDesc, setBayDesc] = useState('')

  const handleSaveProfile = () => {
    updateOrganization({
      name: name.trim() || state.organization.name,
      phone: phone.trim(),
      whatsappPhone: whatsappPhone.trim(),
      address: address.trim(),
      brandColor,
      defaultWarrantyTerms: warrantyTerms,
    })
    setSavedBanner(true)
    setTimeout(() => setSavedBanner(false), 2500)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">İşletme Ayarları</h1>
          <p className="text-xs text-slate-400">
            Profil, hizmet kataloğu, peronlar, garanti metinleri ve demo veri yönetimi.
          </p>
        </div>
        <button
          type="button"
          onClick={() => resetDemoData()}
          className="touch-target inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 text-xs font-bold text-amber-300 hover:bg-amber-500/20"
        >
          <RotateCcw className="h-4 w-4" /> Demo Verilerini Sıfırla
        </button>
      </div>

      {/* Role Simulator Card */}
      <section className="rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-amber-400" />
          <h2 className="text-sm font-bold text-white">Personel ve Demo Rol Simülatörü</h2>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {(Object.keys(ROLE_LABELS) as UserRole[]).map((role) => {
            const member = state.staff.find((s) => s.role === role)
            const active = state.activeRole === role
            return (
              <button
                key={role}
                type="button"
                onClick={() => setActiveRole(role)}
                className={`rounded-xl border p-3 text-left transition ${
                  active
                    ? 'border-amber-400 bg-amber-500/15'
                    : 'border-[#2A303C] bg-[#0F1115] hover:border-slate-500'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">{ROLE_LABELS[role].label}</span>
                  {active && <Check className="h-4 w-4 text-amber-400" />}
                </div>
                <p className="mt-0.5 text-[11px] text-amber-300">{member?.fullName}</p>
                <p className="mt-1 text-[11px] text-slate-400">{ROLE_LABELS[role].description}</p>
              </button>
            )
          })}
        </div>
        {!canEdit && (
          <p className="rounded-lg bg-amber-500/10 p-2.5 text-xs text-amber-200">
            Aktif rolünüz ({ROLE_LABELS[state.activeRole].label}) salt okunur ayar görünümündedir. Düzenleme için Owner veya Manager rolüne geçin.
          </p>
        )}
      </section>

      {/* Organization Profile */}
      <section className="rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 space-y-3.5">
        <h2 className="text-sm font-bold text-white">İşletme Profili & Marka Kimliği</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-400">İşletme Adı</label>
            <input
              type="text"
              disabled={!canEdit}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white disabled:opacity-50"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Vitrin Marka Rengi</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                disabled={!canEdit}
                value={brandColor}
                onChange={(e) => setBrandColor(e.target.value)}
                className="h-11 w-14 cursor-pointer rounded-xl border border-[#2A303C] bg-[#0F1115] p-1"
              />
              <span className="font-mono text-xs text-slate-300">{brandColor}</span>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Telefon</label>
            <input
              type="text"
              disabled={!canEdit}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white disabled:opacity-50"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">WhatsApp Hattı</label>
            <input
              type="text"
              disabled={!canEdit}
              value={whatsappPhone}
              onChange={(e) => setWhatsappPhone(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white disabled:opacity-50"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-400">Adres</label>
          <input
            type="text"
            disabled={!canEdit}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white disabled:opacity-50"
          />
        </div>

        <label className="flex items-center gap-2.5 rounded-xl border border-[#2A303C] bg-[#0F1115] p-3 text-xs text-slate-200">
          <input
            type="checkbox"
            disabled={!canEdit}
            checked={state.organization.maskPlateOnTracking}
            onChange={(e) => updateOrganization({ maskPlateOnTracking: e.target.checked })}
            className="h-4 w-4 accent-amber-500"
          />
          <span>
            Canlı araç takip sayfasında plakayı maskele (ör. <span className="font-mono">34 *** 320</span>)
          </span>
        </label>

        <div>
          <label className="mb-1 block text-xs text-slate-400">
            Varsayılan İşletme Garanti Koşulları (Dijital Karnede Görünür)
          </label>
          <textarea
            rows={3}
            disabled={!canEdit}
            value={warrantyTerms}
            onChange={(e) => setWarrantyTerms(e.target.value)}
            className="w-full rounded-xl border border-[#2A303C] bg-[#0F1115] p-3 text-xs text-white disabled:opacity-50"
          />
        </div>

        <button
          type="button"
          disabled={!canEdit}
          onClick={handleSaveProfile}
          className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 text-sm font-bold text-slate-950 disabled:opacity-40"
        >
          <Sparkles className="h-4 w-4" /> {savedBanner ? '✓ Ayarlar Kaydedildi' : 'Profil & Garanti Ayarlarını Kaydet'}
        </button>
      </section>

      {/* Services & Bays */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 space-y-3">
          <h2 className="text-sm font-bold text-white">Hizmet Kataloğu ({state.services.length})</h2>
          <div className="space-y-2">
            {state.services.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#2A303C] bg-[#0F1115] p-3 text-xs"
              >
                <div>
                  <p className="font-bold text-white">{s.name}</p>
                  <p className="text-slate-400">
                    {s.durationLabel} • {formatCurrencyTRY(s.basePrice)}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => toggleServiceActive(s.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    s.isActive
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-slate-700 text-slate-400'
                  }`}
                >
                  {s.isActive ? 'Aktif' : 'Pasif'}
                </button>
              </div>
            ))}
          </div>

          {canEdit && (
            <div className="space-y-2 border-t border-[#2A303C] pt-3">
              <input
                type="text"
                value={srvName}
                onChange={(e) => setSrvName(e.target.value)}
                placeholder="Yeni hizmet adı (ör. Cam Filmi)"
                className="min-h-10 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={srvDuration}
                  onChange={(e) => setSrvDuration(e.target.value)}
                  placeholder="Süre (ör. 4 Saat)"
                  className="min-h-10 rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-xs text-white"
                />
                <input
                  type="number"
                  value={srvPrice}
                  onChange={(e) => setSrvPrice(e.target.value)}
                  placeholder="Fiyat (TRY)"
                  className="min-h-10 rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-xs text-white"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!srvName.trim()) return
                  addService({
                    name: srvName.trim(),
                    category: 'polish',
                    description: 'Özel stüdyo uygulaması.',
                    estimatedDurationHours: 6,
                    durationLabel: srvDuration || '1 İş Günü',
                    basePrice: Number(srvPrice) || undefined,
                    showPriceOnStorefront: true,
                    showOnStorefront: true,
                    defaultWarrantyMonths: 24,
                    defaultMaintenanceIntervalDays: 180,
                    isActive: true,
                  })
                  setSrvName('')
                }}
                className="touch-target flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 text-xs font-bold text-amber-300"
              >
                <Plus className="h-4 w-4" /> Hizmet Ekle
              </button>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 space-y-3">
          <h2 className="text-sm font-bold text-white">Uygulama Peronları ({state.resources.length})</h2>
          <div className="space-y-2">
            {state.resources.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#2A303C] bg-[#0F1115] p-3 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: r.colorHex }} />
                  <div>
                    <p className="font-bold text-white">{r.name}</p>
                    <p className="text-slate-400">{r.description}</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => toggleBayActive(r.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    r.isActive
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-slate-700 text-slate-400'
                  }`}
                >
                  {r.isActive ? 'Aktif' : 'Pasif'}
                </button>
              </div>
            ))}
          </div>

          {canEdit && (
            <div className="space-y-2 border-t border-[#2A303C] pt-3">
              <input
                type="text"
                value={bayName}
                onChange={(e) => setBayName(e.target.value)}
                placeholder="Yeni peron adı (ör. Boya Koruma Odası 3)"
                className="min-h-10 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-xs text-white"
              />
              <input
                type="text"
                value={bayDesc}
                onChange={(e) => setBayDesc(e.target.value)}
                placeholder="Açıklama"
                className="min-h-10 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (!bayName.trim()) return
                  addBayResource({
                    name: bayName.trim(),
                    description: bayDesc.trim() || 'Özel uygulama alanı',
                    colorHex: '#06B6D4',
                    isActive: true,
                  })
                  setBayName('')
                  setBayDesc('')
                }}
                className="touch-target flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 text-xs font-bold text-amber-300"
              >
                <Plus className="h-4 w-4" /> Peron Ekle
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
