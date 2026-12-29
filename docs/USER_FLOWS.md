# Kullanıcı Senaryoları ve İş Akışları

**Doküman Durumu:** Taslak v1.0 (FAZ 0)  
**Tarih:** 29 Aralık 2026

Bu doküman, gerçek bir oto detailing işletmesinin gün içindeki uçtan uca akışlarını adım adım tanımlar. Her akış **360px mobil telefon ekranı** önceliğiyle kurgulanmıştır.

---

## 1. Uçtan Uca Ana Yaşam Döngüsü

```mermaid
flowchart LR
    A["Online Vitrin\n(/s/isletme)"] --> B["Randevu Talebi\n(Onaysız)"]
    B --> C["İşletme Onayı +\nPeron Atama"]
    C --> D["Araç Kabulü\n(Fotoğraf + Hasar)"]
    D --> E["Müşteri Dijital Onayı\n(Hasar + Hizmet + KVKK)"]
    E --> F["Günlük İş Tahtası\n(Aşamalar + Süreç Foto)"]
    F --> G["Canlı Araç Takibi\n(/t/token)"]
    F --> H["Kalite Kontrol &\nTeslime Hazır"]
    H --> I["Teslim + Dijital\nGaranti Karnesi (/w/token)"]
    I --> J["Bakım Hatırlatma +\nWhatsApp Tekrar Satış"]
```

---

## 2. Akış 1: 2 Dakikada Fotoğraflı Araç Kabulü (En Kritik Akış)

**Aktörler:** Karşılama Personeli veya Usta + Araç Sahibi  
**Hedef Süre:** `<= 120 saniye`  
**Başlangıç:** Günlük İş Tahtası'ndaki sabit alt buton: **"+ Araç Kabul"** (veya onaylı randevu kartından **"Kabulü Başlat"**).

### Adım Adım Akış
1. **Plaka ve Araç Seçimi (15 sn):**
   - Personel plakayı yazar (ör. `34 abc 890`). Sistem otomatik `34ABC890` olarak normalize eder.
   - Araç kayıtlıysa marka/model/renk ve mevcut sahibi otomatik gelir.
   - Araç kayıtlı değilse yalnızca 4 alan sorulur: Plaka, Marka, Model, Renk (Yıl opsiyonel).
   - Eğer araç kayıtlı ama başka bir müşteriyle geldiyse: *"Araç sahibi değişti mi?"* tek dokunuşla yeni müşteri bağlanır (eski müşterinin kişisel notları gizli kalır).
2. **Müşteri ve Kabul Bilgileri (20 sn):**
   - Müşteri seçilir veya hızlı eklenir (Ad Soyad, Telefon).
   - Kilometre bilgisi girilir. (Opsiyonel tek dokunuş: yakıt seviyesi ve araç içi eşya notu).
   - Yapılacak hizmet(ler) katalogdan seçilir; tahmini teslim tarihi ve peron önerilir (randevudan geldiyse otomatik doludur).
3. **Fotoğraf Çekimi ve Hasar İşaretleme (60 sn):**
   - Kamera rehberi açılır: `Ön`, `Arka`, `Sağ Yan`, `Sol Yan`, `İç Mekan`, `KM Göstergesi`, `+ Hasar Detay`.
   - Personel telefon kamerasından hızlıca çeker. Her fotoğraf arka planda WebP'ye dönüştürülür, EXIF konumu silinir ve ilerleme göstergesiyle yüklenir.
   - Herhangi bir fotoğrafa dokunularak hasar pini bırakılır (Tür: Çizik / Göçük / Taş İzi / Boya Kusuru / Çatlak + kısa not).
4. **Müşteri Onayına Gönderme (15 sn):**
   - İş emri `awaiting_approval` (Müşteri Onayı Bekliyor) veya doğrudan kabul aşamasına alınır.
   - Personele iki hızlı seçenek sunulur:
     - **WhatsApp ile Onay Linki Gönder** (`wa.me` üzerinden müşteriye özel `/a/:token` bağlantısı).
     - **Müşteriye Uzat / QR Göster** (Müşteri kendi telefonundan QR okutarak onay ekranını açar).
5. **Müşterinin Dijital Onayı (10–20 sn):**
   - Müşteri kendi telefonunda onay sayfasını açar; özet araç bilgileri, kilometre, çekilen fotoğraflar ve işaretlenen hasar noktalarını görür.
   - Üç ayrı onay kutusunu işaretler:
     1. *Mevcut araç durumu ve fotoğraflı hasar tespit raporunu inceledim, onaylıyorum.*
     2. *Seçilen hizmet kapsamını ve tahmini teslim süresini onaylıyorum.*
     3. *KVKK Aydınlatma Metni'ni okudum, bilgilendirildim.*
   - Müşteri adını/onay butonunu onaylar. Sunucu; onay zamanını, metin sürümünü ve teknik kayıtları kaydeder.
   - İş emri otomatik olarak `queued` (İşleme Alınacak) aşamasına geçer ve personele bildirim görünür.

