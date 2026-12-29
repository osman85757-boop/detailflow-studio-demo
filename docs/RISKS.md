# Teknik, Ürün, Hukuki ve Operasyonel Riskler

**Doküman Durumu:** Taslak v1.0 (FAZ 0)  
**Tarih:** 29 Aralık 2026

Bu doküman, projenin geliştirme ve ticari pilot süreçlerinde karşılaşılabilecek temel riskleri, olasılık/etki puanlarını ve somut azaltma planlarını içerir.

---

## 1. Risk Özeti Matrisi

| ID | Kategori | Risk | Olasılık | Etki | Öncelik |
|---|---|---|---|---|---|
| R-01 | Operasyon / Altyapı | Supabase Ücretsiz Plan'ın 7 gün hareketsizlikte projeyi otomatik duraklatması | Yüksek | Yüksek | **Kritik** |
| R-02 | Maliyet / Kota | Fotoğraf yoğunluğu nedeniyle Supabase 1 GB Storage / 5 GB Egress kotasının erken dolması | Yüksek | Yüksek | **Kritik** |
| R-03 | Veri Kaybı | Supabase Ücretsiz Plan'da otomatik veritabanı yedeğinin bulunmaması | Orta | Çok Yüksek | **Kritik** |
| R-04 | Güvenlik | Yeni eklenen bir tabloda RLS politikasının unutulması veya yanlış yazılması (Tenant sızıntısı) | Düşük | Çok Yüksek | **Kritik** |
| R-05 | Mobil / Donanım | iOS Safari'de `getUserMedia` kamera izinleri, HEIC formatı ve yüksek çözünürlük bellek taşması | Yüksek | Orta | **Yüksek** |
| R-06 | Ürün / Adaptasyon | Ustaların araç kabulünü "çok uzun sürüyor" diyerek atlaması ve eski WhatsApp alışkanlığına dönmesi | Orta | Çok Yüksek | **Yüksek** |
| R-07 | Hukuk / KVKK | Dijital garanti karnesinin resmi üretici garantisi sanılması veya KVKK aydınlatma/yurt dışı aktarım eksikliği | Orta | Yüksek | **Yüksek** |
| R-08 | Ağ / Atölye | Kapalı detailing garajlarında zayıf Wi-Fi/4G yüzünden fotoğraf yüklemelerinin yarıda kesilmesi | Yüksek | Orta | **Yüksek** |
| R-09 | Güvenlik / Gizlilik | Müşteri takip linkinin yanlışlıkla üçüncü kişilere iletilmesiyle plaka/araç bilgisi görünmesi | Orta | Orta | **Orta** |
| R-10 | Kapsam Kayması | İlk sürüme fatura, stok, prim veya pazaryeri özellikleri eklenerek MVP'nin gecikmesi | Orta | Yüksek | **Orta** |

---

## 2. Detaylı Risk Analizi ve Azaltma Planları

### R-01: Supabase Ücretsiz Plan 7 Günlük İnaktivite Duraklatması
- **Risk:** Demo veya düşük trafikli test döneminde 7 gün istek gelmezse Supabase PostgreSQL örneğini uyutur; kullanıcı açtığında uygulama çalışmaz.
- **Azaltma:** Geliştirme ve demo aşamasında bu durum bilinçli olarak yönetilir. Gerçek işletme (pilot) canlıya alındığı an **Supabase Pro Plan (\$25/ay)** geçişi zorunlu üretim şartı olarak önerilir (Pro plan duraklatmayı kaldırır ve günlük otomatik yedekleme sağlar).

### R-02: Fotoğraf Kotası ve Egress Tüketimi
- **Risk:** Tek bir araç kabulünde 10–12 fotoğraf + süreçte 5 fotoğraf = ~15 fotoğraf çekilir. Ham telefon fotoğrafı (4–6 MB) doğrudan yüklenirse tek araç `75 MB` tüketir ve `1 GB` kota yalnızca **13 araçta** dolar!
- **Azaltma:**
  1. İstemci tarafında akıllı WebP optimizasyonu (orijinal kanıt `<= 800 KB–1.2 MB`, önizleme `~150–220 KB`) ile araç başı toplam tüketim `~12–15 MB` seviyesine indirilir (~70–80 araç/GB).
  2. Yönetici panelinde `%80` eşik uyarısı gösteren depolama kota çubuğu kurulur.
  3. `MediaStorageProvider` sayesinde 3–5+ pilot işletmeye çıkıldığında fotoğraf depolaması **Cloudflare R2**'ye (10 GB ücretsiz, 0 egress ücreti) taşınır.

