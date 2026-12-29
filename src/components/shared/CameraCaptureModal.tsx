import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ImagePlus,
  Images,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  SwitchCamera,
  Trash2,
  X,
} from 'lucide-react'
import {
  blobToDataUrl,
  captureVideoFrameToBlob,
  describeCameraError,
  processWorkshopPhoto,
} from '@/core/media/imageProcessor'
import { cn } from '@/core/utils/cn'
import { DEMO_IMAGES } from '@/data/mock/seedData'

export interface CapturedPhotoPayload {
  label: string
  previewUrl: string
  sizeKb: number
  source?: 'camera' | 'gallery' | 'sample'
}

interface StagedPhoto {
  id: string
  label: string
  source: 'camera' | 'gallery' | 'sample'
  previewUrl: string // ObjectURL for live camera, DataURL for gallery, or static demo path
  blob?: Blob
  file?: File
  isObjectUrl: boolean
  sizeKb: number
}

interface CameraCaptureModalProps {
  open: boolean
  defaultLabel?: string
  onClose: () => void
  onPhotosReady: (payloads: CapturedPhotoPayload[]) => void | Promise<void>
}

const SAMPLE_PHOTOS = [
  { label: 'Ön Çapraz (BMW 320i)', url: DEMO_IMAGES.bmwFront, sizeKb: 224 },
  { label: 'Sağ Yan Çamurluk & Kapı Detayı', url: DEMO_IMAGES.bmwSideDetail, sizeKb: 215 },
  { label: 'PPF Uygulama Süreci', url: DEMO_IMAGES.ppfProcess, sizeKb: 238 },
  { label: 'Seramik Final Parlaklık', url: DEMO_IMAGES.ceramicAfter, sizeKb: 204 },
]