```mermaid
sequenceDiagram
    actor Staff as Personel (Mobil)
    participant App as İşletme Paneli
    participant API as Backend / DB
    actor Customer as Müşteri (Telefon)

    Staff->>App: Plaka gir (34ABC890) & KM & Hizmet seç
    Staff->>App: Fotoğrafları çek & hasar pini işaretle
    App->>API: Optimize WebP yükle + Kanıt kaydı oluştur
    API-->>App: İş emri (awaiting_approval) + Onay Token
    Staff->>Customer: WhatsApp linki veya QR kod göster
    Customer->>API: Onay ekranını aç (/a/token)
    API-->>Customer: Sadece kabul özeti, fotoğraflar ve metinler
    Customer->>API: Hasar + Hizmet + KVKK ayrı ayrı onayla
    API-->>App: consent_records yaz + iş emrini queued yap
```

---

## 3. Akış 2: Günlük İş Tahtası ve Süreç Fotoğrafı Paylaşımı

**Aktör:** Usta (Technician) / Yönetici  
**Amaç:** Islak/kirli elle en az dokunuşla işi ilerletmek ve müşteriyi güncel tutmak.

1. Usta uygulamayı açar; doğrudan **Günlük İş Tahtası** görünür.
2. Üstte yatay kaydırılabilir aşama filtreleri (Tümü, Yeni Kabul, Onay Bekleyen, İşlemde, Kalite Kontrol, Teslime Hazır) bulunur.
3. Her araç kartında: **Plaka, Marka/Model, Hizmet, Peron, Teslim Saati, Mevcut Aşama Rozeti** ve alt kısımda büyük bir birincil buton yer alır (ör. **`İşleme Al →`** veya **`Kalite Kontrole Geçir →`**).
4. Usta tek dokunuşla aşamayı ilerletir; yanlış dokunuşlara karşı 5 saniyelik *"Geri Al"* çubuğu veya onay diyaloğu (kritik geçişlerde, ör. `Teslim Edildi`) gösterilir.
5. Usta isterse kart içindeki **"Süreç Fotoğrafı Ekle"** butonuna basar, fotoğrafı çeker ve **"Müşteri takibinde göster"** anahtarını açar. Fotoğraf anında müşterinin `/t/:token` ekranına düşer.

---

## 4. Akış 3: Online Vitrin ve Randevu Talebinin İş Emrine Dönüşmesi

**Aktörler:** Potansiyel/Mevcut Müşteri + Karşılama/Yönetici

1. Müşteri işletmenin Instagram biyografisindeki `/s/apex-detailing` bağlantısına tıklar.
2. İşletmenin logosu, tanıtımı, hizmet kartları (ör. *"Tam Araç PPF — 3–4 Gün"*), örnek çalışma fotoğrafları ve çalışma saatleri yüklenir.
3. Müşteri **"Randevu Talebi Oluştur"** butonuna dokunur.
4. Hizmet seçer, tercih ettiği tarihi/saati, araç marka/model/plakasını, ad soyad ve telefonunu girip gönderir.
5. Müşteri ekranında net mesaj görünür: *"Talebiniz alındı. İşletme uygun peronu onayladıktan sonra sizinle iletişime geçecektir."* (Kesinleşmiş rezervasyon izlenimi verilmez.)
6. İşletme panelinde **"Bekleyen Randevu Talepleri"** bildirim rozeti artar.
7. Yönetici talebi açar:
   - **Onayla ve Perona Yerleştir:** Uygun peron ve başlangıç–bitiş aralığını (ör. 3 gün) seçer. Veritabanı çakışma yoksa rezervasyonu kesinleştirir. Tek dokunuşla müşteriye WhatsApp onay mesajı açılır.
   - **Alternatif Tarih Öner / Reddet:** Kısa notla durumu günceller ve WhatsApp mesaj şablonu açar.
8. Randevu günü araç geldiğinde yönetici randevu kartından **"Araç Kabulüne Dönüştür"** butonuna tıklar; araç ve müşteri bilgileri kabul formuna hazır gelir.

---

## 5. Akış 4: Peron Takvimi ve Çok Günlük İş Planlama

**Aktör:** Yönetici / Karşılama

1. Yönetici **Peron Takvimi** ekranını açar (Mobilde varsayılan Günlük/Ajanda görünümü; Haftalık ve Aylık sekmeleri mevcut).
2. Her peron ayrı satır/sütun olarak görünür (ör. `PPF Odası 1`, `PPF Odası 2`, `Seramik Kabini`, `Yıkama & Hazırlık`).
3. Çok günlük bir PPF işi (ör. Pazartesi 09:00 – Perşembe 18:00) kesintisiz bir blok olarak görünür.
4. Yönetici başka bir işi aynı perona çakışacak şekilde taşımaya çalışırsa:
   - Arayüz anında uyarı verir.
   - İki personel aynı anda aynı perona kayıt açmaya çalışsa bile veritabanı `23P01` çakışma hatası döndürür ve arayüz *"Bu peron seçilen tarih aralığında başka bir iş emri için dolu. Lütfen başka bir peron veya saat seçin."* mesajını gösterir.

