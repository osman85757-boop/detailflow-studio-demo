import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Award, Camera, Car, History, Plus, Search, UserCheck } from 'lucide-react'
import { PlateBadge } from '@/components/shared/PlateBadge'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { normalizePlate } from '@/core/plate/plateUtils'
import { formatDateTR, formatDateTimeTR } from '@/core/time/timeUtils'
import { useDemoStore } from '@/data/mock/DemoStoreContext'

export function VehicleDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { state, createVehicle, transferVehicleOwnership } = useDemoStore()

  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [plate, setPlate] = useState('')
  const [brand, setBrand] = useState('')
  const [model, setModel] = useState('')
  const [color, setColor] = useState('')
  const [customerId, setCustomerId] = useState(state.customers[0]?.id ?? '')
  const [error, setError] = useState<string | null>(null)

  const vehicle = state.vehicles.find((v) => v.id === id) ?? state.vehicles[0]
  const normSearch = normalizePlate(search)
  const filteredVehicles = state.vehicles.filter((v) => {
    if (!search.trim()) return true
    return (
      v.plateNormalized.includes(normSearch) ||
      `${v.brand} ${v.model}`.toLowerCase().includes(search.toLowerCase())
    )
  })

  if (!vehicle) {
    return <p className="text-sm text-slate-400">Kayıtlı araç bulunamadı.</p>
  }

  const currentOwner = state.customers.find((c) => c.id === vehicle.currentCustomerId)
  const workOrders = state.workOrders.filter((w) => w.vehicleId === vehicle.id)
  const warranties = state.warranties.filter((w) => w.vehicleId === vehicle.id)
  const photos = state.mediaAssets.filter((m) => m.vehicleId === vehicle.id)

  const handleCreateVehicle = () => {
    setError(null)
    if (!plate.trim() || !brand.trim() || !model.trim() || !customerId) {
      setError('Plaka, marka, model ve müşteri seçimi zorunludur.')
      return
    }
    const res = createVehicle({ plate, brand, model, color, customerId })
    if (!res.ok) {
      setError(res.error)
      return
    }
    setShowAdd(false)
    setPlate('')
    setBrand('')
    setModel('')
    setColor('')
    navigate(`/app/vehicles/${res.vehicle.id}`)
  }

  return (
    <div className="space-y-5">
      {/* Header & Quick Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Araç Detay & İşlem Geçmişi</h1>
          <p className="text-xs text-slate-400">
            Plaka bazlı arama, sahip değişimi tarihçesi ve tüm geçmiş uygulamalar.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="touch-target inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950"
        >
          <Plus className="h-4 w-4" /> Yeni Araç Ekle
        </button>
      </div>

      {/* Add Vehicle Inline Form */}
      {showAdd && (
        <div className="rounded-2xl border border-amber-500/40 bg-[#171A21] p-4 space-y-3">
          <h2 className="text-sm font-bold text-amber-300">Yeni Araç Oluştur</h2>
          {error && <p className="text-xs text-red-300">{error}</p>}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              value={plate}
              onChange={(e) => setPlate(e.target.value)}
              placeholder="Plaka (ör. 34 XYZ 789)"
              className="min-h-11 rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white uppercase"
            />
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="min-h-11 rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white"
            >
              {state.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} ({c.phone})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Marka"
              className="min-h-11 rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white"
            />
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="Model"
              className="min-h-11 rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white"
            />
            <input
              type="text"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="Renk (Opsiyonel)"
              className="min-h-11 rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white"
            />
          </div>
          <button
            type="button"
            onClick={handleCreateVehicle}
            className="touch-target w-full rounded-xl bg-amber-500 text-sm font-bold text-slate-950"
          >
            Aracı Kaydet
          </button>
        </div>
      )}

      {/* Quick Plate Search Switcher */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Plaka veya marka/model ile araç değiştir..."
            className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#171A21] pr-4 pl-10 text-xs text-white"
          />
        </div>
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {filteredVehicles.map((v) => (
            <Link
              key={v.id}
              to={`/app/vehicles/${v.id}`}
              className={`shrink-0 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                v.id === vehicle.id
                  ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                  : 'border-[#2A303C] bg-[#171A21] text-slate-300'
              }`}
            >
              {v.plateDisplay} • {v.brand} {v.model}
            </Link>
          ))}
        </div>
      </div>

      {/* Main Vehicle Profile Card */}
      <section className="rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <PlateBadge plate={vehicle.plateDisplay} size="lg" />
            <h2 className="text-xl font-bold text-white">
              {vehicle.brand} {vehicle.model}
            </h2>
            <p className="text-xs text-slate-400">
              {vehicle.modelYear ?? '—'} • {vehicle.color ?? 'Renk belirtilmedi'} • Normalize:{' '}
              <span className="font-mono text-slate-300">{vehicle.plateNormalized}</span>
            </p>
          </div>
          <Link
            to={`/app/intake?plate=${vehicle.plateNormalized}`}
            className="touch-target inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950"
          >
            <Camera className="h-4 w-4" /> Bu Araç İçin Kabul Başlat
          </Link>
        </div>

        {/* Owner & Ownership Transfer */}
        <div className="rounded-xl border border-[#2A303C] bg-[#0F1115] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <UserCheck className="h-4 w-4 text-emerald-400" />
              <span className="text-slate-400">Güncel Araç Sahibi:</span>
              <Link
                to={`/app/customers/${currentOwner?.id}`}
                className="font-bold text-amber-300 hover:underline"
              >
                {currentOwner?.fullName} ({currentOwner?.phone})
              </Link>
            </div>
            <select
              aria-label="Araç el değiştirdiğinde yeni sahip ata"
              value={vehicle.currentCustomerId}
              onChange={(e) => transferVehicleOwnership(vehicle.id, e.target.value)}
              className="rounded-lg border border-[#2A303C] bg-[#171A21] px-2.5 py-1.5 text-xs text-white"
            >
              {state.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  Sahip Değiştir: {c.fullName}
                </option>
              ))}
            </select>
          </div>
          {vehicle.ownershipHistory.length > 1 && (
            <p className="text-[11px] text-slate-400">
              Sahip geçmişi: {vehicle.ownershipHistory.length} kayıt (önceki sahibin özel notları yeni müşteriye gizli kalır).
            </p>
          )}
        </div>
      </section>

      {/* Work Orders History */}
      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-white">
          <History className="h-4 w-4 text-amber-400" /> İş Emri Geçmişi ({workOrders.length})
        </h3>
        {workOrders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#2A303C] bg-[#171A21] p-6 text-center text-xs text-slate-400">
            <Car className="mx-auto mb-2 h-6 w-6 text-slate-500" />
            Bu araç için henüz iş emri açılmamış. Yukarıdaki butonla 2 dakikalık araç kabulünü başlatabilirsiniz.
          </div>
        ) : (
          <div className="space-y-2.5">
            {workOrders.map((wo) => (
              <Link
                key={wo.id}
                to={`/app/work-orders/${wo.id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 hover:border-amber-500/50"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-amber-300">
                      {wo.workOrderNumber}
                    </span>
                    <span className="text-xs text-slate-400">
                      {formatDateTimeTR(wo.createdAt)} • {wo.odometerKm.toLocaleString('tr-TR')} km
                    </span>
                  </div>
                  <p className="text-sm font-bold text-white">
                    {wo.serviceNamesSnapshot.join(' + ')}
                  </p>
                </div>
                <StatusBadge status={wo.status} />
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Warranties */}
      {warranties.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <Award className="h-4 w-4 text-emerald-400" /> Dijital Garanti Kayıtları
          </h3>
          {warranties.map((w) => (
            <Link
              key={w.id}
              to={`/w/${w.token}`}
              className="flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-[#171A21] p-4 hover:border-emerald-400"
            >
              <div className="text-xs space-y-1">
                <p className="font-mono font-bold text-emerald-300">{w.certificateCode}</p>
                <p className="text-slate-300">
                  Geçerlilik: {formatDateTR(w.warrantyStartDate)} – {formatDateTR(w.warrantyEndDate)}
                </p>
                <p className="text-slate-400">Sonraki Bakım: {w.nextMaintenanceDate}</p>
              </div>
              <span className="rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950">
                Karneyi Gör
              </span>
            </Link>
          ))}
        </section>
      )}

      {/* Photo Archive */}
      {photos.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="text-sm font-bold text-white">Araç Fotoğraf Arşivi ({photos.length})</h3>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {photos.map((m) => (
              <div
                key={m.id}
                className="overflow-hidden rounded-xl border border-[#2A303C] bg-[#171A21]"
              >
                <img
                  src={m.previewUrl}
                  alt={m.label}
                  className="aspect-[16/10] w-full object-cover"
                />
                <div className="p-2 text-[11px]">
                  <p className="truncate font-semibold text-white">{m.label}</p>
                  <p className="text-slate-400">{formatDateTimeTR(m.capturedAtServer)}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
