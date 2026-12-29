export interface ProcessedImageResult {
  blob: Blob
  file: File
  previewDataUrl: string
  width: number
  height: number
  sizeBytes: number
  mimeType: string
  exifStripped: boolean
}

export interface CapturedVideoFrameResult {
  blob: Blob
  file: File
  objectUrl: string
  width: number
  height: number
  sizeBytes: number
  mimeType: string
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
const MAX_FILE_SIZE_BYTES = 16 * 1024 * 1024 // 16 MB raw input tolerance for modern phones

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<{ blob: Blob; mimeType: string }> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (webpBlob) => {
        if (webpBlob && webpBlob.type === 'image/webp') {
          resolve({ blob: webpBlob, mimeType: 'image/webp' })
          return
        }
        canvas.toBlob(
          (jpegBlob) => {
            if (!jpegBlob) {
              reject(new Error('Fotoğraf oluşturulamadı. Lütfen tekrar deneyin.'))
              return
            }
            resolve({ blob: jpegBlob, mimeType: 'image/jpeg' })
          },
          'image/jpeg',
          quality,
        )
      },
      'image/webp',
      quality,
    )
  })
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
      } else {
        reject(new Error('Fotoğraf verisi okunamadı.'))
      }
    }
    reader.onerror = () => reject(new Error('Fotoğraf verisi okunamadı.'))
    reader.readAsDataURL(blob)
  })
}

/**
 * Optimizes an uploaded image on the client into a clean WebP (or JPEG fallback)
 * while preserving aspect ratio, keeping evidence-grade clarity, and stripping EXIF metadata.
 */
export async function processWorkshopPhoto(
  file: File,
  maxDimension = 1600,
  quality = 0.86,
): Promise<ProcessedImageResult> {
  if (file.type && !ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Yalnızca JPG, PNG, WebP veya HEIC fotoğraf dosyaları yüklenebilir.')
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(`"${file.name}" dosyası 16 MB sınırını aşıyor.`)
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () =>
        reject(new Error(`"${file.name}" okunamadı. Lütfen geçerli bir görsel seçin.`))
      el.src = objectUrl
    })

    const naturalW = img.naturalWidth || img.width
    const naturalH = img.naturalHeight || img.height
    const scale = Math.min(1, maxDimension / Math.max(naturalW, naturalH))
    const targetWidth = Math.max(1, Math.round(naturalW * scale))
    const targetHeight = Math.max(1, Math.round(naturalH * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetWidth
    canvas.height = targetHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Tarayıcı görsel işleme motoru başlatılamadı.')
    }
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight)

    const { blob, mimeType } = await canvasToBlob(canvas, quality)
    const previewDataUrl = await blobToDataUrl(blob)
    const ext = mimeType === 'image/webp' ? 'webp' : 'jpg'
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'workshop-photo'
    const optimizedFile = new File([blob], `${baseName}.${ext}`, {
      type: mimeType,
      lastModified: Date.now(),
    })

    return {
      blob,
      file: optimizedFile,
      previewDataUrl,
      width: targetWidth,
      height: targetHeight,
      sizeBytes: blob.size,
      mimeType,
      exifStripped: true,
    }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

/**
 * Captures the current frame of an active HTMLVideoElement into a Blob + File + ObjectURL
 * while preserving natural aspect ratio and evidence-grade quality (no over-compression).
 */
export async function captureVideoFrameToBlob(
  video: HTMLVideoElement,
  options?: { maxDimension?: number; quality?: number; filePrefix?: string },
): Promise<CapturedVideoFrameResult> {
  const maxDimension = options?.maxDimension ?? 1600
  const quality = options?.quality ?? 0.88
  const filePrefix = options?.filePrefix ?? 'camera-capture'

  const sourceW = video.videoWidth || 1280
  const sourceH = video.videoHeight || 720
  const scale = Math.min(1, maxDimension / Math.max(sourceW, sourceH))
  const targetWidth = Math.max(1, Math.round(sourceW * scale))
  const targetHeight = Math.max(1, Math.round(sourceH * scale))

  const canvas = document.createElement('canvas')
  canvas.width = targetWidth
  canvas.height = targetHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Kamera karesi işlenemedi.')
  }
  ctx.drawImage(video, 0, 0, targetWidth, targetHeight)

  const { blob, mimeType } = await canvasToBlob(canvas, quality)
  const ext = mimeType === 'image/webp' ? 'webp' : 'jpg'
  const file = new File([blob], `${filePrefix}-${Date.now()}.${ext}`, {
    type: mimeType,
    lastModified: Date.now(),
  })
  const objectUrl = URL.createObjectURL(blob)

  return {
    blob,
    file,
    objectUrl,
    width: targetWidth,
    height: targetHeight,
    sizeBytes: blob.size,
    mimeType,
  }
}

/**
 * Maps browser MediaDevices/getUserMedia errors into clear, actionable Turkish explanations.
 */
export function describeCameraError(err: unknown, isSecureContext = true): string {
  if (!isSecureContext) {
    return 'Canlı kamera yalnızca HTTPS güvenli bağlantı (veya localhost) üzerinde çalışır. Şu an güvenli bağlantı olmadığı için "Galeriden / Dosyalardan Seç" seçeneğini kullanabilirsiniz.'
  }

  const name =
    typeof err === 'object' && err !== null && 'name' in err
      ? String((err as { name?: unknown }).name)
      : ''

  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Kamera izni reddedildi. Tarayıcı adres çubuğundan kamera iznini açıp tekrar deneyebilir veya "Galeriden / Dosyalardan Seç" ile devam edebilirsiniz.'
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'Bu cihazda kullanılabilir bir kamera bulunamadı. "Galeriden / Dosyalardan Seç" ile cihazınızdaki fotoğrafları ekleyebilirsiniz.'
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Kamera şu anda başka bir uygulama tarafından kullanılıyor. Diğer uygulamayı kapatıp tekrar deneyin veya galeriden fotoğraf seçin.'
  }
  if (name === 'OverconstrainedError') {
    return 'Seçilen kamera modu bu cihazda desteklenmiyor. Tekrar deneyebilir veya kamerayı değiştirebilirsiniz.'
  }
  if (name === 'SecurityError') {
    return 'Tarayıcı güvenlik politikası canlı kamerayı engelledi (HTTPS gerekli). Galeriden / dosyalardan fotoğraf seçebilirsiniz.'
  }
  return 'Canlı kamera başlatılamadı. Kamera iznini kontrol edip tekrar deneyebilir veya "Galeriden / Dosyalardan Seç" yolunu kullanabilirsiniz.'
}
