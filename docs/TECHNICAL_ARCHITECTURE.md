# Teknik Mimari Dokümanı

**Doküman Durumu:** Taslak v1.0 (FAZ 0)  
**Tarih:** 29 Aralık 2026  
**Mimari Stil:** Modüler Monolit (Frontend SPA/PWA + BaaS/Serverless Backend)

---

## 1. Mimari İlkeler

1. **Modüler Monolit:** İlk sürümde mikroservis karmaşıklığı oluşturulmaz. Tek bir düzenli kod tabanı içinde iş alanları (`features/*`) birbirinden net sınırlarla ayrılır.
2. **Katman Ayrımı:** Arayüz (UI), iş mantığı (domain), veri erişimi (`repositories`) ve dış entegrasyonlar (`integrations`) ayrı katmanlarda yaşar. Bu sayede Faz 1'deki mock veri deposu, Faz 2–3'te arayüz kodunu bozmadan Supabase veri deposuyla değiştirilebilir.
3. **Veritabanı Merkezli Güvenlik:** Yetkilendirme, çoklu işletme izolasyonu ve peron çakışma kuralları yalnızca frontend'e bırakılmaz; PostgreSQL RLS, kısıtlamalar (`EXCLUDE USING GIST`) ve sunucu tarafı Edge Functions/RPC ile garanti edilir.
4. **Düşük Maliyet ve Taşınabilirlik:** Ücretsiz katmanlardan maksimum fayda sağlanır ancak hiçbir sağlayıcıya körü körüne kilitlenilmez (özellikle fotoğraf depolama katmanında `MediaStorageProvider` ile Supabase Storage → Cloudflare R2 geçişi kolay tutulur).

---

## 2. Teknoloji Yığını ve 2026 Doğrulaması

