# MVP Kapsamı ve Kapsam Dışı Özellikler

**Doküman Durumu:** Taslak v1.0 (FAZ 0)  
**Tarih:** 29 Aralık 2026

Bu doküman, ilk ticari sürümün (MVP) sınırlarını kesin olarak çizer. Amaç, ürünü gereksiz özelliklerle şişirmeden **gerçek bir oto detailing stüdyosunun her gün kullanmak ve ödeme yapmak isteyeceği** çekirdek değeri eksiksiz sunmaktır.

---

## 1. MVP Kapsamındaki Modüller (Dahil Olanlar)

| Modül | MVP'de Kesinlikle Olacak Özellikler |
|---|---|
| **1. Çoklu İşletme & Yetkilendirme** | Multi-tenant veri izolasyonu (RLS), 4 rol (`owner`, `manager`, `technician`, `receptionist`), e-posta/şifre girişi, şube genişlemeye hazır `locations` yapısı. |
| **2. İşletme Yönetimi** | Profil (ad, slug, logo, telefon, adres, saatler, sosyal medya, marka rengi), hizmet kataloğu (ad, açıklama, süre, fiyat, bakım aralığı), peron tanımlama, personel yönetimi. |
| **3. Müşteri & Araç Yönetimi** | Müşteri CRUD, araç CRUD, Türkçe plaka normalizasyonu ve hızlı plaka arama, çoklu araç ve araç sahip değişimi tarihçesi, araç işlem geçmişi. |
| **4. Fotoğraflı Araç Kabulü** | 2 dakikalık mobil kabul akışı, doğrudan kamera + capture fallback, fotoğraf üzerinde dokunarak hasar işaretleme, sunucu zaman damgalı değiştirilemez kanıt fotoğrafları, istemci WebP + EXIF temizleme, müşterinin kendi eriştiği ayrı onay ekranı (Hasar Raporu + Hizmet Kapsamı + KVKK ayrı kayıt). |
| **5. Günlük İş Tahtası** | 8 temel aşamalı mobil-öncelikli kart görünümü, büyük tek dokunuşlu aşama ilerletme, değiştirilemez aşama geçiş geçmişi (`work_order_events`). |
| **6. İş Emri & Peron Takvimi** | Randevu talebi ile iş emri ayrımı, çok günlük PPF/seramik destekli peron rezervasyonu, PostgreSQL seviyesinde çakışma engelleme (`btree_gist`), Günlük/Haftalık/Aylık görünüm, peron değiştirme, UTC saklama / `Europe/Istanbul` gösterim. |
| **7. Online İşletme Vitrini** | `/s/:slug` işletmeye özel sayfa, logo/tanıtım/hizmetler/portföy/saatler/iletişim, üyeliksiz randevu talep formu, işletme onayından sonra kesinleşme. |
| **8. Canlı Araç Takip Sistemi** | `/t/:token` üyeliksiz takip ekranı, SHA-256 hash'li iptal edilebilir ve süreli token, yalnızca izin verilen veriler ve müşteriye açık fotoğraflar, arama motoru `noindex`, rate-limit, teslim sonrası kapanabilir canlı takip. |
| **9. Dijital Teslim & Garanti Karnesi** | `/w/:token` ayrı erişim politikasıyla dijital karne, yapılan işlemler, ürün/marka, garanti tarihleri, düzenlenebilir işletme koşulları (üretici garantisinden ayrılmış), öncesi/sonrası fotoğraflar, bakım önerileri, yazdırılabilir/PDF çıktı. |
| **10. Bakım Hatırlatma & WhatsApp** | Bugün iletişime geçilecekler / yaklaşanlar / gecikenler / yarın randevusu olanlar listeleri, hazır mesajlı WhatsApp Click-to-Chat (`wa.me`), dürüst durum takibi (açıldı ≠ gönderildi). |
| **11. Mobil PWA & Kota Takibi** | 360px mobil öncelikli tasarım, Web App Manifest, uygulama kabuğu çevrimdışı açılabilme, yükleme ilerleme & tekrar deneme, depolama kota göstergesi ve eşik uyarısı. |

---

## 2. MVP Kapsam Dışı Özellikler (İlk Sürümde Kesinlikle Yapılmayacaklar)

Aşağıdaki özellikler ilk sürümde **kodlanmayacak**, sahte ekran veya çalışmayan buton olarak **yer almayacaktır**:

