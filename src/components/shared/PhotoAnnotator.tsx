import React, { useState } from 'react'
import { AlertTriangle, Check, MapPin, Plus, X } from 'lucide-react'
import { cn } from '@/core/utils/cn'
import {
  DEFECT_TYPE_LABELS,
  type DamagePin,
  type DefectType,
} from '@/data/contracts/types'

interface PhotoAnnotatorProps {
  imageUrl: string
  imageLabel: string
  pins: Pick<DamagePin, 'id' | 'defectType' | 'zoneLabel' | 'posX' | 'posY' | 'note'>[]
  editable?: boolean
  theme?: 'dark' | 'light'
  onAddPin?: (pin: {
    defectType: DefectType
    zoneLabel: string
    posX: number
    posY: number
    note: string
  }) => void
  onRemovePin?: (pinId: string) => void
}

const DEFECT_OPTIONS: DefectType[] = [
  'scratch',
  'dent',
  'stone_chip',
  'paint_defect',
  'crack',
  'interior_wear',
]

export function PhotoAnnotator({
  imageUrl,
  imageLabel,
  pins,
  editable = false,
  theme = 'dark',
  onAddPin,
  onRemovePin,
}: PhotoAnnotatorProps) {
  const [draftCoord, setDraftCoord] = useState<{ x: number; y: number } | null>(null)
  const [defectType, setDefectType] = useState<DefectType>('scratch')
  const [zoneLabel, setZoneLabel] = useState('Sağ Ön Çamurluk')
  const [note, setNote] = useState('')
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null)

  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!editable) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100)
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100)
    setDraftCoord({ x: Math.max(4, Math.min(96, x)), y: Math.max(4, Math.min(96, y)) })
    setSelectedPinId(null)
  }

  const handleSavePin = () => {
    if (!draftCoord || !onAddPin) return
    onAddPin({
      defectType,
      zoneLabel: zoneLabel.trim() || 'Belirtilen Bölge',
      posX: draftCoord.x,
      posY: draftCoord.y,
      note: note.trim() || `${DEFECT_TYPE_LABELS[defectType]} tespiti`,
    })
    setDraftCoord(null)
    setNote('')
  }

  const isDark = theme === 'dark'

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className={cn('text-xs font-semibold', isDark ? 'text-slate-300' : 'text-slate-700')}>
          {imageLabel}
        </p>
        {editable && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-400">
            <Plus className="h-3 w-3" /> Hasar için fotoğrafa dokun
          </span>
        )}
      </div>

      <div
        role={editable ? 'button' : undefined}
        tabIndex={editable ? 0 : undefined}
        aria-label={editable ? 'Fotoğraf üzerine hasar noktası işaretle' : imageLabel}
        onClick={handleImageClick}
        onKeyDown={(e) => {
          if (editable && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault()
            setDraftCoord({ x: 52, y: 48 })
          }
        }}
        className={cn(
          'relative aspect-[16/10] w-full overflow-hidden rounded-xl border select-none',
          isDark ? 'border-[#2A303C] bg-[#0F1115]' : 'border-slate-200 bg-slate-100',
          editable && 'cursor-crosshair',
        )}
      >
        <img
          src={imageUrl}
          alt={imageLabel}
          className="h-full w-full object-cover"
          draggable={false}
        />

        {pins.map((pin, idx) => {
          const isSelected = selectedPinId === pin.id
          return (
            <button
              key={pin.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setSelectedPinId(isSelected ? null : pin.id)
              }}
              style={{ left: `${pin.posX}%`, top: `${pin.posY}%` }}
              title={`${DEFECT_TYPE_LABELS[pin.defectType]} — ${pin.zoneLabel}`}
              className={cn(
                'absolute -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-xs font-bold text-white shadow-lg transition-transform',
                isSelected ? 'scale-125 bg-red-600 ring-4 ring-red-500/40' : 'bg-red-500 hover:scale-110',
              )}
            >
              {idx + 1}
            </button>
          )
        })}

        {draftCoord && (
          <div
            style={{ left: `${draftCoord.x}%`, top: `${draftCoord.y}%` }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-amber-500 text-slate-950 shadow-lg ring-4 ring-amber-400/40"
          >
            <MapPin className="h-4 w-4" />
          </div>
        )}
      </div>

      {editable && draftCoord && (
        <div className="rounded-xl border border-amber-500/40 bg-[#1F242E] p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-amber-300">
              <AlertTriangle className="h-4 w-4" /> Yeni Hasar Noktası ({draftCoord.x}%, {draftCoord.y}%)
            </span>
            <button
              type="button"
              onClick={() => setDraftCoord(null)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
              aria-label="Vazgeç"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {DEFECT_OPTIONS.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setDefectType(type)}
                className={cn(
                  'rounded-lg border px-3 py-2 text-xs font-semibold transition-colors',
                  defectType === type
                    ? 'border-amber-400 bg-amber-500 text-slate-950'
                    : 'border-[#2A303C] bg-[#171A21] text-slate-300 hover:border-slate-500',
                )}
              >
                {DEFECT_TYPE_LABELS[type]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={zoneLabel}
              onChange={(e) => setZoneLabel(e.target.value)}
              placeholder="Bölge (ör. Ön Tampon Sol)"
              className="min-h-11 rounded-lg border border-[#2A303C] bg-[#171A21] px-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
            />
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Kısa açıklama (ör. 4 cm yüzeysel çizik)"
              className="min-h-11 rounded-lg border border-[#2A303C] bg-[#171A21] px-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleSavePin}
            className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            <Check className="h-4 w-4" /> Hasar İşaretini Kaydet
          </button>
        </div>
      )}

      {pins.length > 0 && (
        <div className="space-y-1.5">
          {pins.map((pin, idx) => (
            <div
              key={pin.id}
              className={cn(
                'flex items-start justify-between gap-2 rounded-lg border px-3 py-2 text-xs',
                isDark
                  ? 'border-[#2A303C] bg-[#171A21] text-slate-200'
                  : 'border-slate-200 bg-slate-50 text-slate-800',
              )}
            >
              <div className="flex items-start gap-2">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-500 text-[11px] font-bold text-white">
                  {idx + 1}
                </span>
                <div>
                  <span className="font-semibold">{DEFECT_TYPE_LABELS[pin.defectType]}</span>
                  <span className={cn('mx-1.5', isDark ? 'text-slate-500' : 'text-slate-400')}>•</span>
                  <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>{pin.zoneLabel}</span>
                  {pin.note && (
                    <p className={cn('mt-0.5', isDark ? 'text-slate-400' : 'text-slate-500')}>{pin.note}</p>
                  )}
                </div>
              </div>
              {editable && onRemovePin && (
                <button
                  type="button"
                  onClick={() => onRemovePin(pin.id)}
                  className="rounded p-1 text-slate-400 hover:bg-red-500/15 hover:text-red-400"
                  aria-label="İşareti sil"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
