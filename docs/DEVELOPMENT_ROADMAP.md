# Fazlara Göre Geliştirme Planı (Roadmap)

**Doküman Durumu:** Taslak v1.0 (FAZ 0)  
**Tarih:** 29 Aralık 2026

Proje tek seferde değil, her biri kendi hedefine, test kriterlerine ve Git kaydına sahip **7 kontrollü faz** (Faz 0 – Faz 6) halinde geliştirilecektir. Bir fazın kabul kriterleri doğrulanmadan ve onay alınmadan sonraki faza geçilmez.

---

## Faz Özeti

| Faz | Adı | Temel Hedef | Maliyet |
|---|---|---|---|
| **FAZ 0** | Ürün ve Teknik Planlama *(Mevcut Faz)* | PRD, mimari, veritabanı, güvenlik, test, tasarım sistemi ve maliyet planının eksiksiz dokümante edilmesi. | 0 TL |
| **FAZ 1** | Tıklanabilir Mobil Demo | Backend/Supabase olmadan, gerçekçi mock verilerle uçtan uca çalışan 13 ekranlı mobil-öncelikli interaktif prototip. | 0 TL |
| **FAZ 2** | Backend ve Çoklu İşletme Altyapısı | Supabase yerel/bulut kurulumu, Auth, 22 tablo migration, RLS, rol yönetimi, Storage güvenliği ve otomatik 2-tenant RLS testleri. | 0 TL (Free Tier) |
| **FAZ 3** | İşletme Operasyonları (Gerçek Backend) | Müşteri/araç, 2 dakikalık fotoğraflı kabul, hasar işaretleme, müşteri onayı, iş tahtası, iş emri, `btree_gist` peron takvimi. | 0 TL (Free Tier) |
| **FAZ 4** | Müşteri Ekranları (Gerçek Backend) | Online vitrin (`/s/:slug`), üyeliksiz randevu talebi, kriptografik canlı araç takibi (`/t/:token`) ve süreç fotoğrafları. | 0 TL (Free Tier) |
| **FAZ 5** | Dijital Teslim ve Tekrar Satış | Dijital teslim ve garanti karnesi (`/w/:token`), yazdırılabilir PDF çıktı, bakım hatırlatma listeleri, WhatsApp Click-to-Chat. | 0 TL (Free Tier) |
| **FAZ 6** | Güvenlik, Pilot ve Yayınlama | Kapsamlı güvenlik/RLS denetimi, gerçek iPhone/Android kamera testi, kota uyarısı, yedekleme stratejisi, Cloudflare Pages yayını ve pilot işletme açılışı. | 0 TL → Pilot geçişinde değerlendirilir |

---

## FAZ 0 — Ürün ve Teknik Planlama (Aktif)
- **Hedef:** Kod yazmadan önce ürünün, veritabanının, güvenliğin ve ekranların tüm belirsizliklerini çözmek.
- **Çıktılar:** `docs/` altında 12 Türkçe teknik ve ürün dokümanı + ilk Git commit.
- **Tamamlanma Kriteri (DoD):** Tüm dokümanların birbiriyle tutarlı olması ve ürün sahibinin onayının alınması.

---

## FAZ 1 — Tıklanabilir Demo (Backend Yok)
- **Hedef:** Gerçek bir detailing stüdyosu sahibine telefonundan gösterip "Bunu her gün kullanır mısın?" sorusunu sorabileceğimiz, tüm butonları ve formları çalışan prototip.
- **Kapsam Kuralları:**
  - Henüz Supabase, gerçek auth ve gerçek bulut depolama **kurulmaz**.
  - `src/data/mock/` altında `localStorage` destekli zengin Türkçe örnek veri (ör. *Apex Detailing Studio*, gerçekçi araçlar, PPF/Seramik iş emirleri, 3 peron, 4 personel rolü) kullanılır.
  - Demo rol değiştirici ile Owner / Manager / Technician / Receptionist ekran farkları test edilebilir.
  - Kamera/dosya seçimi ile gerçek telefon kamerasından fotoğraf çekip hasar pini koyma demoda çalışır.

### Faz 1 Tıklanabilir Demo — 13 Ekran Listesi