### R-03: Otomatik Yedekleme Eksikliği ve Veri Kaybı
- **Risk:** Ücretsiz planda otomatik günlük yedekleme ve Point-in-Time Recovery (PITR) yoktur. Gerçek işletmelerin müşteri ve kanıt verisi kaybolursa ticari itibar geri döndürülemez biçimde zarar görür.
- **Azaltma:**
  - Faz 1–5 geliştirme aşamasında sahte/test verileri kullanılır.
  - Gerçek pilot işletme verisi girmeden önce: ya **Supabase Pro** (günlük 7 gün saklanan otomatik yedek) aktif edilir ya da onaylı harici şifreli `pg_dump` yedekleme süreci kurulur.

### R-04: Çoklu İşletme Veri Sızıntısı (RLS Hatası)
- **Risk:** İki rakip detailing stüdyosu aynı platformu kullanırken birinin diğerinin müşterisini görmesi felakettir.
- **Azaltma:** Her tabloda `FORCE ROW LEVEL SECURITY`, `anon` rolüne sıfır tablo erişimi, her migration'da RLS denetim kuralı ve Faz 2'de **otomatik 2-işletmeli RLS test paketi** zorunludur.

### R-05: iOS Safari Kamera ve HEIC Uyumluluğu
- **Risk:** iOS Safari'de PWA içinden `getUserMedia` izinleri zaman zaman sıfırlanabilir; 48 MP iPhone fotoğrafları Canvas'ta yeniden boyutlandırılırken düşük RAM'li telefonlarda sekmeyi çökertebilir.
- **Azaltma:**
  - `getUserMedia` yanında her zaman güvenilir yerel kamera seçicisi (`<input type="file" accept="image/*" capture="environment">`) 1 dokunuşta sunulur.
  - Fotoğraflar seri (sıralı) olarak işlenir, `URL.createObjectURL` sonrası bellek anında `revokeObjectURL` ile boşaltılır.
  - Faz 6'da gerçek iPhone ve Android cihazlarda zorunlu saha testi yapılır.

### R-06: Atölye Personelinin Kullanım Direnci
- **Risk:** Kabul ekranı 15 zorunlu alan sorarsa veya butonlar küçükse ustalar ürünü kullanmaz.
- **Azaltma:** 2 dakikalık sihirbaz (asgari zorunlu alan), `>= 48px` yüksekliğinde büyük dokunma hedefleri, tek dokunuşla aşama ilerletme ve Faz 1 tıklanabilir demoyu gerçek stüdyo personeline telefonunda deneterek erken doğrulama.

### R-07: Hukuki Sorumluluk, Garanti Metni ve KVKK
- **Risk:** Müşteri dijital garanti karnesini PPF/seramik üreticisinin resmi garantisi sanabilir veya KVKK aydınlatması/yurt dışı veri aktarımı eksik kalabilir.
- **Azaltma:**
  - Dijital karnede *"İşletme Hizmet Koşulları"* ile *"Üretici Garanti Bilgilendirmesi"* kesin olarak ayrılır ve hukuki bilgilendirme notu eklenir.
  - Hasar raporu, hizmet kapsamı ve KVKK aydınlatması 3 ayrı onay kaydı olarak tutulur.
  - Supabase bölgesi AB (`eu-central-1` Frankfurt) seçilir; pilot öncesi işletmelere KVKK sözleşmesi / aydınlatma sorumluluğu şeffafça bildirilir.

### R-08: Kapalı Garajlarda Zayıf İnternet Bağlantısı
- **Risk:** Bodrum/kapalı detailing garajlarında internet sinyali dalgalanır; 10 fotoğrafı tek seferde göndermek zaman aşımına uğrayabilir.
- **Azaltma:** Fotoğraflar küçük optimize parçalar halinde, dosya başına ilerleme çubuğuyla tek tek yüklenir; başarısız olanlar işaretlenir ve tek dokunuşla yalnızca kalanlar tekrar denenir.

### R-09: Takip Linki Mahremiyeti
- **Risk:** Müşteri takip linkini arkadaşına veya WhatsApp grubuna atabilir.
- **Azaltma:** İşletme ayarlarında plaka maskeleme opsiyonu (`34 *** 123`), canlı takipte müşteri telefonu/adresi göstermeme, `noindex`/`no-referrer` başlıkları ve teslimden sonra canlı takibin otomatik kapanması.

### R-10: Kapsam Kayması (Scope Creep)
- **Risk:** İlk sürüm bitmeden e-fatura, stok, POS eklemeye kalkmak ürünün aylarca çıkmamasına yol açar.
- **Azaltma:** `docs/MVP_SCOPE.md` sınırlarına sadık kalınır; gelecek modüller yalnızca `src/integrations/` altında pasif arayüz olarak tutulur.