| Kapsam Dışı Alan | Neden MVP'de Yok? | Mimari Hazırlık Düzeyi |
|---|---|---|
| **Sanal POS & Kredi Kartı Tahsilatı** | BDDK/PCI-DSS, ödeme kuruluşu sözleşmeleri ve iade süreçleri MVP hızını keser; stüdyolar zaten fiziksel POS/IBAN kullanır. | Yalnızca kavramsal `PaymentProvider` arayüzü ve veri modelinde ödeme kaydı eklenebilir uç noktalar. Kart verisi kesinlikle saklanmaz. |
| **Fatura, e-Fatura, e-Arşiv** | GİB/özel entegratör sözleşmesi ve mali müşavirlik kuralları gerektirir. | Kavramsal `DocumentProvider` arayüzü. |
| **Resmî Kurum API Entegrasyonları** | e-Devlet, SBM/Tramer, noter vb. resmi erişim izinleri gerektirir. | Kavramsal `GovernmentIntegrationProvider` arayüzü. |
| **Muhasebe & Finansal Raporlama** | Cari hesap, KDV, gider takibi ayrı bir ürün sınıfıdır; işletmeler mevcut muhasebe yazılımlarına sahiptir. | İş emrinde yalnızca bilgi amaçlı tahmini/anlaşılan tutar alanı tutulur. |
| **Kimyasal & Stok Yönetimi** | Rulo metre takibi, cila ml tüketimi atölye personelinin veri giriş yükünü çok artırır. | Faz 2+ opsiyonel modül olarak ayrı şema alanına eklenebilir. |
| **Personel Prim & Maaş Yönetimi** | İşletmeden işletmeye değişen karmaşık hesaplamalar içerir. | İş emrinde `assigned_to` ve aşama geçmişi zaten tutulur; ileride prim raporuna temel oluşturur. |
| **Otomatik WhatsApp Cloud API** | Meta işletme doğrulaması, şablon onayı ve mesaj başı ücret maliyeti doğurur. | Kavramsal `NotificationProvider` arayüzü; MVP'de ücretsiz `wa.me` Click-to-Chat. |
| **Şehir Geneli İşletme Pazaryeri** | Ürün konumlandırmasına ve B2B güvenine doğrudan aykırıdır. | Bilinçli olarak hiç planlanmaz. |
| **Tam Çevrimdışı (Offline-First) Senkronizasyon** | Çakışma çözümü (CRDT/sync queue) büyük mühendislik maliyeti getirir. | MVP'de PWA shell + form taslağı koruma + başarısız yüklemede tekrar deneme yeterlidir. |
| **Çoklu Dil (İngilizce/Almanca vb.)** | İlk hedef pazar Türkiye'deki profesyonel detailing stüdyolarıdır. | Metinler derli toplu tutulur; ileride `i18n` eklenmesine engel yapı kurulmaz. |

---

## 3. Faz 1 Tıklanabilir Demo vs. Gerçek MVP Sınırı

Proje disiplini gereği Faz 1 (Tıklanabilir Demo) ile Faz 2–5 (Gerçek MVP) arasındaki sınır nettir:

| Özellik | Faz 1 (Tıklanabilir Demo) | Faz 2–5 (Gerçek MVP) |
|---|---|---|
| **Veri Kaynağı** | Frontend içi gerçekçi Türkçe mock veri + `localStorage` kalıcılığı | Supabase PostgreSQL + gerçek multi-tenant RLS |
| **Kimlik Doğrulama** | Demo rol değiştirici (Owner / Manager / Technician / Receptionist simülasyonu) | Gerçek Supabase Auth + JWT + sunucu rol kontrolü |
| **Fotoğraf Yükleme** | Tarayıcı kamerası / dosya seçici ile canlı önizleme, hasar işaretleme ve bellek içi simülasyon | İstemci WebP/EXIF temizleme + Supabase Storage özel bucket + imzalı URL |
| **Peron Çakışması** | Frontend üzerinde takvim çakışma kontrolü simülasyonu | PostgreSQL `btree_gist` exclusion constraint + Frontend uyarısı |
| **Takip & Garanti Linki** | Demo içinde çalışan `/t/demo-...` ve `/w/demo-...` sayfaları | Kriptografik token, SHA-256 hash, Edge Function/RPC, rate-limit, `noindex` |
| **Amaç** | Akışları, mobil ergonomiyi ve satış değerini gerçek telefon ekranında 0 TL maliyetle doğrulamak | Pilot işletmelerde gerçek müşteri ve araç verisiyle canlı operasyon |

---

## 4. Sektör Genişleyebilirliği (Uzun Vadeli Ürün Stratejisi)

Mimari, ilk gün **Oto Detailing** için optimize edilirken temel çekirdek varlıklar soyutlanmıştır:
- `work_orders` (İş emri)
- `resources` / `resource_bookings` (Peron, oda, tezgah veya cihaz)
- `inspections` / `inspection_items` (Kabul incelemesi ve fotoğraf işaretleme)
- `warranties` / `reminder_tasks` (Garanti/bakım takibi)

Bu sayede ileride aynı çekirdek üzerine şu dikeyler küçük özelleştirmelerle eklenebilir:
- Otomobil servis ve kaporta/boya atölyeleri
- Motosiklet & yat/tekne bakım ve koruma stüdyoları
- Cam filmi, araç kaplama (folyo/wrap) ve ses yalıtım merkezleri
- Saat, lüks çanta veya elektronik cihaz yüksek değerli bakım/onarım atölyeleri