---

## 6. Akış 5: Canlı Araç Takip Ekranı (`/t/:token`)

**Aktör:** Araç Sahibi (Üyeliksiz, Mobil Tarayıcı)

1. Müşteri WhatsApp'tan gelen `/t/a9f3...` bağlantısına dokunur.
2. Sayfa uygulama indirtmeden ve şifre istemeden açılır.
3. Müşteri şunları görür:
   - İşletme logosu ve adı.
   - Araç özeti (`Porsche Macan • Siyah` ve işletme ayarına göre maskeli/açık plaka).
   - Görsel aşama çubuğu (ör. `5/7: Uygulama Devam Ediyor — Seramik Kaplama`).
   - Tahmini teslim tarihi ve saati (`Europe/Istanbul`).
   - Yalnızca müşteriye açılmış süreç fotoğrafları galerisi (yakınlaştırma destekli).
   - Özet zaman çizelgesi (ör. *10:15 Araç teslim alındı*, *11:30 Boya düzeltme başladı*).
   - **WhatsApp ile Stüdyoya Yaz** / **Stüdyoyu Ara** butonları.
4. **Süre Sonu / İptal Senaryosu:** Token geçersiz, iptal edilmiş veya araç teslim edildikten sonra süresi dolmuşsa kullanıcıya güvenli ve kibar bir durum ekranı gösterilir; sistem hakkında teknik hata detayı sızdırılmaz.

---

## 7. Akış 6: Teslim, Dijital Garanti Karnesi ve Tekrar Satış

**Aktörler:** Yönetici/Karşılama + Müşteri

1. Araç `ready_for_delivery` (Teslime Hazır) aşamasına geldiğinde personel müşteriye WhatsApp'tan hazır bildirimi gönderir.
2. Teslim sırasında personel **"Teslim Et ve Dijital Karne Oluştur"** aksiyonunu çalıştırır:
   - Uygulanan işlemler ve kullanılan ürün/marka (ör. *XPEL Ultimate Plus PPF*, *Gtechniq Crystal Serum Ultra*) doğrulanır.
   - Garanti süresi (ör. 5 yıl) ve ilk bakım tarihi (ör. 1 ay sonra PPF kontrolü, 6 ay sonra seramik bakımı) seçilir.
   - Öncesi/sonrası vitrin fotoğrafları seçilir.
   - İşletmenin tanımlı garanti koşulları ve bakım önerileri eklenir.
3. Sistem:
   - İş emrini `delivered` yapar.
   - Canlı takip bağlantısını teslim politikasına göre kapatır (veya teslim özetine yönlendirir).
   - Ayrı ve uzun ömürlü bir **Dijital Garanti Karnesi** bağlantısı (`/w/:token`) üretir.
   - Gelecek bakım tarihleri için otomatik `reminder_tasks` kayıtları oluşturur.
4. Müşteri `/w/:token` sayfasında prestijli dijital karnesini görüntüler, isterse **"Yazdır / PDF Kaydet"** ile saklar.
5. **Bakım Zamanı Geldiğinde (6 ay sonra):**
   - İşletmenin **Bakım Hatırlatma** ekranında müşteri *"Bugün İletişime Geçilecekler"* listesine düşer.
   - Personel **"WhatsApp Mesajı Hazırla"** butonuna tıklar.
   - Sistem `wa.me` bağlantısını şu hazır metinle açar: *"Merhaba Ahmet Bey, 34 ABC 890 plakalı BMW 320i aracınızın 6 aylık seramik kaplama bakım zamanı geldi. Uygun olduğunuz bir gün için randevu planlamak ister misiniz?"*
   - Personel WhatsApp'ta mesajı gönderdikten sonra uygulamaya dönüp **"Gönderdim Olarak İşaretle"** butonuna basar. Sistem `draft_opened` durumundan `sent_confirmed` durumuna geçirir.

---

## 8. Hata, Zayıf İnternet ve İstisna Akışları

- **Fotoğraf Yükleme Kesilirse:** Fotoğraf kartında sarı uyarı ve **"Tekrar Dene"** butonu görünür; diğer fotoğraflar ve form verisi kaybolmaz.
- **Kabul Formu Yarıda Kalırsa:** Form alanları oturum içi geçici taslakta tutulur (hassas müşteri verisi çıkışta temizlenir).
- **Kamera İzni Reddedilirse:** Kullanıcıya neden izin gerektiği sade Türkçe ile açıklanır ve doğrudan telefonun yerel kamera/galeri seçicisini açan alternatif buton devreye girer.
- **Token Süresi Dolmuş veya Hatalıysa:** Arama motorlarına `noindex` başlığıyla birlikte sade *"Bu takip bağlantısının süresi dolmuş veya geçersiz. Güncel bilgi için stüdyo ile iletişime geçebilirsiniz."* ekranı gösterilir.
