import React, { useEffect, useRef, useState } from 'react'
import { Camera, ImagePlus, ShieldCheck, Sparkles, Upload, X } from 'lucide-react'
import { processWorkshopPhoto } from '@/core/media/imageProcessor'
import { DEMO_IMAGES } from '@/data/mock/seedData'

export interface CapturedPhotoPayload {
  label: string
  previewUrl: string
  sizeKb: number
}

interface CameraCaptureModalProps {
  open: boolean
  defaultLabel?: string
  onClose: () => void
  onPhotoReady: (payload: CapturedPhotoPayload) => void
}

const SAMPLE_PHOTOS = [
  { label: 'Ön Çapraz (BMW 320i)', url: DEMO_IMAGES.bmwFront, sizeKb: 224 },
  { label: 'Sağ Yan Çamurluk & Kapı Detayı', url: DEMO_IMAGES.bmwSideDetail, sizeKb: 215 },
  { label: 'PPF Uygulama Süreci', url: DEMO_IMAGES.ppfProcess, sizeKb: 238 },
  { label: 'Seramik Final Parlaklık', url: DEMO_IMAGES.ceramicAfter, sizeKb: 204 },
]

export function CameraCaptureModal({
  open,
  defaultLabel = 'Araç Fotoğrafı',
  onClose,
  onPhotoReady,
}: CameraCaptureModalProps) {
  const [label, setLabel] = useState(defaultLabel)
  const [liveCameraActive, setLiveCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    setLabel(defaultLabel)
  }, [defaultLabel, open])

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setLiveCameraActive(false)
  }

  useEffect(() => {
    if (!open) stopStream()
    return () => stopStream()
  }, [open])

  if (!open) return null

  const startLiveCamera = async () => {
    setCameraError(null)
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Bu tarayıcıda canlı kamera API desteklenmiyor. Aşağıdan cihaz kamerasını/galeriyi veya örnek fotoğrafı seçebilirsiniz.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      })
      streamRef.current = stream
      setLiveCameraActive(true)
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
      })
    } catch {
      setCameraError('Kamera izni alınamadı veya cihazda kamera bulunamadı. Dosya seçimi veya örnek stüdyo fotoğrafı ile devam edebilirsiniz.')
    }
  }

  const captureFromVideo = () => {
    const video = videoRef.current
    if (!video) return
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth || 1280
    canvas.height = video.videoHeight || 720
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    const dataUrl = canvas.toDataURL('image/webp', 0.82)
    stopStream()
    onPhotoReady({
      label: label.trim() || defaultLabel,
      previewUrl: dataUrl,
      sizeKb: Math.round((dataUrl.length * 3) / 4 / 1024),
    })
    onClose()
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setProcessing(true)
    setCameraError(null)
    try {
      const processed = await processWorkshopPhoto(file)
      onPhotoReady({
        label: label.trim() || defaultLabel,
        previewUrl: processed.previewDataUrl,
        sizeKb: Math.max(1, Math.round(processed.sizeBytes / 1024)),
      })
      onClose()
    } catch (err) {
      setCameraError(err instanceof Error ? err.message : 'Fotoğraf işlenemedi.')
    } finally {
      setProcessing(false)
      e.target.value = ''
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 sm:items-center">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#2A303C] pb-3">
          <div>
            <h3 className="text-base font-bold text-white">Fotoğraf Ekle</h3>
            <p className="text-xs text-slate-400">
              WebP optimizasyonu + EXIF konum temizleme otomatik uygulanır.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopStream()
              onClose()
            }}
            className="touch-target flex items-center justify-center rounded-xl text-slate-400 hover:bg-white/5 hover:text-white"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Fotoğraf Açısı / Açıklaması
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="min-h-12 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3.5 text-sm text-white focus:border-amber-500 focus:outline-none"
              placeholder="Ör. Sağ Ön Çamurluk"
            />
          </div>

          {liveCameraActive ? (
            <div className="space-y-3">
              <div className="overflow-hidden rounded-xl border border-[#2A303C] bg-black">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={stopStream}
                  className="touch-target rounded-xl border border-[#2A303C] bg-[#1F242E] text-sm font-semibold text-slate-200"
                >
                  Kamerayı Kapat
                </button>
                <button
                  type="button"
                  onClick={captureFromVideo}
                  className="touch-target flex items-center justify-center gap-2 rounded-xl bg-amber-500 text-sm font-bold text-slate-950"
                >
                  <Camera className="h-4 w-4" /> Fotoğraf Çek
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={processing}
                className="touch-target flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400"
              >
                <Upload className="h-5 w-5" />
                {processing ? 'Optimize ediliyor...' : 'Telefon Kamerası / Galeri'}
              </button>
              <button
                type="button"
                onClick={startLiveCamera}
                className="touch-target flex items-center justify-center gap-2 rounded-xl border border-[#2A303C] bg-[#1F242E] px-4 py-3 text-sm font-semibold text-white hover:border-slate-500"
              >
                <Camera className="h-5 w-5 text-amber-400" /> Canlı Kamerayı Aç
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          )}

          {cameraError && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
              {cameraError}
            </div>
          )}

          <div className="border-t border-[#2A303C] pt-3">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Hızlı Demo Testi — Örnek Stüdyo Fotoğrafları
            </p>
            <div className="grid grid-cols-2 gap-2">
              {SAMPLE_PHOTOS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => {
                    onPhotoReady({
                      label: label.trim() && label !== defaultLabel ? label.trim() : sample.label,
                      previewUrl: sample.url,
                      sizeKb: sample.sizeKb,
                    })
                    onClose()
                  }}
                  className="group overflow-hidden rounded-xl border border-[#2A303C] bg-[#0F1115] text-left transition hover:border-amber-500"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden">
                    <img
                      src={sample.url}
                      alt={sample.label}
                      className="h-full w-full object-cover transition group-hover:scale-105"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 p-2">
                    <ImagePlus className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                    <span className="truncate text-[11px] font-medium text-slate-200">
                      {sample.label}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg bg-[#0F1115] px-3 py-2 text-[11px] text-slate-400">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
            Sunucu zaman damgası ve EXIF konum temizliği her yüklemede otomatik uygulanır.
          </div>
        </div>
      </div>
    </div>
  )
}