function makeStagedId(): string {
  return `stg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export function CameraCaptureModal({
  open,
  defaultLabel = 'Araç Fotoğrafı',
  onClose,
  onPhotosReady,
}: CameraCaptureModalProps) {
  const [label, setLabel] = useState(defaultLabel)
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment')
  const [liveCameraActive, setLiveCameraActive] = useState(false)
  const [startingCamera, setStartingCamera] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [commitError, setCommitError] = useState<string | null>(null)
  const [processingGallery, setProcessingGallery] = useState(false)
  const [committing, setCommitting] = useState(false)
  const [shutterFlash, setShutterFlash] = useState(false)

  const [stagedPhotos, setStagedPhotos] = useState<StagedPhoto[]>([])
  const [retakeTargetId, setRetakeTargetId] = useState<string | null>(null)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const galleryInputRef = useRef<HTMLInputElement | null>(null)
  const objectUrlsRef = useRef<Set<string>>(new Set())
  const captureLockRef = useRef(false)
  const mountedRef = useRef(true)

  const revokeUrl = useCallback((url: string) => {
    if (objectUrlsRef.current.has(url)) {
      URL.revokeObjectURL(url)
      objectUrlsRef.current.delete(url)
    }
  }, [])

  const revokeAllUrls = useCallback(() => {
    objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
    objectUrlsRef.current.clear()
  }, [])

  const stopStream = useCallback(() => {
    const stream = streamRef.current
    if (stream) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop()
        } catch {
          // ignore already stopped track
        }
      })
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setLiveCameraActive(false)
    setStartingCamera(false)
  }, [])

  const resetModalState = useCallback(() => {
    stopStream()
    revokeAllUrls()
    setStagedPhotos([])
    setRetakeTargetId(null)
    setCameraError(null)
    setCommitError(null)
    setProcessingGallery(false)
    setCommitting(false)
  }, [stopStream, revokeAllUrls])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      stopStream()
      revokeAllUrls()
    }
  }, [stopStream, revokeAllUrls])

  useEffect(() => {
    if (open) {
      setLabel(defaultLabel)
      setCameraError(null)
      setCommitError(null)
    } else {
      resetModalState()
    }
  }, [open, defaultLabel, resetModalState])

  // Attach MediaStream to <video> whenever stream becomes active
  useEffect(() => {
    if (!liveCameraActive || !videoRef.current || !streamRef.current) return
    const video = videoRef.current
    video.srcObject = streamRef.current
    video.play().catch(() => {
      // Autoplay handled by muted + playsInline; ignore AbortError
    })
  }, [liveCameraActive, facingMode])

  const startLiveCamera = useCallback(
    async (requestedFacing: 'environment' | 'user' = facingMode) => {
      setCameraError(null)
      setCommitError(null)
      setStartingCamera(true)

      // Stop any existing session cleanly before starting a new one
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
        streamRef.current = null
      }

      if (!window.isSecureContext) {
        setStartingCamera(false)
        setLiveCameraActive(false)
        setCameraError(describeCameraError(null, false))
        return
      }

      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        setStartingCamera(false)
        setLiveCameraActive(false)
        setCameraError(
          'Bu tarayıcıda canlı kamera (getUserMedia) desteklenmiyor. "Galeriden / Dosyalardan Seç" ile cihazınızdaki fotoğrafları ekleyebilirsiniz.',
        )
        return
      }

      try {
        let stream: MediaStream
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: requestedFacing },
              width: { ideal: 1920 },
              height: { ideal: 1080 },
            },
            audio: false,
          })
        } catch (primaryErr) {
          const errName =
            typeof primaryErr === 'object' && primaryErr !== null && 'name' in primaryErr
              ? String((primaryErr as { name?: unknown }).name)
              : ''
          if (errName === 'OverconstrainedError') {
            // Fallback to default camera without resolution/facing constraints
            stream = await navigator.mediaDevices.getUserMedia({
              video: true,
              audio: false,
            })
          } else {
            throw primaryErr
          }
        }

        if (!mountedRef.current || !open) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }

        streamRef.current = stream
        setFacingMode(requestedFacing)
        setLiveCameraActive(true)
      } catch (err) {
        if (!mountedRef.current) return
        setLiveCameraActive(false)
        setCameraError(describeCameraError(err, window.isSecureContext))
      } finally {
        if (mountedRef.current) {
          setStartingCamera(false)
        }
      }
    },
    [facingMode, open],
  )

  const handleSwitchCamera = async () => {
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment'
    await startLiveCamera(nextFacing)
  }

  const handleCaptureFrame = async () => {
    const video = videoRef.current
    if (!video || !liveCameraActive || captureLockRef.current) return

    captureLockRef.current = true
    setCameraError(null)
    setCommitError(null)

    try {
      const captured = await captureVideoFrameToBlob(video, {
        maxDimension: 1600,
        quality: 0.88,
        filePrefix: 'detailflow-cam',
      })

      objectUrlsRef.current.add(captured.objectUrl)

      setShutterFlash(true)
      setTimeout(() => setShutterFlash(false), 140)

      setStagedPhotos((prev) => {
        if (retakeTargetId) {
          const targetIdx = prev.findIndex((p) => p.id === retakeTargetId)
          if (targetIdx !== -1) {
            const old = prev[targetIdx]!
            if (old.isObjectUrl) revokeUrl(old.previewUrl)
            const updated: StagedPhoto = {
              id: old.id,
              label: old.label,
              source: 'camera',
              previewUrl: captured.objectUrl,
              blob: captured.blob,
              file: captured.file,
              isObjectUrl: true,
              sizeKb: Math.max(1, Math.round(captured.sizeBytes / 1024)),
            }
            const next = [...prev]
            next[targetIdx] = updated
            return next
          }
        }

        const baseLabel = label.trim() || defaultLabel
        const nextNum = prev.length + 1
        return [
          ...prev,
          {
            id: makeStagedId(),
            label: `${baseLabel} #${nextNum}`,
            source: 'camera',
            previewUrl: captured.objectUrl,
            blob: captured.blob,
            file: captured.file,
            isObjectUrl: true,
            sizeKb: Math.max(1, Math.round(captured.sizeBytes / 1024)),
          },
        ]
      })

      if (retakeTargetId) {
        setRetakeTargetId(null)
      }
    } catch (err) {
      setCameraError(
        err instanceof Error ? err.message : 'Fotoğraf çekilirken bir sorun oluştu. Tekrar deneyin.',
      )
    } finally {
      captureLockRef.current = false
    }
  }

  const handleGalleryFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files ?? [])
    e.target.value = ''
    if (fileList.length === 0) return

    setProcessingGallery(true)
    setCameraError(null)
    setCommitError(null)

    const errors: string[] = []
    const added: StagedPhoto[] = []
    const baseLabel = label.trim() || defaultLabel

    for (let i = 0; i < fileList.length; i += 1) {
      const file = fileList[i]!
      try {
        const processed = await processWorkshopPhoto(file, 1600, 0.86)
        const cleanFileName = file.name.replace(/\.[^.]+$/, '').trim()
        added.push({
          id: makeStagedId(),
          label: cleanFileName || `${baseLabel} #${i + 1}`,
          source: 'gallery',
          previewUrl: processed.previewDataUrl,
          blob: processed.blob,
          file: processed.file,
          isObjectUrl: false,
          sizeKb: Math.max(1, Math.round(processed.sizeBytes / 1024)),
        })
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `"${file.name}" işlenemedi.`)
      }
    }

    if (mountedRef.current) {
      if (added.length > 0) {
        setStagedPhotos((prev) => [...prev, ...added])
      }
      if (errors.length > 0) {
        setCameraError(errors.join(' '))
      }
      setProcessingGallery(false)
    }
  }

  const handleAddSamplePhoto = (sample: (typeof SAMPLE_PHOTOS)[number]) => {
    setCommitError(null)
    setStagedPhotos((prev) => [
      ...prev,
      {
        id: makeStagedId(),
        label: label.trim() && label !== defaultLabel ? `${label.trim()} #${prev.length + 1}` : sample.label,
        source: 'sample',
        previewUrl: sample.url,
        isObjectUrl: false,
        sizeKb: sample.sizeKb,
      },
    ])
  }

  const handleDeleteStaged = (id: string) => {
    setStagedPhotos((prev) => {
      const target = prev.find((p) => p.id === id)
      if (target?.isObjectUrl) revokeUrl(target.previewUrl)
      return prev.filter((p) => p.id !== id)
    })
    if (retakeTargetId === id) {
      setRetakeTargetId(null)
    }
  }

  const handleStartRetake = async (id: string) => {
    setRetakeTargetId(id)
    setCommitError(null)
    if (!liveCameraActive && !startingCamera) {
      await startLiveCamera(facingMode)
    }
  }

  const handleCommitAllPhotos = async () => {
    if (stagedPhotos.length === 0 || committing) return
    setCommitting(true)
    setCommitError(null)

    try {
      const payloads: CapturedPhotoPayload[] = []
      for (const item of stagedPhotos) {
        const finalUrl =
          item.isObjectUrl && item.blob ? await blobToDataUrl(item.blob) : item.previewUrl
        payloads.push({
          label: item.label,
          previewUrl: finalUrl,
          sizeKb: item.sizeKb,
          source: item.source,
        })
      }

      await onPhotosReady(payloads)
      resetModalState()
      onClose()
    } catch (err) {
      // Never lose staged photos silently on error
      setCommitError(
        err instanceof Error
          ? `${err.message} Fotoğraflarınız korundu, tekrar deneyebilirsiniz.`
          : 'Fotoğraflar eklenirken bir hata oluştu. Çekilen fotoğraflarınız korundu, tekrar deneyin.',
      )
    } finally {
      if (mountedRef.current) {
        setCommitting(false)
      }
    }
  }

  const handleClose = () => {
    resetModalState()
    onClose()
  }

  if (!open) return null

  const retakeIndex = retakeTargetId
    ? stagedPhotos.findIndex((p) => p.id === retakeTargetId)
    : -1

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Fotoğraf Ekle ve Canlı Kamera"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-2 sm:items-center sm:p-4"
    >
      <div className="flex max-h-[95vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#2A303C] bg-[#171A21] shadow-2xl">
        {/* Sticky Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#2A303C] px-4 py-3">
          <div className="min-w-0">
            <h3 className="truncate text-base font-bold text-white">Fotoğraf Ekle</h3>
            <p className="truncate text-xs text-slate-400">
              Galeriden toplu seç veya canlı kamerayla art arda çek.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {stagedPhotos.length > 0 && (
              <span
                data-testid="staged-photo-count"
                className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-300"
              >
                {stagedPhotos.length} fotoğraf
              </span>
            )}
            <button
              type="button"
              onClick={handleClose}
              className="touch-target flex items-center justify-center rounded-xl text-slate-400 hover:bg-white/5 hover:text-white"
              aria-label="Kapat"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {/* Two Clearly Separated Primary Capture Modes */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              disabled={processingGallery || committing}
              className="touch-target flex items-center justify-center gap-2 rounded-xl border border-[#2A303C] bg-[#1F242E] px-4 py-3 text-sm font-bold text-white transition hover:border-amber-500/60 hover:bg-[#252B37] disabled:opacity-50"
            >
              {processingGallery ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin text-amber-400" />
                  Fotoğraflar işleniyor...
                </>
              ) : (
                <>
                  <Images className="h-5 w-5 text-amber-400" />
                  Galeriden / Dosyalardan Seç
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => (liveCameraActive ? stopStream() : startLiveCamera(facingMode))}
              disabled={startingCamera || committing}
              className={cn(
                'touch-target flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition disabled:opacity-50',
                liveCameraActive
                  ? 'border border-red-500/40 bg-red-500/15 text-red-200 hover:bg-red-500/25'
                  : 'bg-amber-500 text-slate-950 hover:bg-amber-400',
              )}
            >
              {startingCamera ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Kamera açılıyor...
                </>
              ) : liveCameraActive ? (
                <>
                  <X className="h-5 w-5" />
                  Kamerayı Kapat
                </>
              ) : (
                <>
                  <Camera className="h-5 w-5" />
                  Canlı Kamerayı Aç
                </>
              )}
            </button>

            {/* Gallery / File Picker Input: NO capture attribute so mobile opens Gallery/Photos and desktop opens OS File Picker with multiple selection */}
            <input
              ref={galleryInputRef}
              data-testid="gallery-file-input"
              type="file"
              accept="image/*"
              multiple
              onChange={handleGalleryFilesSelected}
              className="hidden"
            />
          </div>

          {/* Label Input */}
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Varsayılan Fotoğraf Açısı / Etiketi
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[#2A303C] bg-[#0F1115] px-3.5 text-sm text-white focus:border-amber-500 focus:outline-none"
              placeholder="Ör. Sağ Ön Çamurluk"
            />
          </div>

          {/* Camera Error with Direct Gallery Recovery */}
          {cameraError && (
            <div
              role="alert"
              className="space-y-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-200"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>{cameraError}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-amber-500 px-3 text-xs font-bold text-slate-950"
                >
                  <Images className="h-3.5 w-3.5" /> Galeriden / Dosyalardan Seç
                </button>
                <button
                  type="button"
                  onClick={() => startLiveCamera(facingMode)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-amber-500/40 bg-[#0F1115] px-3 text-xs font-semibold text-amber-200"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Kamerayı Tekrar Dene
                </button>
              </div>
            </div>
          )}

          {/* Active Multi-Shot Live Camera Session */}
          {liveCameraActive && (
            <div className="space-y-3 rounded-2xl border border-amber-500/35 bg-[#0F1115] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                  Canlı Kamera Açık ({facingMode === 'environment' ? 'Arka Kamera' : 'Ön Kamera'})
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleSwitchCamera}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#2A303C] bg-[#171A21] px-3 text-xs font-semibold text-slate-200 hover:border-amber-500"
                    aria-label="Kamerayı değiştir"
                  >
                    <SwitchCamera className="h-4 w-4 text-amber-400" /> Değiştir
                  </button>
                  <button
                    type="button"
                    onClick={stopStream}
                    className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-[#2A303C] bg-[#171A21] px-3 text-xs font-semibold text-slate-300 hover:text-white"
                  >
                    Kapat
                  </button>
                </div>
              </div>

              {retakeIndex !== -1 && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-2 text-xs text-amber-200">
                  <span>
                    <strong>Fotoğraf #{retakeIndex + 1}</strong> yeniden çekiliyor — deklanşöre basın.
                  </span>
                  <button
                    type="button"
                    onClick={() => setRetakeTargetId(null)}
                    className="rounded-lg bg-[#0F1115] px-2.5 py-1 text-[11px] font-semibold text-slate-200"
                  >
                    İptal
                  </button>
                </div>
              )}

              <div className="relative overflow-hidden rounded-xl border border-[#2A303C] bg-black">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="aspect-[16/10] w-full object-contain bg-black"
                />
                {shutterFlash && (
                  <div className="pointer-events-none absolute inset-0 bg-white/50 transition-opacity" />
                )}
              </div>

              {/* Large Workshop-Friendly Multi-Shot Shutter Button */}
              <button
                type="button"
                onClick={handleCaptureFrame}
                data-testid="live-camera-shutter"
                className="flex min-h-14 w-full items-center justify-center gap-2.5 rounded-xl bg-amber-500 px-5 py-3.5 text-base font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 active:scale-[0.99] hover:bg-amber-400"
              >
                <Camera className="h-5 w-5" />
                {retakeIndex !== -1
                  ? `Fotoğraf #${retakeIndex + 1} Yeniden Çek`
                  : `Fotoğraf Çek (${stagedPhotos.length} çekildi)`}
              </button>
              <p className="text-center text-[11px] text-slate-400">
                Kamera kapanmaz — istediğiniz kadar art arda fotoğraf çekip alttan topluca ekleyebilirsiniz.
              </p>
            </div>
          )}

          {/* Temporary Staged Multi-Photo Tray */}
          {stagedPhotos.length > 0 && (
            <div className="space-y-2.5 rounded-2xl border border-[#2A303C] bg-[#0F1115] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-white">
                  Çekilen / Seçilen Fotoğraflar ({stagedPhotos.length})
                </p>
                <span className="text-[11px] text-slate-400">
                  Sil veya yeniden çek, ardından toplu ekle
                </span>
              </div>

              <div
                data-testid="staged-photo-list"
                className="grid grid-cols-2 gap-2.5 sm:grid-cols-3"
              >
                {stagedPhotos.map((item, idx) => {
                  const isRetakeTarget = item.id === retakeTargetId
                  return (
                    <div
                      key={item.id}
                      data-testid={`staged-photo-card-${idx}`}
                      className={cn(
                        'overflow-hidden rounded-xl border bg-[#171A21] transition',
                        isRetakeTarget
                          ? 'border-amber-400 ring-2 ring-amber-400/40'
                          : 'border-[#2A303C]',
                      )}
                    >
                      <div className="relative aspect-[16/10] w-full bg-black">
                        <img
                          src={item.previewUrl}
                          alt={item.label}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute top-1.5 left-1.5 rounded-md bg-black/75 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                          #{idx + 1}
                        </span>
                        <span className="absolute top-1.5 right-1.5 rounded-md bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                          {item.source === 'camera'
                            ? 'Kamera'
                            : item.source === 'gallery'
                              ? 'Galeri'
                              : 'Demo'}
                        </span>
                      </div>

                      <div className="space-y-2 p-2">
                        <p className="truncate text-[11px] font-semibold text-white">
                          {item.label}
                        </p>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleStartRetake(item.id)}
                            className={cn(
                              'flex min-h-9 items-center justify-center gap-1 rounded-lg border text-[11px] font-semibold transition',
                              isRetakeTarget
                                ? 'border-amber-400 bg-amber-500 text-slate-950'
                                : 'border-[#2A303C] bg-[#0F1115] text-amber-300 hover:border-amber-500',
                            )}
                            aria-label={`Fotoğraf #${idx + 1} yeniden çek`}
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Yeniden
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteStaged(item.id)}
                            className="flex min-h-9 items-center justify-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 text-[11px] font-semibold text-red-300 hover:bg-red-500/20"
                            aria-label={`Fotoğraf #${idx + 1} sil`}
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Sil
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Demo Sample Quick Adds (also stage into the same batch tray) */}
          <div className="border-t border-[#2A303C] pt-3">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Hızlı Demo Testi — Örnek Stüdyo Fotoğraflarından Kuyruğa Ekle
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SAMPLE_PHOTOS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => handleAddSamplePhoto(sample)}
                  className="group overflow-hidden rounded-xl border border-[#2A303C] bg-[#0F1115] text-left transition hover:border-amber-500"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden">
                    <img
                      src={sample.url}
                      alt={sample.label}
                      className="h-full w-full object-cover transition group-hover:scale-105"
                    />
                  </div>
                  <div className="flex items-center gap-1 p-1.5">
                    <ImagePlus className="h-3 w-3 shrink-0 text-amber-400" />
                    <span className="truncate text-[10px] font-medium text-slate-200">
                      {sample.label}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg bg-[#0F1115] px-3 py-2 text-[11px] text-slate-400">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
            Kanıt kalitesi korunur; EXIF konum verisi otomatik temizlenir ve sunucu zaman damgası eklenir.
          </div>
        </div>

        {/* Sticky Footer: Cancel & Batch Commit */}
        <div className="space-y-2 border-t border-[#2A303C] bg-[#13161C] p-3.5">
          {commitError && (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 rounded-xl border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs text-red-200"
            >
              <span>{commitError}</span>
              <button
                type="button"
                onClick={handleCommitAllPhotos}
                className="shrink-0 rounded-lg bg-red-500 px-2.5 py-1 text-[11px] font-bold text-white"
              >
                Tekrar Dene
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              type="button"
              onClick={handleClose}
              disabled={committing}
              className="touch-target rounded-xl border border-[#2A303C] bg-[#1F242E] px-4 text-sm font-semibold text-slate-200 hover:border-slate-500 disabled:opacity-50"
            >
              Vazgeç / Kapat
            </button>
            <button
              type="button"
              onClick={handleCommitAllPhotos}
              disabled={stagedPhotos.length === 0 || committing}
              data-testid="commit-staged-photos"
              className="touch-target flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-extrabold text-slate-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40 sm:col-span-2"
            >
              {committing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Fotoğraflar ekleniyor...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-5 w-5" />
                  Fotoğrafları Ekle ({stagedPhotos.length})
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