| Katman | Teknoloji | Doğrulanmış Güncel Durum (Aralık 2026) | Neden Seçildi? |
|---|---|---|---|
| **Build & Dev** | Vite | `v8.x` (Rolldown motoru) | Çok hızlı derleme, React + PWA ekosistemi olgun. |
| **UI Çatısı** | React + TypeScript | React `v19.x` + TS `v5.x` (strict) | Tip güvenliği, geniş bileşen ekosistemi, kolay bakım. |
| **Stil** | Tailwind CSS | `v4.x` (`@tailwindcss/vite`, `@theme`) | Mobil-öncelikli hızlı tasarım, sıfır runtime CSS yükü. |
| **Bileşen Sistemi** | shadcn/ui | `v4.x` CLI | Kodun sahipliği bizde, erişilebilir Radix/Base tabanlı bileşenler. |
| **Yönlendirme** | React Router | `v7.x` (Library/Data mode) | Sade SPA yönlendirmesi, korumalı rotalar, geniş topluluk desteği. *(Alternatif notu aşağıda)* |
| **Form & Doğrulama** | React Hook Form + Zod | RHF `v7.x` + Zod `v4.x` | Tek şemayla hem form doğrulama hem tip çıkarımı, minimum yeniden çizim. |
| **Sunucu Durumu** | TanStack Query | `v5.x` | Önbellekleme, iyimser güncelleme, otomatik yeniden deneme ve ağ toparlanması. |
| **PWA** | `vite-plugin-pwa` | Vite 8 uyumlu sürüm (`v1.x+` / `v2.x`) | Manifest, Service Worker, uygulama kabuğu çevrimdışı açılış. |
| **Veritabanı & Auth** | Supabase (PostgreSQL) | PostgreSQL 15/16+, RLS, Auth, Realtime | Hazır auth + gerçek ilişkisel PostgreSQL + GiST kısıtlamaları + RLS. |
| **Sunucu Mantığı** | Supabase Edge Functions | Deno tabanlı Edge Functions (+ Postgres RPC) | Anonim takip/onay/garanti erişimi, token doğrulama, imzalı URL üretimi, rate limiting. |
| **Depolama (MVP)** | Supabase Storage | Özel bucket + imzalı URL | Tek platformda başlangıç kolaylığı. (`MediaStorageProvider` ile R2'ye geçiş hazır.) |
| **Hosting** | Cloudflare Pages | Sınırsız statik trafik, 500 build/ay ücretsiz | Hızlı global CDN, kolay GitHub CI/CD, Türkiye'de düşük gecikme. |
| **Test & Kalite** | Vitest + Playwright + ESLint + `tsc` | Güncel kararlı sürümler | Birim, entegrasyon, RLS güvenlik ve mobil 360px E2E otomasyonu. |

> **Alternatif Değerlendirmesi (Şeffaflık Notu):**  
> - **React Router v7 vs. TanStack Router:** Başlangıçta istenen **React Router v7** ile ilerlenmesi önerilir; öğrenme eğrisi daha yumuşaktır ve SPA/PWA için fazlasıyla yeterlidir.  
> - **Supabase Storage vs. Cloudflare R2:** İlk demo/ilk 1–2 pilot işletmede kurulum basitliği için **Supabase Storage** uygundur (1 GB ücretsiz). Ancak 3–5+ aktif detailing stüdyosu fotoğraf yüklediğinde 1 GB hızla dolacağından, depolama katmanı ilk günden `MediaStorageProvider` arkasına alınarak **Cloudflare R2**'ye (10 GB ücretsiz + 0 TL egress) sorunsuz geçiş planlanmıştır.

---

## 3. Üst Düzey Sistem Mimarisi

```mermaid
flowchart TB
    subgraph Client["İstemci Katmanı (Mobil Öncelikli PWA - Cloudflare Pages)"]
        StaffUI["İşletme Paneli\n(/app/* — Auth Gerekli)"]
        PublicUI["Müşteri Ekranları\n(/s/:slug, /a/:token, /t/:token, /w/:token)"]
        MediaProc["İstemci Medya İşlemci\n(WebP + EXIF Temizleme + Kuyruk)"]
        SW["Service Worker\n(Yalnızca Uygulama Kabuğu)"]
    end

    subgraph Supabase["Backend Katmanı (Supabase)"]
        Auth["Supabase Auth\n(JWT + Oturum)"]
        Edge["Edge Functions / Safe RPC\n(Anonim Token Doğrulama, Rate Limit,\nİmzalı URL, Randevu Talebi)"]
        PG["PostgreSQL + RLS\n(Multi-Tenant + btree_gist + Audit)"]
        Storage["Supabase Storage\n(Private Bucket)"]
    end

    subgraph Future["Gelecek Entegrasyon Sınırları (MVP'de Boş/Pasif)"]
        R2["Cloudflare R2\n(MediaStorageProvider)"]
        Pay["PaymentProvider"]
        Doc["DocumentProvider"]
        Gov["GovernmentIntegrationProvider"]
        Notif["NotificationProvider"]
    end

    StaffUI --> Auth
    StaffUI --> PG
    StaffUI --> MediaProc
    MediaProc --> Storage
    PublicUI --> Edge
    Edge --> PG
    Edge --> Storage
    Storage -.->|"İleride geçiş"| R2
```

---

## 4. Önerilen Proje Klasör Yapısı

Kod içi klasör ve dosya isimleri tamamen tutarlı İngilizce tutulur; dokümantasyon `docs/` altında Türkçe yer alır.

```text
ProjectsDetailingSaaS/
├── docs/                              # Tüm Türkçe ürün, mimari ve test dokümanları
├── supabase/                          # Faz 2'den itibaren: SQL migrations, RLS, Edge Functions, seed
│   ├── migrations/
│   ├── functions/
│   │   ├── public-storefront/         # /s/:slug vitrin ve randevu talebi
│   │   ├── public-approval/           # /a/:token kabul onayı okuma/kaydetme
│   │   ├── public-tracking/           # /t/:token canlı araç takip özeti
│   │   └── public-warranty/           # /w/:token dijital garanti karnesi
│   └── tests/                         # pgTAP veya SQL/TS RLS izolasyon testleri
├── tests/
│   ├── e2e/                           # Playwright mobil (360px) ve masaüstü E2E testleri
│   └── unit/                          # Vitest birim testleri
├── public/                            # PWA ikonları, favicon, robots.txt
├── src/
│   ├── app/                           # Uygulama giriş noktası, router, providers, tema
│   │   ├── routes/
│   │   ├── providers/
│   │   └── layouts/                   # StaffLayout (koyu operasyon) & PublicLayout (prestijli müşteri)
│   ├── core/                          # Paylaşılan çekirdek altyapı
│   │   ├── config/                    # Ortam değişkenleri doğrulama (Zod ile)
│   │   ├── time/                      # UTC <-> Europe/Istanbul yardımcı fonksiyonları
│   │   ├── plate/                     # Türkçe plaka normalizasyon & doğrulama motoru
│   │   ├── media/                     # WebP sıkıştırma, EXIF temizleme, tekrar denemeli yükleyici
│   │   ├── whatsapp/                  # wa.me Click-to-Chat link ve Türkçe mesaj şablon üreticisi
│   │   └── security/                  # Rol kontrol yardımcıları (UI gösterim için)
│   ├── data/                          # Veri erişim soyutlaması (Repository desenleri)
│   │   ├── contracts/                 # Repository TypeScript arayüzleri
│   │   ├── mock/                      # Faz 1 tıklanabilir demo veri deposu (localStorage destekli)
│   │   └── supabase/                  # Faz 2+ gerçek Supabase veri deposu implementasyonları
│   ├── integrations/                  # Geleceğe hazır bağımsız dış servis adaptör sınırları
│   │   ├── storage/                   # MediaStorageProvider + SupabaseStorageAdapter (ileride R2Adapter)
│   │   ├── payments/                  # PaymentProvider (yalnızca kavramsal arayüz — MVP'de aktif değil)
│   │   ├── documents/                 # DocumentProvider (yalnızca kavramsal arayüz)
│   │   ├── government/                # GovernmentIntegrationProvider (yalnızca kavramsal arayüz)
│   │   └── notifications/             # NotificationProvider (MVP: WhatsAppClickToChatAdapter)
│   ├── features/                      # İş modülleri (Modüler Monolit sınırları)
│   │   ├── auth/                      # Giriş, çıkış, rol ve işletme seçimi
│   │   ├── organization/              # İşletme profili, hizmet kataloğu, peronlar, personel
│   │   ├── customers/                 # Müşteri listesi ve müşteri kartı
│   │   ├── vehicles/                  # Araç listesi, plaka arama, sahip geçmişi, araç detay
│   │   ├── intake/                    # 2 dakikalık fotoğraflı araç kabulü & hasar işaretleme
│   │   ├── board/                     # Günlük iş tahtası (ana ekran)
│   │   ├── work-orders/               # İş emri detayı, aşama geçmişi, süreç fotoğrafları
│   │   ├── calendar/                  # Peron takvimi (Günlük/Haftalık/Aylık) & randevu onayı
│   │   ├── storefront/                # Online işletme vitrini & üyeliksiz randevu talebi
│   │   ├── tracking/                  # Canlı araç takip ekranı (/t/:token)
│   │   ├── approval/                  # Müşteri dijital kabul onay ekranı (/a/:token)
│   │   ├── warranty/                  # Dijital teslim ve garanti karnesi (/w/:token)
│   │   └── reminders/                 # Bakım hatırlatma ekranı ve WhatsApp takibi
│   └── components/                    # Tasarım sistemi ortak bileşenleri
│       ├── ui/                        # shadcn/ui temel bileşenleri
│       └── shared/                    # Plaka rozeti, durum etiketi, fotoğraf görüntüleyici, boş durum
├── .env.example                       # Gizli anahtar içermeyen örnek ortam değişkenleri
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 5. Fotoğraf İşleme ve Depolama Mimarisi

Fotoğraflı araç kabulü ürünün en kritik değeridir; hem **hukuki kanıt bütünlüğü** hem de **mobil hız / düşük kota tüketimi** birlikte çözülmelidir.

### 5.1. Çift Kopya ve EXIF Politikası
- **Orijinal Kanıt Kopyası (`original`):** Kabul anında çekilen fotoğraf yüksek kalitede (makul çözünürlük sınırı: ör. uzun kenar `<= 2560px`, hasar ayrıntısını koruyan kalite `%88–90`, dosya boyutu üst sınırı `5 MB`) özel bucket'a kaydedilir. **Asla üzerine yazılmaz.** Sunucu zaman damgası ve SHA-256 içerik özeti (`checksum_sha256`) veritabanına yazılır.
- **Optimize Önizleme Kopyası (`preview_webp`):** Tarayıcı içinde Canvas/Web Worker ile WebP formatına dönüştürülür (uzun kenar `<= 1440px`, kalite `%80`, ortalama `120–250 KB`). Canvas yeniden çizimi doğal olarak **EXIF GPS konum ve cihaz seri bilgilerini temizler**.
- **Müşteriye Açık Görseller:** Müşteri takip, onay ve garanti sayfalarında **yalnızca EXIF verisi temizlenmiş `preview_webp`** kopyası kısa ömürlü imzalı URL (ör. 15–30 dk geçerli) üzerinden servis edilir.

### 5.2. Dosya Yolu ve Adlandırma Standardı
Tahmin edilebilir dosya isimleri (ör. `34ABC123_on.jpg`) kesinlikle kullanılmaz. UUID tabanlı hiyerarşi kullanılır:
```text
org/{organization_id}/wo/{work_order_id}/{category}/{random_uuid}_orig.webp
org/{organization_id}/wo/{work_order_id}/{category}/{random_uuid}_preview.webp
```
- Dosya tipi hem istemcide hem Storage politikasında yalnızca `image/webp`, `image/jpeg`, `image/png`, `image/heic` ile sınırlandırılır.
- Yükleme sırasında her fotoğraf için ayrı ilerleme çubuğu gösterilir; ağ kesilirse yalnızca başarısız olan dosya tekrar denenir.

### 5.3. `MediaStorageProvider` Soyutlaması
```typescript
export interface MediaStorageProvider {
  uploadObject(params: {
    path: string;
    file: Blob;
    contentType: string;
    onProgress?: (percent: number) => void;
  }): Promise<{ path: string; sizeBytes: number }>;

  getSignedReadUrl(path: string, expiresInSeconds: number): Promise<string>;
  deleteObject(path: string): Promise<void>;
}
```
Bu sınır sayesinde ileride `SupabaseStorageAdapter` yerine `CloudflareR2Adapter` (Cloudflare Worker veya Supabase Edge Function üzerinden presigned URL ile) takıldığında hiçbir ekran kodu değişmez.

---

## 6. Gelecek Modüller İçin Entegrasyon Sınırları

MVP'de **çalışan ödeme, e-fatura veya resmî kurum entegrasyonu kurulmayacak**, yalnızca mimari temizlik için aşağıdaki kavramsal arayüzler `src/integrations/` içinde tanımlı kalacaktır:

| Arayüz | Amaç | MVP Durumu |
|---|---|---|
| `MediaStorageProvider` | Dosya yükleme ve imzalı URL üretimi | **Aktif (Faz 2+):** Supabase Storage. İleride Cloudflare R2. |
| `NotificationProvider` | Müşteri bilgilendirme kanalları | **Aktif (MVP):** `WhatsAppClickToChatAdapter` (`wa.me`). İleride WhatsApp Cloud API / SMS. |
| `PaymentProvider` | Lisanslı ödeme kuruluşları (iyzico, PayTR, Stripe vb.) için bağımsız adaptör | **Pasif (Yalnızca tip/arayüz):** Kart numarası ve CVV veritabanında asla tutulmaz. |
| `DocumentProvider` | e-Fatura, e-Arşiv ve resmi belge üretimi | **Pasif (Yalnızca tip/arayüz)** |
| `GovernmentIntegrationProvider` | Resmî kurum / plaka / tramer / servis bildirim entegrasyonları | **Pasif (Yalnızca tip/arayüz)** |

---

## 7. Zaman Dilimi ve Türkçe Plaka Normalizasyonu

### 7.1. Zaman Dilimi Stratejisi
- **Veritabanı:** Tüm tarih/saat kolonları `TIMESTAMPTZ` olarak **UTC** saklanır.
- **İşletme Ayarı:** `organizations.timezone` varsayılan değeri `'Europe/Istanbul'` olur (ileride yurt dışı stüdyolar için genişleyebilir).
- **Arayüz:** Tüm randevu, peron takvimi, teslim saati ve işlem geçmişi gösterimleri `Intl.DateTimeFormat('tr-TR', { timeZone: orgTimezone })` (veya hafif tarih kütüphanesi `date-fns` + `@date-fns/tz`) üzerinden tutarlı biçimde dönüştürülür.

### 7.2. Türkçe Plaka Normalizasyonu
- Kullanıcı girişi: `" 34 abc-123 "` veya `"06 İST 45"`
- Normalizasyon kuralı (`plate_normalized`):
  1. Baş/son boşlukları temizle, boşluk/tire/nokta kaldır.
  2. Türkçe locale ile büyük harfe çevir (`toLocaleUpperCase('tr-TR')`) ve Türk plaka standartlarına göre ASCII uyumlu eşleştirme uygula (`İ→I`, `Ö→O`, `Ü→U`, `Ş→S`, `Ç→C`, `Ğ→G` arama toleransı için; standart Türk plakalarında zaten Ç/Ğ/İ/Ö/Ş/Ü bulunmaz).
  3. Gösterim formatı (`plate_display`): Okunaklı biçim (ör. `34 ABC 123`).
- Arama ve tekillik kontrolü daima `(organization_id, plate_normalized)` üzerinden yapılır.

---

## 8. PWA ve Çevrimdışı Güvenlik Politikası

- **Önbelleklenecekler (Service Worker):** Uygulama kabuğu (`index.html`, JS/CSS paketleri, fontlar, uygulama simgeleri, statik UI varlıkları).
- **ASLA Kalıcı Önbelleklenmeyecekler:** Müşteri telefonları, imzalı kanıt fotoğrafları, gizli token yanıtları ve hassas API cevapları Service Worker cache'ine **yazılmaz** (`NetworkOnly` politikası).
- **Bağlantı Kesintisi Koruması:**
  - Çevrimdışı duruma geçildiğinde üstte net bir durum bandı gösterilir: *"İnternet bağlantısı yok — kayıtlar bağlantı gelince tamamlanabilir."*
  - Aktif kabul veya iş emri form verileri yalnızca geçici taslakta tutulur; kaydetme başarısız olursa sahte başarı mesajı **asla** gösterilmez, net hata ve "Tekrar Dene" sunulur.
- **Kamera Erişimi:**
  - HTTPS zorunludur (Cloudflare Pages ve yerel geliştirme güvenlidir).
  - Birincil deneyim hızlı mobil kamera veya doğrudan yerel kamera tetikleyicisi (`<input type="file" accept="image/*" capture="environment">`) olarak sunulur; iOS Safari'de `getUserMedia` kısıtlamalarına takılmamak için yerel `capture` her zaman 1 dokunuş uzaklıktadır.
