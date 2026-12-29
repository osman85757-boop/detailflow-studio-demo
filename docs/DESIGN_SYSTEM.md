# Tasarım Sistemi ve Mobil UI/UX Standartları

**Doküman Durumu:** Taslak v1.0 (FAZ 0)  
**Tarih:** 29 Aralık 2026  
**Referans Cihaz Genişliği:** Öncelikli `360px` mobil ekran → `768px` tablet → `1280px+` masaüstü.

---

## 1. İki Farklı Deneyim, Tek Ürün Ailesi

Platform aynı tipografi, spacing ve bileşen mimarisini kullanır ancak kullanım amacına göre iki bilinçli görsel kimliğe ayrılır:

| Özellik | İşletme Operasyon Paneli (`/app/*`) | Müşteri Ekranları (`/s`, `/a`, `/t`, `/w`) |
|---|---|---|
| **Ortam & Kullanıcı** | Loş veya spot ışıklı detailing atölyesi; ustaların elleri ıslak/eldivenli olabilir, hızlı hareket ederler. | Müşterinin kendi telefonu (gün ışığı veya ev/ofis); yüksek fiyatlı işlem için prestij ve şeffaflık arar. |
| **Görsel Ton** | **Koyu Grafit Operasyon Teması** (yüksek kontrast, parlama yapmaz, aşama renkleri hemen seçilir). | **Prestijli Açık / Koyu Şık Vitrin Teması** (ferah boşluklar, kurumsal tipografi, işletmenin marka rengi vurgusu). |
| **Öncelik** | Hız, tek elle kullanım, büyük dokunma alanları, sıfır gereksiz animasyon. | Güven, okunabilirlik, yüksek kaliteli fotoğraf sunumu, sade akış. |

---

## 2. Renk Paleti (CSS Token Tasarımı — Tailwind v4 `@theme`)

### 2.1. İşletme Paneli (Koyu Grafit)
- **Ana Arka Plan (`--bg-canvas`):** `#0F1115` (Derin Grafit)
- **Kart Yüzeyi (`--bg-surface`):** `#171A21` (Mat Karbon)
- **Yükseltilmiş Yüzey (`--bg-elevated`):** `#1F242E`
- **Kenarlık (`--border-subtle`):** `#2A303C`
- **Birincil Metin (`--text-primary`):** `#F4F6FA` (WCAG AAA kontrast)
- **İkincil Metin (`--text-secondary`):** `#9AA3B2`
- **Birincil Vurgu (`--accent-primary`):** `#D97706` / `#F59E0B` (Premium Kehribar/Altın — otomotiv detayıyla güçlü kontrast) veya işletme özelleştirme rengi.

### 2.2. Müşteri Ekranları (Prestijli Açık Tema)
- **Ana Arka Plan:** `#F8F9FB` (Porselen Beyaz)
- **Kart Yüzeyi:** `#FFFFFF` (İnce `#E5E7EB` kenarlık + hafif gölge)
- **Başlık / Koyu Vurgu Alanı (Hero):** `#111318` (İşletme logosu ve araç başlığı için şık üst bant)
- **Birincil Metin:** `#111827`
- **İkincil Metin:** `#4B5563`
- **Marka Rengi:** İşletmenin `organizations.brand_color` ayarından dinamik alınır (varsayılan `#1D4ED8` veya `#B45309`), okunabilirlik için otomatik kontrast kontrolü yapılır.

### 2.3. İş Aşaması (Status) Renk Sistemi
Renk körlüğü ve hızlı tarama için her aşama **renk + ikon + kısa Türkçe etiket** ile birlikte gösterilir:

| Aşama (`status`) | Türkçe Etiket | Renk Kodu |
|---|---|---|
| `intake` | Yeni Kabul | Mavi (`#3B82F6`) |
| `inspection` | İnceleme | İndigo (`#6366F1`) |
| `awaiting_approval` | Onay Bekliyor | Kehribar (`#F59E0B`) |
| `queued` | İşleme Alınacak | Slate/Açık Gri (`#64748B`) |
| `in_progress` | İşlemde | Turuncu (`#F97316`) |
| `quality_check` | Kalite Kontrol | Mor (`#A855F7`) |
| `ready_for_delivery` | Teslime Hazır | Zümrüt Yeşil (`#10B981`) |
| `delivered` | Teslim Edildi | Koyu Yeşil/Nötr (`#059669`) |
| `cancelled` | İptal | Kırmızı (`#EF4444`) |

