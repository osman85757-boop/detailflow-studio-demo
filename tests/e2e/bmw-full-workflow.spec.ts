import { expect, test } from '@playwright/test'

test.describe('DetailFlow Studio Phase 1 — Full BMW 320i & Core Flows', () => {
  test('completes full BMW 320i workflow from intake to warranty & maintenance reminder', async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })
    page.on('pageerror', (err) => consoleErrors.push(err.message))

    // 1. Open staff dashboard and verify no horizontal overflow
    await page.goto('/app')
    await expect(page.getByRole('heading', { name: 'Apex Detailing Studio' })).toBeVisible()
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    )
    expect(hasOverflow).toBe(false)

    // 2. Navigate to Intake and search plate "34 bmw 320"
    await page.goto('/app/intake')
    const plateInput = page.getByPlaceholder('34 BMW 320')
    await plateInput.fill('34 bmw 320')
    await page.getByRole('button', { name: /34 BMW 320/i }).click()
    await expect(page.getByText(/Kerem Yılmaz/i).first()).toBeVisible()
    await page.getByRole('button', { name: /Devam Et: Hizmet & Peron Seç/i }).click()

    // 3. Fill KM, select free bay (Hazırlık & Yıkama) & internal secret note
    await page.getByPlaceholder('Ör. Kaput kenarı ekstra temizlenecek').fill('GIZLI_PERSONEL_NOTU_999')
    await page.getByRole('button', { name: /Fotoğraf & Hasar/i }).click()

    // 4. Add photo via quick preset and mark a scratch damage pin on the photo
    await page.getByRole('button', { name: '+ Sağ Yan & Çamurluk' }).click()
    const annotator = page.getByRole('button', { name: 'Fotoğraf üzerine hasar noktası işaretle' })
    await expect(annotator).toBeVisible()
    await annotator.click({ position: { x: 120, y: 80 } })
    await page.getByPlaceholder('Kısa açıklama (ör. 4 cm yüzeysel çizik)').fill('Sağ kapıda 5 cm çizik')
    await page.getByRole('button', { name: 'Hasar İşaretini Kaydet' }).click()
    await expect(page.getByText('Sağ kapıda 5 cm çizik')).toBeVisible()

    // 5. Create Work Order
    await page.getByRole('button', { name: /Kabulü Tamamla & İş Emri Aç/i }).click()
    await expect(page.getByText(/İş Emri Oluşturuldu/i)).toBeVisible()

    // 6. Open Customer Digital Approval Screen (/a/:token)
    await page.getByRole('link', { name: /Müşteri Kabul Onay Ekranını Aç/i }).click()
    await expect(page).toHaveURL(/\/a\/apr-/)
    await expect(page.getByText('Sağ kapıda 5 cm çizik')).toBeVisible()

    // 7. Customer signs 3 separate consents (Damage + Service + KVKK)
    const checkboxes = page.locator('input[type="checkbox"]')
    await expect(checkboxes).toHaveCount(3)
    await checkboxes.nth(0).check()
    await checkboxes.nth(1).check()
    await checkboxes.nth(2).check()
    await page.getByRole('button', { name: /Dijital Olarak Onayla/i }).click()
    await expect(page.getByText(/Dijital Kabul Onayınız Kayıt Altına Alındı/i)).toBeVisible()

    // 8. Check Work Board shows 34 BMW 320 in queued stage
    await page.goto('/app/board')
    await expect(page.getByText('34 BMW 320').first()).toBeVisible()

    // 9. Check Bay Calendar shows 34 BMW 320 booking
    await page.goto('/app/calendar')
    await expect(page.getByText(/34 BMW 320/i).first()).toBeVisible()

    // 10. Open BMW Work Order Detail, advance stages, and add process photo
    await page.goto('/app/board')
    const bmwCard = page.locator('article', { hasText: '34 BMW 320' }).first()
    await bmwCard.getByRole('link', { name: 'İş Emri Detayı' }).click()
    await expect(page).toHaveURL(/\/app\/work-orders\//)

    // Advance: queued -> in_progress -> quality_check -> ready_for_delivery
    await page.getByRole('button', { name: 'İşlemi Başlat' }).click()
    await page.getByRole('button', { name: 'Kalite Kontrole Al' }).click()
    await page.getByRole('button', { name: 'Teslime Hazır Yap' }).click()

    // Add customer-visible process photo via staged batch modal
    await page.getByRole('button', { name: /Süreç Fotoğrafı Ekle/i }).click()
    await page.getByRole('button', { name: /Seramik Final Parlaklık/i }).click()
    await page.getByTestId('commit-staged-photos').click()
    await expect(page.getByText(/Seramik Final Parlaklık/i).first()).toBeVisible()

    // 11. Open Live Tracking (/t/:token) and verify stage + photo + NO internal notes leaked
    await page.getByRole('link', { name: /Takibi Aç/i }).click()
    await expect(page).toHaveURL(/\/t\/trk-/)
    await expect(page.getByText('Teslime Hazır').first()).toBeVisible()
    await expect(page.getByText('GIZLI_PERSONEL_NOTU_999')).toHaveCount(0)

    // 12. Return to BMW Work Order, Complete Delivery & Issue Digital Warranty
    await page.goBack()
    await page.getByRole('button', { name: /Teslim Et & Dijital Garanti Karnesi Oluştur/i }).click()
    await page
      .getByRole('button', { name: /Teslimi Tamamla, Karne & Bakım Hatırlatması Oluştur/i })
      .click()

    // 13. Verify Digital Warranty Certificate (/w/:token)
    await expect(page).toHaveURL(/\/w\/wrn-/)
    await expect(page.getByText(/DİJİTAL TESLİM & GARANTİ KARNESİ/i)).toBeVisible()
    await expect(page.getByText('34 BMW 320')).toBeVisible()
    await expect(page.getByText(/Üretici Garantisi ve Hukuki Bilgilendirme/i)).toBeVisible()

    // 14. Verify Maintenance Reminder appears for 34 BMW 320 & prepare WhatsApp message
    await page.goto('/app/reminders')
    const bmwReminder = page.locator('article', { hasText: '34 BMW 320' }).first()
    await expect(bmwReminder).toBeVisible()
    await bmwReminder.getByRole('button', { name: /WhatsApp Mesajı Hazırla/i }).click()
    const waLink = page.getByRole('link', { name: /WhatsApp Sohbetini Aç \(wa\.me\)/i })
    await expect(waLink).toBeVisible()
    await expect(waLink).toHaveAttribute('href', /https:\/\/wa\.me\/905334128820\?text=/)
    await page.getByRole('button', { name: /Gönderildi Olarak Onayla/i }).click()
    await expect(bmwReminder.getByText('Gönderildi Onaylandı')).toBeVisible()

    expect(consoleErrors).toEqual([])
  })

  test('storefront appointment request flows into calendar approval & invalid token is safe', async ({
    page,
  }) => {
    // Storefront -> Request appointment
    await page.goto('/s/apex-detailing')
    await expect(page.getByRole('heading', { name: 'Apex Detailing Studio' })).toBeVisible()
    await page.getByRole('link', { name: /Randevu Talebi Oluştur/i }).click()
    await expect(page).toHaveURL('/s/apex-detailing/request')

    await page.getByPlaceholder('Ör. Caner Demir').fill('Caner Demir')
    await page.getByPlaceholder('05XX XXX XX XX').fill('0532 111 22 33')
    await page.getByPlaceholder('34 ABC 123').fill('34 cnr 77')
    await page.getByPlaceholder('BMW').fill('Porsche')
    await page.getByPlaceholder('320i').fill('911 Carrera')
    await page.getByRole('button', { name: /Randevu Talebini Gönder/i }).click()
    await expect(page.getByText('Randevu Talebiniz Alındı')).toBeVisible()

    // Verify it shows up in calendar pending approvals
    await page.getByRole('link', { name: /Demo Panelde Talebi Onayla/i }).click()
    await expect(page.getByText('34 CNR 77')).toBeVisible()

    // Verify invalid tracking token shows safe error page
    await page.goto('/t/gecersiz-token-123')
    await expect(page.getByText(/Takip bağlantısı geçersiz veya süresi dolmuş/i)).toBeVisible()
  })
})
