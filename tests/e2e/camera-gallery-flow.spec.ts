import path from 'node:path'
import { expect, test } from '@playwright/test'

const SAMPLE_IMG_1 = path.resolve('public/demo-images/bmw-intake-front.jpg')
const SAMPLE_IMG_2 = path.resolve('public/demo-images/bmw-side-detail.jpg')
const SAMPLE_IMG_3 = path.resolve('public/demo-images/ceramic-after.jpg')

async function goToIntakeStep3(page: import('@playwright/test').Page) {
  await page.goto('/app/intake?plate=34BMW320')
  await expect(page.getByText(/Kerem Yılmaz/i).first()).toBeVisible()
  await page.getByRole('button', { name: /Devam Et: Hizmet & Peron Seç/i }).click()
  await page.getByRole('button', { name: /Fotoğraf & Hasar/i }).click()
  await expect(page.getByRole('heading', { name: /Kabul Fotoğrafları & Hasar İşaretleme/i })).toBeVisible()
}

test.describe('Photo Gallery Separation & Multi-Shot Live Camera Flow', () => {
  test('gallery picker omits capture attribute, allows multi-select, and appends without overwriting', async ({
    page,
  }) => {
    await goToIntakeStep3(page)

    // Add 1 existing photo first to verify batch commit preserves existing photos
    await page.getByRole('button', { name: '+ Ön Çapraz' }).click()
    await expect(page.getByRole('heading', { name: /Kabul Fotoğrafları & Hasar İşaretleme \(1\)/i })).toBeVisible()

    // Open photo modal
    await page.getByRole('button', { name: /Kamera \/ Fotoğraf Ekle/i }).click()

    const fileInput = page.getByTestId('gallery-file-input')
    await expect(fileInput).toHaveAttribute('type', 'file')
    await expect(fileInput).toHaveAttribute('accept', 'image/*')
    await expect(fileInput).toHaveAttribute('multiple', '')
    // Must NOT force live camera via capture attribute
    const captureAttr = await fileInput.getAttribute('capture')
    expect(captureAttr).toBeNull()

    // Select 3 images at once from gallery/filesystem
    await fileInput.setInputFiles([SAMPLE_IMG_1, SAMPLE_IMG_2, SAMPLE_IMG_3])

    // Live camera must NOT auto-open
    await expect(page.getByTestId('live-camera-shutter')).toHaveCount(0)
    await expect(page.getByTestId('staged-photo-count')).toHaveText('3 fotoğraf')
    await expect(page.getByTestId('commit-staged-photos')).toHaveText(/Fotoğrafları Ekle \(3\)/)

    // Batch commit into intake -> 1 existing + 3 new = 4 total
    await page.getByTestId('commit-staged-photos').click()
    await expect(
      page.getByRole('heading', { name: /Kabul Fotoğrafları & Hasar İşaretleme \(4\)/i }),
    ).toBeVisible()
  })

  test('live camera captures 5+ shots continuously, supports delete/retake/gallery merge, stops tracks, and persists to work order & vehicle', async ({
    page,
  }) => {
    // Provide a real canvas-backed MediaStream via getUserMedia so live video + canvas.toBlob + track.stop() all run
    await page.addInitScript(() => {
      const win = window as unknown as {
        __camCalls: number
        __stoppedTracks: number
        __lastConstraints: unknown
      }
      win.__camCalls = 0
      win.__stoppedTracks = 0

      const mockGetUserMedia = async (constraints: MediaStreamConstraints) => {
        win.__camCalls += 1
        win.__lastConstraints = constraints
        const canvas = document.createElement('canvas')
        canvas.width = 640
        canvas.height = 400
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.fillStyle = '#1f2937'
          ctx.fillRect(0, 0, 640, 400)
          ctx.fillStyle = '#f59e0b'
          ctx.fillRect(40, 40, 220, 120)
        }
        const stream = canvas.captureStream(15)
        stream.getTracks().forEach((track) => {
          const origStop = track.stop.bind(track)
          track.stop = () => {
            win.__stoppedTracks += 1
            origStop()
          }
        })
        return stream
      }

      Object.defineProperty(navigator, 'mediaDevices', {
        configurable: true,
        value: { getUserMedia: mockGetUserMedia },
      })
    })

    await goToIntakeStep3(page)
    await page.getByRole('button', { name: /Kamera \/ Fotoğraf Ekle/i }).click()

    // Start live camera (must NOT trigger file picker)
    await page.getByRole('button', { name: /Canlı Kamerayı Aç/i }).click()
    const shutter = page.getByTestId('live-camera-shutter')
    await expect(shutter).toBeVisible()

    // Capture 5 photos back-to-back in the SAME camera session without camera closing
    for (let i = 1; i <= 5; i += 1) {
      await shutter.click()
      await expect(page.getByTestId('staged-photo-count')).toHaveText(`${i} fotoğraf`)
      await expect(shutter).toBeVisible()
    }

    // Delete 1 photo (#2) -> count drops to 4
    await page.getByRole('button', { name: 'Fotoğraf #2 sil' }).click()
    await expect(page.getByTestId('staged-photo-count')).toHaveText('4 fotoğraf')

    // Retake 1 photo (#1) -> stays 4 and exits retake banner after capture
    await page.getByRole('button', { name: 'Fotoğraf #1 yeniden çek' }).click()
    await expect(page.getByText(/Fotoğraf #1 yeniden çekiliyor/i)).toBeVisible()
    await shutter.click()
    await expect(page.getByTestId('staged-photo-count')).toHaveText('4 fotoğraf')
    await expect(page.getByText(/yeniden çekiliyor/i)).toHaveCount(0)

    // Mix gallery photo into the same staged session -> 5 total (4 camera + 1 gallery)
    await page.getByTestId('gallery-file-input').setInputFiles([SAMPLE_IMG_2])
    await expect(page.getByTestId('staged-photo-count')).toHaveText('5 fotoğraf')

    // Batch commit all 5 photos into Intake
    await page.getByTestId('commit-staged-photos').click()
    await expect(
      page.getByRole('heading', { name: /Kabul Fotoğrafları & Hasar İşaretleme \(5\)/i }),
    ).toBeVisible()

    // Verify MediaStream tracks were cleanly stopped upon closing modal
    const camStats = await page.evaluate(() => {
      const win = window as unknown as { __camCalls: number; __stoppedTracks: number }
      return { calls: win.__camCalls, stopped: win.__stoppedTracks }
    })
    expect(camStats.calls).toBeGreaterThanOrEqual(1)
    expect(camStats.stopped).toBeGreaterThanOrEqual(1)

    // Annotate a damage pin on one of the captured photos and create work order
    await page
      .getByRole('button', { name: 'Fotoğraf üzerine hasar noktası işaretle' })
      .click({ position: { x: 100, y: 70 } })
    await page.getByPlaceholder('Kısa açıklama (ör. 4 cm yüzeysel çizik)').fill('Kameradan tespit edilen çizik')
    await page.getByRole('button', { name: 'Hasar İşaretini Kaydet' }).click()
    await expect(page.getByText('Kameradan tespit edilen çizik')).toBeVisible()

    await page.getByRole('button', { name: /Kabulü Tamamla & İş Emri Aç/i }).click()
    await page.getByRole('link', { name: 'İş Emri Detayına Git' }).click()

    // Verify all 5 photos persisted on Work Order Detail & Vehicle Detail
    await expect(page.getByRole('heading', { name: /Kabul & Süreç Fotoğrafları \(5\)/i })).toBeVisible()
    await page.getByRole('link', { name: 'Araç Geçmişi' }).click()
    await expect(page.getByRole('heading', { name: /Araç Fotoğraf Arşivi \(5\)/i })).toBeVisible()
  })

  test('shows clear error without infinite loading when camera is unavailable and allows gallery fallback', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'mediaDevices', {
        configurable: true,
        value: {
          getUserMedia: async () => {
            const err = new Error('No camera device found')
            err.name = 'NotFoundError'
            throw err
          },
        },
      })
    })

    await goToIntakeStep3(page)
    await page.getByRole('button', { name: /Kamera \/ Fotoğraf Ekle/i }).click()
    await page.getByRole('button', { name: /Canlı Kamerayı Aç/i }).click()

    // Clear Turkish error visible & button returns from loading state
    await expect(page.getByRole('alert')).toContainText('kullanılabilir bir kamera bulunamadı')
    await expect(page.getByRole('button', { name: /Canlı Kamerayı Aç/i }).first()).toBeEnabled()

    // Fallback to gallery works smoothly
    await page.getByTestId('gallery-file-input').setInputFiles([SAMPLE_IMG_1, SAMPLE_IMG_3])
    await expect(page.getByTestId('staged-photo-count')).toHaveText('2 fotoğraf')
    await page.getByTestId('commit-staged-photos').click()
    await expect(
      page.getByRole('heading', { name: /Kabul Fotoğrafları & Hasar İşaretleme \(2\)/i }),
    ).toBeVisible()
  })
})