---

## 3. Tipografi ve Okunabilirlik

- **Ana Yazı Tipi:** `Inter` (sistem yedekli `system-ui, -apple-system, sans-serif`) — Türkçe karakter (`ğ, ü, ş, ı, İ, ö, ç`) desteği kusursuz.
- **Plaka ve Kodlar İçin:** `JetBrains Mono` veya `tabular-nums` (plaka rozeti ve kilometre sayıları net okunur).
- **Boyut Ölçeği (360px Mobil):**
  - Sayfa Başlığı: `20px` (SemiBold)
  - Kart Başlığı / Plaka: `16px–18px` (Bold)
  - Gövde Metni: `14px–15px` (Minimum `14px`; `11px` altı metin kullanılmaz)
  - Buton Metni: `15px–16px` (SemiBold)

---

## 4. Atölye Mobil Ergonomi Kuralları (Islak / Eldivenli El Standartları)

1. **Minimum Dokunma Hedefi:** Tüm etkileşimli butonlar ve kart aksiyonları en az **`48px × 48px`** (birincil aksiyonlar `52px–56px` yükseklik, tam genişlik) olur.
2. **Başparmak Bölgesi (Thumb Zone):** En sık kullanılan aksiyonlar (alt navigasyon, "+ Araç Kabul", "Sonraki Aşamaya Geç", "Fotoğraf Çek") ekranın alt yarısında konumlanır.
3. **Alt Navigasyon (Mobil — 5 Ana Sekme):**
   - `Tahta` (Günlük İş Tahtası — Ana Ekran)
   - `Takvim` (Peron Takvimi & Randevu Talepleri)
   - `+ Kabul` (Ortada belirgin hızlı araç kabul butonu)
   - `Hatırlatma` (Bakım & WhatsApp listeleri)
   - `Menü` (Müşteriler, Araçlar, Vitrin Önizleme, İşletme Ayarları)
4. **Sıfır Karmaşık Sürükle-Bırak Zorunluluğu:** Mobil ekranda sürükle-bırak (drag-and-drop) ustaları zorlar. Aşama ilerletme **tek dokunuşlu büyük butonla**, peron değiştirme ise **temiz alt sayfa (Bottom Sheet)** seçimiyle yapılır.
5. **Türk Plaka Rozeti Bileşeni (`PlateBadge`):** Sol tarafında ince mavi `TR` şeridi, net siyah/beyaz kontrastlı yüksek okunabilirlikli plaka bileşeni her kartta anında tanınmayı sağlar.

---

## 5. Fotoğraf Görüntüleme ve Hasar İşaretleme Arayüzü

- **Hasar İşaretleme (Pinning):** Fotoğraf tam ekran açılır; personel hasarlı noktaya parmağıyla tek dokunuş yapar. Alttan açılan hızlı çubukta 5 büyük hasar türü çipi (`Çizik`, `Göçük`, `Taş İzi`, `Boya Kusuru`, `Çatlak`) + opsiyonel kısa not seçilir.
- **Koordinat Hassasiyeti:** Pin koordinatları piksel yerine yüzde (`pos_x: 0..100`, `pos_y: 0..100`) kaydedilir; böylece 360px telefonda konulan işaret 1440px masaüstünde de tam aynı noktada görünür.
- **Öncesi / Sonrası Görüntüleyici:** Dijital garanti karnesinde basit ve pürüzsüz kaydırmalı veya yan yana öncesi/sonrası fotoğraf karşılaştırma bileşeni kullanılır.
- **Yazdırma / PDF Görünümü:** Garanti karnesinde `@media print` kurallarıyla butonlar gizlenir, A4 kağıda sığan temiz kurumsal sertifika düzeni oluşturulur.
