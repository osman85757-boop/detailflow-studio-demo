# Maliyet Politikası, Ücretsiz Katman Limitleri ve Pilot İşletme Senaryosu

**Doküman Durumu:** Taslak v1.0 (FAZ 0)  
**Tarih:** 29 Aralık 2026  
**Temel Kural:** İlk demo ve geliştirme aşamaları **0 TL** maliyetle ilerler. Hiçbir servis "sonsuza kadar sınırsız ücretsiz" kabul edilmez; kredi kartı veya ücret gerektiren her geçiş öncesi proje sahibinden açık onay alınır.

---

## 1. Kullanılacak Altyapıların Ücretsiz Katman Limitleri (Aralık 2026 Doğrulaması)

| Servis | Ücretsiz Katman Limitleri | Kritik Kısıtlar ve Riskler |
|---|---|---|
| **GitHub** | Sınırsız private/public repo, 2.000 dk/ay Actions (private) | CI test çalıştırmaları makul tutulduğu sürece geliştirme ve küçük ekip için ücretsiz. |
| **Cloudflare Pages** | **Sınırsız** statik bant genişliği ve istek, **500 build/ay**, 100 özel alan adı, dosya başı max 25 MiB | Frontend SPA/PWA yayını için olağanüstü cömerttir. Pages Functions kullanılırsa 100.000 istek/gün sınırı vardır. |
| **Supabase Free Plan** | 2 aktif proje, **500 MB** PostgreSQL, **1 GB** Storage, **10 GB** toplam egress (5 GB standart + 5 GB önbellekli), 50.000 MAU Auth, 500.000 Edge Function çağrısı/ay, 200 eşzamanlı Realtime | **1) 7 gün hareketsizlikte proje otomatik duraklatılır (pause).**<br>**2) Otomatik günlük yedekleme ve PITR YOKTUR.**<br>**3) 1 GB Storage ve 5 GB standart egress fotoğraf ağırlıklı detailing işinde hızla dolar.** |
| **Cloudflare R2** *(Gelecek / Pilot Büyüme Seçeneği)* | **10 GB-ay** standart depolama, 1 milyon yazma / 10 milyon okuma/ay, **0 TL egress (trafik)** | **Önemli:** Ücretsiz katmanı aktifleştirmek için Cloudflare hesabında **kredi kartı tanımlanması gerekir** (kotayı aşmadıkça ücret kesilmez; aşım 2027 itibarıyla \$0.0185/GB-ay). Onay alınmadan etkinleştirilmez. |

---

## 2. Fotoğraf Tüketimi Mühendislik Hesabı

Bir profesyonel detailing stüdyosu ortalama:
- Ayda **40 araç** kabul etsin (günde ~1.5–2 araç; PPF/seramik stüdyoları için gerçekçi ortalama).
- Araç başına ortalama **12 fotoğraf** çeksin (8 kabul + 4 süreç/sonrası).
- İstemci WebP optimizasyonuyla fotoğraf başı ortalama:
  - Kanıt orijinali: `~750 KB`
  - EXIF'siz önizleme: `~180 KB`
  - Toplam fotoğraf başı: `~0.93 MB`
- **Araç başı depolama:** `12 × 0.93 MB ≈ 11.2 MB`
- **1 işletme / 1 ay depolama:** `40 × 11.2 MB ≈ 450 MB / ay`
- **1 işletme / 1 ay trafik (egress):** Müşteri + personel önizlemeleri ~3 kez açarsa: `40 × 12 × 0.18 MB × 3 ≈ 260 MB / ay`

> **Kritik Mühendislik Çıkarımı:**  
> Optimizasyon yapılsa bile tek bir aktif detailing stüdyosu ayda ~450 MB fotoğraf üretir. Yani Supabase Free Tier'ın `1 GB` depolaması **1 işletmeyle ~2 ayda**, **3 işletmeyle 3 haftada** dolar! Bu nedenle `MediaStorageProvider` + depolama kota uyarısı + Cloudflare R2'ye kolay geçiş tasarımı **zorunlu** bir mimari karardır.

---

## 3. Aşama Bazlı ve 10–20 Pilot İşletme Maliyet Senaryosu

