import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  Search,
  ShieldAlert,
} from 'lucide-react'
import { PlateBadge } from '@/components/shared/PlateBadge'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { normalizePlate } from '@/core/plate/plateUtils'
import { formatDateTimeTR } from '@/core/time/timeUtils'
import { cn } from '@/core/utils/cn'
import {
  WORK_ORDER_PIPELINE,
  WORK_ORDER_STATUS_META,
  type WorkOrderStatus,
} from '@/data/contracts/types'
import { useDemoStore } from '@/data/mock/DemoStoreContext'

export function WorkBoardPage() {
  const { state, advanceWorkOrderStage, changeWorkOrderStatus } = useDemoStore()
  const [searchParams, setSearchParams] = useSearchParams()
  const initialFilter = (searchParams.get('status') as WorkOrderStatus | 'all' | null) ?? 'all'
  const [stageFilter, setStageFilter] = useState<WorkOrderStatus | 'all'>(initialFilter)
  const [query, setQuery] = useState('')
  const [undoBanner, setUndoBanner] = useState<{
    workOrderId: string
    plate: string
    prevStatus: WorkOrderStatus
    nextStatus: WorkOrderStatus
  } | null>(null)

  const filteredOrders = useMemo(() => {
    const normQuery = normalizePlate(query)
    const lowerQuery = query.trim().toLowerCase()

    return state.workOrders.filter((wo) => {
      if (stageFilter === 'all') {
        if (wo.status === 'cancelled') return false
      } else if (wo.status !== stageFilter) {
        return false
      }

      if (!lowerQuery) return true
      const vehicle = state.vehicles.find((v) => v.id === wo.vehicleId)
      const customer = state.customers.find((c) => c.id === wo.customerId)
      return (
        (vehicle && vehicle.plateNormalized.includes(normQuery)) ||
        (vehicle && `${vehicle.brand} ${vehicle.model}`.toLowerCase().includes(lowerQuery)) ||
        (customer && customer.fullName.toLowerCase().includes(lowerQuery)) ||
        wo.workOrderNumber.toLowerCase().includes(lowerQuery)
      )
    })
  }, [state.workOrders, state.vehicles, state.customers, stageFilter, query])

  const countsByStatus = useMemo(() => {
    const map: Record<string, number> = { all: 0 }
    for (const st of WORK_ORDER_PIPELINE) map[st] = 0
    for (const wo of state.workOrders) {
      if (wo.status !== 'cancelled') map.all = (map.all ?? 0) + 1
      map[wo.status] = (map[wo.status] ?? 0) + 1
    }
    return map
  }, [state.workOrders])

  const handleFilterChange = (next: WorkOrderStatus | 'all') => {
    setStageFilter(next)
    if (next === 'all') {
      searchParams.delete('status')
    } else {
      searchParams.set('status', next)
    }
    setSearchParams(searchParams, { replace: true })
  }

  const handleAdvance = (workOrderId: string, plate: string) => {
    const result = advanceWorkOrderStage(workOrderId)
    if (!result) return
    setUndoBanner({
      workOrderId,
      plate,
      prevStatus: result.prev,
      nextStatus: result.next,
    })
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Günlük İş Tahtası</h1>
          <p className="text-xs text-slate-400">
            Tek dokunuşla aşama ilerlet, her geçiş otomatik zaman damgalı geçmişe işlenir.
          </p>
        </div>
        <Link
          to="/app/intake"
          className="touch-target inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400"
        >
          <Camera className="h-4 w-4" /> Yeni Araç Kabul
        </Link>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Plaka, araç veya müşteri ara (ör. 34 BMW 320)..."
          className="min-h-12 w-full rounded-xl border border-[#2A303C] bg-[#171A21] pr-4 pl-10 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
        />
      </div>

      {/* Stage Filter Pills */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible">
        <button
          type="button"
          onClick={() => handleFilterChange('all')}
          className={cn(
            'min-h-10 shrink-0 rounded-xl border px-3.5 text-xs font-semibold transition',
            stageFilter === 'all'
              ? 'border-amber-400 bg-amber-500 text-slate-950'
              : 'border-[#2A303C] bg-[#171A21] text-slate-300',
          )}
        >
          Tümü ({countsByStatus.all ?? 0})
        </button>
        {WORK_ORDER_PIPELINE.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => handleFilterChange(st)}
            className={cn(
              'min-h-10 shrink-0 rounded-xl border px-3.5 text-xs font-semibold transition',
              stageFilter === st
                ? 'border-amber-400 bg-amber-500 text-slate-950'
                : 'border-[#2A303C] bg-[#171A21] text-slate-300',
            )}
          >
            {WORK_ORDER_STATUS_META[st].shortLabel} ({countsByStatus[st] ?? 0})
          </button>
        ))}
      </div>

      {/* Undo Snackbar */}
      {undoBanner && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-xs text-emerald-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              <strong>{undoBanner.plate}</strong> →{' '}
              <strong>{WORK_ORDER_STATUS_META[undoBanner.nextStatus].label}</strong> aşamasına alındı.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              changeWorkOrderStatus(undoBanner.workOrderId, undoBanner.prevStatus)
              setUndoBanner(null)
            }}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-emerald-500 px-3 font-bold text-slate-950"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Geri Al
          </button>
        </div>
      )}

      {/* Vehicle Work Order Cards */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#2A303C] bg-[#171A21] p-8 text-center">
          <p className="text-sm font-semibold text-white">Bu filtrede araç bulunamadı.</p>
          <p className="mt-1 text-xs text-slate-400">
            Yeni bir araç kabul edebilir veya filtreyi temizleyebilirsiniz.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredOrders.map((wo) => {
            const vehicle = state.vehicles.find((v) => v.id === wo.vehicleId)
            const customer = state.customers.find((c) => c.id === wo.customerId)
            const bay = state.resources.find((r) => r.id === wo.resourceId)
            const staff = state.staff.find((s) => s.id === wo.assignedStaffId)
            const meta = WORK_ORDER_STATUS_META[wo.status]
            const photoCount = state.mediaAssets.filter((m) => m.workOrderId === wo.id).length
            const pinCount = state.damagePins.filter((p) => p.workOrderId === wo.id).length
            const warranty = state.warranties.find((w) => w.workOrderId === wo.id)

            return (
              <article
                key={wo.id}
                className="flex flex-col justify-between rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <PlateBadge plate={vehicle?.plateDisplay ?? '—'} />
                        <span className="font-mono text-[11px] text-slate-500">
                          {wo.workOrderNumber}
                        </span>
                      </div>
                      <Link
                        to={`/app/work-orders/${wo.id}`}
                        className="block text-base font-bold text-white hover:text-amber-300"
                      >
                        {vehicle?.brand} {vehicle?.model}{' '}
                        {vehicle?.color && (
                          <span className="text-xs font-normal text-slate-400">• {vehicle.color}</span>
                        )}
                      </Link>
                    </div>
                    <StatusBadge status={wo.status} compact />
                  </div>

                  <div className="mt-3 space-y-1.5 rounded-xl bg-[#0F1115] p-3 text-xs">
                    <p className="font-semibold text-slate-200">
                      {wo.serviceNamesSnapshot.join(' + ')}
                    </p>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-slate-400">
                      <span>Müşteri: {customer?.fullName}</span>
                      <span>Peron: {bay?.name ?? '—'}</span>
                      <span>Usta: {staff?.fullName ?? '—'}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                      <span>Tahmini Teslim: {formatDateTimeTR(wo.estimatedEndAt)}</span>
                      <span>• {photoCount} fotoğraf</span>
                      {pinCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-amber-300">
                          <ShieldAlert className="h-3 w-3" /> {pinCount} hasar işareti
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Big Touch Actions */}
                <div className="mt-3.5 space-y-2">
                  {wo.status === 'ready_for_delivery' ? (
                    <Link
                      to={`/app/work-orders/${wo.id}?deliver=1`}
                      className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Teslim Et & Dijital Garanti Oluştur
                    </Link>
                  ) : meta.nextActionLabel ? (
                    <button
                      type="button"
                      onClick={() => handleAdvance(wo.id, vehicle?.plateDisplay ?? wo.workOrderNumber)}
                      className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-slate-950 active:scale-[0.99] hover:bg-amber-400"
                    >
                      <span>{meta.nextActionLabel}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : warranty ? (
                    <Link
                      to={`/w/${warranty.token}`}
                      className="touch-target flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-sm font-bold text-emerald-300 hover:bg-emerald-500/25"
                    >
                      Dijital Garanti Karnesini Aç <ExternalLink className="h-4 w-4" />
                    </Link>
                  ) : null}

                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to={`/app/work-orders/${wo.id}`}
                      className="touch-target flex items-center justify-center rounded-xl border border-[#2A303C] bg-[#1F242E] px-3 text-xs font-semibold text-white hover:border-slate-500"
                    >
                      İş Emri Detayı
                    </Link>
                    {wo.status === 'awaiting_approval' ? (
                      <Link
                        to={`/a/${wo.approvalToken}`}
                        className="touch-target flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
                      >
                        Müşteri Onay Ekranı <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    ) : (
                      <Link
                        to={`/t/${wo.trackingToken}`}
                        className="touch-target flex items-center justify-center gap-1.5 rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-xs font-semibold text-slate-200 hover:border-amber-500/50"
                      >
                        Canlı Takip <ExternalLink className="h-3.5 w-3.5 text-amber-400" />
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