| # | Ekran Adı | Rota | Temel Etkileşimler |
|---|---|---|---|
| 1 | **İşletme Ana Ekranı / Özet & Navigasyon** | `/app` *(Günlük İş Tahtası ana giriş + üst KPI şeridi)* | Günlük özet (aktif araç, onay bekleyen, bugün teslim, yaklaşan bakım), hızlı "+ Araç Kabul", demo rol seçici. |
| 2 | **Günlük İş Tahtası** | `/app/board` | 8 aşama filtresi, araç kartları, tek dokunuşla sonraki aşamaya geçirme, geri alma (undo) barı, aşama geçmişi. |
| 3 | **Araç Kabul Ekranı (2 Dk Wizard)** | `/app/intake` | Plaka arama/normalizasyon, hızlı araç/müşteri oluşturma, KM/yakıt/eşya, hizmet ve peron seçimi. |
| 4 | **Fotoğraf Çekimi, Hasar İşaretleme & Önizleme** | `/app/intake` (Adım 3) & `/app/work-orders/:id/photos` | Telefon kamerası/dosya seçimi, standart açı rehberi, fotoğraf üstüne dokunarak hasar pini ekleme, müşteri görünürlük anahtarı. |
| 5 | **Araç Detay Ekranı** | `/app/vehicles/:id` | Araç profili, plaka, mevcut ve geçmiş sahipler, tüm geçmiş iş emirleri, kabul raporları ve garanti kayıtları. |
| 6 | **Müşteri Kartı** | `/app/customers/:id` | İletişim bilgileri, araç listesi, işlem geçmişi, iç notlar, tek dokunuşla WhatsApp açma. |
| 7 | **İş Emri Detay Ekranı** | `/app/work-orders/:id` | Aşama ilerletme, kabul/süreç fotoğrafları, hasar listesi, zaman çizelgesi (`events`), müşteri onay durumu, takip/onay link paylaşımı, iç notlar. |
| 8 | **Peron Takvimi** | `/app/calendar` | Günlük / Haftalık / Aylık görünüm, çok günlük PPF blokları, peron değiştirme, çakışma uyarısı simülasyonu, bekleyen randevu taleplerini onaylayıp perona yerleştirme. |
| 9 | **Online İşletme Vitrini** | `/s/:slug` | İşletme logosu, tanıtımı, hizmet kartları (süre/açıklama), görsel portföy, çalışma saatleri, iletişim. |
| 10 | **Müşteri Randevu Talebi** | `/s/:slug/request` | Üyeliksiz tarih/saat/hizmet/araç talep formu; gönderince işletmenin "Bekleyen Talepler" kutusuna düşer. |
| 11 | **Canlı Araç Takip Ekranı** | `/t/:token` | Üyeliksiz, prestijli müşteri ekranı; aşama çubuğu, tahmini teslim, müşteriye açık süreç fotoğrafları, zaman çizelgesi, stüdyo iletişimi. *(İç notlar kesinlikle yok.)* |
| 12 | **Dijital Teslim ve Garanti Karnesi** | `/w/:token` | Uygulanan işlemler, ürün/marka, garanti başlangıç/bitiş, işletme vs üretici garanti ayrımı, öncesi/sonrası karşılaştırma, bakım önerileri, yazdırılabilir çıktı. |
| 13 | **Bakım Hatırlatma Ekranı** | `/app/reminders` | 4 sekme (Bugün / Yaklaşan / Geciken / Yarın Randevusu Olanlar), `wa.me` hazır mesaj açma ve "Gönderdim Onayla" akışı. |

*(Ek olarak Faz 1 içinde: **Müşteri Dijital Kabul Onay Ekranı `/a/:token`** — hasar + hizmet + KVKK 3 ayrı kutulu onay — ve **İşletme Ayarları `/app/settings`** de akışın kopmaması için çalışır halde yer alacaktır.)*

- **Faz 1 Tamamlanma Kriteri (DoD):**
  - `tsc --noEmit`, `eslint`, birim testleri ve Playwright 360px mobil E2E testleri yeşil.
  - Antigravity tarayıcı aracı ile 13 ekranın tamamı açılıp uçtan uca akış (randevu talebi → onay → kabul → fotoğraf/hasar → müşteri onayı → iş tahtası → canlı takip → dijital garanti → bakım hatırlatma) konsol hatasız doğrulanmış.
  - Git commit oluşturulmuş.

---