### Senaryo A: Geliştirme ve Tıklanabilir Demo (FAZ 0 – FAZ 5 Geliştirme)
- **Hedef:** 0 TL.
- **Altyapı:** GitHub Free + Cloudflare Pages Free + Supabase Free (test verileriyle).
- **Toplam Aylık Maliyet:** **\$0 (~0 TL)** *(Yalnızca özel `.com` alan adı alınırsa yılda ~\$10–12)*.

### Senaryo B: İlk 1–3 Pilot İşletme (Gerçek Müşteri Verisi Başladığında)
Gerçek müşteri ve hasar kanıt verisi girildiğinde **7 gün duraklatma riski ve yedekleme eksikliği kabul edilemez**.
- **Supabase Pro Plan:** **\$25 / ay**
  - 7 gün duraklatma kalkar.
  - Günlük otomatik veritabanı yedeği (7 gün saklama) gelir.
  - 8 GB veritabanı, **100 GB Storage**, **250 GB egress** dahil olur.
- **Cloudflare Pages:** **\$0 / ay**
- **Toplam Aylık Maliyet:** **\$25 / ay**
- **Ticari Karşılaştırma:** Tek bir pilot detailing işletmesinden aylık **1.500–2.500 TL (~$40–70)** abonelik alındığında, **tek bir işletme tüm altyapı maliyetini fazlasıyla karşılar**.

### Senaryo C: 10 Pilot İşletme (6 Aylık Birikimli Kullanım)
- **Varsayım:** 10 işletme × 40 araç/ay = 400 araç/ay → ayda ~4.5 GB fotoğraf, 6 ayda **~27 GB** toplam fotoğraf, ayda ~3–5 GB trafik.
- **Veritabanı Boyutu:** 10 işletme × 6 ay metin/kayıt verisi ≈ **< 150 MB** (8 GB sınırının çok altında).
- **Seçenek 1 (Sadece Supabase Pro):** 100 GB Storage ve 250 GB Egress rahatça yeter → **\$25 / ay**.
- **Seçenek 2 (Supabase Pro + Cloudflare R2):** Uzun vadede 100 GB'ı aşmamak için medya R2'ye taşınırsa 27 GB R2 maliyeti ≈ **\$0.35 / ay** (ilk 10 GB ücretsiz) + **\$0 egress** → Toplam **~\$25.5 / ay**.

### Senaryo D: 20 Aktif İşletme (12 Aylık Birikimli Kullanım)
- **Varsayım:** 20 işletme × 40 araç/ay = 800 araç/ay → ayda ~9 GB fotoğraf, 12 ayda **~108 GB** toplam fotoğraf, ayda ~10–15 GB trafik.
- **Önerilen Yapı:**
  - **Supabase Pro:** **\$25 / ay** (veritabanı, auth, RLS, Edge Functions, günlük yedekleme).
  - **Cloudflare R2 (Medya):** ~108 GB (ilk 10 GB ücretsiz → 98 GB × \$0.0185 ≈ **\$1.82 / ay** + **\$0 egress**).
  - **Cloudflare Pages:** **\$0 / ay**.
  - **Toplam Altyapı Maliyeti:** **~\$27 / ay** *(İşletme başına yalnızca ~\$1.35/ay altyapı maliyeti — >%95 brüt yazılım marjı!)*.

---

## 4. Yedekleme ve Hizmet Sürekliliği Politikası

1. **Geliştirme Ortamı (Free Tier):** Gerçek işletme verisi tutulmaz; şema ve seed dosyaları Git'te saklanır.
2. **Pilot & Üretim Ortamı:**
   - Supabase Pro günlük otomatik yedeklemeleri aktif edilir.
   - Haftalık kritik tablo dışa aktarımı veya ikinci bölge yedekleme stratejisi (işletme sayısı 20'yi geçtiğinde PITR — Point-in-Time Recovery değerlendirilir).
   - Fotoğraf saklama politikası (ör. iptal edilmiş taslak fotoğrafların 30 gün sonra temizlenmesi, ancak onaylı hasar kanıt fotoğraflarının işletme aboneliği boyunca saklanması) netleştirilir.
3. **Kota İzleme:** Her işletme kendi panelinde depolama kullanımını görür; `%80` eşiğinde yöneticiye ve sistem sahibine uyarı verilir.
