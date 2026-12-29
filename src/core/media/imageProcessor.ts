export interface ProcessedImageResult {
  previewDataUrl: string
  width: number
  height: number
  sizeBytes: number
  mimeType: string
  exifStripped: boolean
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
const MAX_FILE_SIZE_BYTES = 12 * 1024 * 1024 // 12 MB raw input tolerance

/**
 * Optimizes an uploaded image on the client into a clean WebP (or JPEG fallback)
 * while naturally stripping EXIF GPS/device metadata via Canvas redraw.
 */
export async function processWorkshopPhoto(
  file: File,
  maxDimension = 1440,
  quality = 0.82,
): Promise<ProcessedImageResult> {
  if (file.type && !ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Yalnızca JPG, PNG, WebP veya HEIC fotoğraf dosyaları yüklenebilir.')
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('Dosya boyutu 12 MB sınırını aşıyor.')
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Fotoğraf okunamadı. Lütfen başka bir görsel deneyin.'))
      el.src = objectUrl
    })

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height))
    const targetWidth = Math.max(1, Math.round(img.width * scale))
    const targetHeight = Math.max(1, Math.round(img.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetWidth
    canvas.height = targetHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Tarayıcı görsel işleme motoru başlatılamadı.')
    }
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight)

    const webpUrl = canvas.toDataURL('image/webp', quality)
    const isWebp = webpUrl.startsWith('data:image/webp')
    const finalUrl = isWebp ? webpUrl : canvas.toDataURL('image/jpeg', quality)

    return {
      previewDataUrl: finalUrl,
      width: targetWidth,
      height: targetHeight,
      sizeBytes: Math.round((finalUrl.length * 3) / 4),
      mimeType: isWebp ? 'image/webp' : 'image/jpeg',
      exifStripped: true,
    }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