## FAZ 2 — Backend ve Çoklu İşletme Altyapısı
- **Hedef:** Güvenli Supabase + PostgreSQL + Auth + RLS + Storage temelini atmak.
- **İş Paketleri:**
  1. Supabase yerel geliştirme kurulumu ve `.env.example` güncellemesi (henüz ücretli özellik yok).
  2. SQL migration dosyaları (22 tablo, indeksler, `btree_gist` exclusion constraint, trigger'lar).
  3. Tüm tablolarda RLS politikaları ve 4 rol yetki kontrolü.
  4. Storage özel bucket (`vehicle-media`) ve vitrin bucket (`storefront-public`) + erişim politikaları.
  5. Otomatik 2-işletmeli (Tenant A vs Tenant B) RLS izolasyon test paketi.
- **DoD:** Tenant A kullanıcısının Tenant B'nin hiçbir tablosuna ve dosyasına erişemediği otomatik testlerle kanıtlanır; RLS testleri geçmeden Faz 3'e geçilmez.

---

## FAZ 3 — İşletme Operasyonları (Gerçek Backend Bağlantısı)
- **Hedef:** Faz 1'deki mock veri deposunu `src/data/supabase/` implementasyonlarıyla değiştirmek.
- **İş Paketleri:**
  1. Gerçek giriş/çıkış, işletme/rol bağlamı ve işletme ayarları CRUD.
  2. Müşteri & araç CRUD, plaka arama ve sahip değişimi tarihçesi.
  3. İstemci tarafı WebP/EXIF temizleyici + çift kopyalı (`original` + `preview`) tekrar denemeli fotoğraf yükleyici.
  4. 2 dakikalık araç kabulü, hasar işaretleme ve `/a/:token` gerçek Edge Function tabanlı müşteri dijital onayı (`consent_records`).
  5. Günlük İş Tahtası + değiştirilemez `work_order_events` + opsiyonel Supabase Realtime güncelleme.
  6. Peron Takvimi + PostgreSQL `23P01` çakışma koruma doğrulaması.
- **DoD:** Tüm operasyonel testler gerçek Supabase üzerinde geçer; peron çakışma ve kanıt üzerine yazma engeli otomatik testle doğrulanır.

---

## FAZ 4 — Müşteri Ekranları (Gerçek Backend)
- **Hedef:** Üyeliksiz tüm müşteri akışlarını güvenli Edge Functions üzerinden canlıya almak.
- **İş Paketleri:**
  1. `public-storefront` Edge Function: `/s/:slug` okuma ve hız sınırlı randevu talebi oluşturma.
  2. `public-tracking` Edge Function: `/t/:token` SHA-256 hash doğrulama, daraltılmış DTO, kısa ömürlü imzalı fotoğraf URL'leri, `noindex` & `no-referrer`.
  3. Token iptal, yenileme ve teslim sonrası otomatik kapanma mekanizması.
- **DoD:** Geçersiz/süresi dolmuş/iptal token testleri ve iç not sızıntı testi `%100` başarılı.

---

## FAZ 5 — Dijital Teslim, Garanti ve Tekrar Satış
- **Hedef:** Teslim anını prestijli hale getirmek ve bakım hatırlatmalarıyla tekrar gelir oluşturmak.
- **İş Paketleri:**
  1. Teslim sihirbazı: garanti karnesi üretimi + otomatik bakım görevlerinin oluşturulması.
  2. `public-warranty` Edge Function: `/w/:token` ayrı erişim politikası, öncesi/sonrası karşılaştırma, `@media print` temiz PDF çıktısı.
  3. Bakım hatırlatma ekranı (4 liste) + WhatsApp Click-to-Chat (`wa.me`) + dürüst durum geçişleri (`draft_opened` → `sent_confirmed`).
- **DoD:** Teslimden garanti karnesine ve bakım hatırlatma WhatsApp akışına kadar tüm E2E testler yeşil.

---

## FAZ 6 — Güvenlik Denetimi, Pilot ve Yayınlama
- **Hedef:** Gerçek bir detailing işletmesinin günlük işini güvenle emanet edebileceği üretim kalitesine ulaşmak.
- **İş Paketleri:**
  1. Kapsamlı güvenlik denetimi (RLS, Storage, Edge Function rate limit, OWASP kontrol listesi, log maskeleme).
  2. PWA manifest, ikonlar, çevrimdışı kabuk testi ve depolama kota takip uyarısı (`%80` eşik).
  3. Gerçek iPhone (iOS Safari) ve Android (Chrome) cihazlarda kamera, yükleme, zayıf internet (3G throttle) ve dokunma ergonomisi testi.
  4. Cloudflare Pages dağıtımı, özel alan adı/HTTPS doğrulaması ve yedekleme prosedürü (ücretsiz plan kısıtları göz önünde bulundurularak pilot öncesi Pro plan / R2 geçiş kararı).
  5. 1–3 pilot işletme ile kontrollü canlı kullanım ve geri bildirim döngüsü.
- **DoD:** Tüm güvenlik, performans ve gerçek cihaz kontrol listeleri onaylı; pilot işletme canlı kullanıma hazır.

---

## Git ve Branch Disiplini
- `main`: Her zaman derlenen, testleri geçen kararlı faz sürümleri.
- Büyük fazlar ve özellikler için `feat/phase-1-demo`, `feat/phase-2-backend-rls` gibi branch'ler açılır; doğrulandıktan sonra `main`'e birleştirilir.
- Her faz tamamlandığında anlamlı Türkçe/İngilizce özetli Git commit atılır.
- `.env` ve gizli anahtarlar `.gitignore` ile kesinlikle dışarıda tutulur.
