# Test Stratejisi ve Kabul Kriterleri

**Doküman Durumu:** Taslak v1.0 (FAZ 0)  
**Tarih:** 29 Aralık 2026

Bu projede **"kod derlendi"** ifadesi hiçbir zaman **"tamamlandı"** anlamına gelmez. Test edilmemiş hiçbir özellik tamamlanmış olarak raporlanmaz ve testleri geçmek için beklenen sonuçlar esnetilmez.

---

## 1. Test Piramidi ve Araç Seti

| Seviye | Araç | Kapsam | Ne Zaman Çalışır? |
|---|---|---|---|
| **1. Statik Analiz** | `tsc --noEmit` + ESLint | Tip güvenliği, ölü kod, güvenlik anti-desenleri | Her geliştirme adımı sonunda |
| **2. Birim Testleri** | Vitest | Plaka normalizasyonu, zaman dilimi dönüşümü, WhatsApp URL/mesaj şablonu, izin/rol yardımcıları, fiyat/tarih hesapları, token hash | Her modül değişikliğinde |
| **3. Veritabanı & RLS Güvenlik Testleri** | SQL / Vitest + Supabase Local | 2-işletme (Tenant A vs B) tam izolasyonu, 4 rol yetki sınırları, `btree_gist` peron çakışması, kanıt üzerine yazma engeli | Faz 2'den itibaren her DB/RLS değişikliğinde |
| **4. Entegrasyon & Edge Function Testleri** | Vitest + Deno Test | `/s`, `/a`, `/t`, `/w` API yanıt DTO güvenliği (iç not sızıntısı yok), süresi dolmuş/iptal tokenlar, rate limit | Faz 4–5'ten itibaren |
| **5. Uçtan Uca (E2E) & Mobil UI Testleri** | Playwright (`360x800` mobil + masaüstü) | 13 ekran akışları, form doğrulamaları, zayıf internet/yükleme hatası, konsol hatasız çalışma | Faz 1'den itibaren her önemli özellik sonrası |
| **6. Etkileşimli Tarayıcı Doğrulaması** | Antigravity Tarayıcı Aracı | Gerçek tarayıcıda görsel yerleşim, mobil ekran görüntüsü, konsol/ağ hatası incelemesi | Her faz sonunda |
| **7. Gerçek Fiziksel Cihaz Testi** | Gerçek iPhone (Safari) + Android (Chrome) | Kamera açılışı, HEIC/JPG dönüşümü, EXIF temizleme, ıslak/tek elle kullanım, PWA Ana Ekrana Ekleme | Faz 1 demo onayı & Faz 6 pilot öncesi |

> **Önemli Ayrım:** Playwright mobil emülasyonu düzen (layout) ve akış testleri için güçlüdür ancak **gerçek iOS Safari kamera izni, HEIC fotoğraf formatı ve mobil pil/bellek davranışının yerini tutmaz**. Gerçek cihaz testleri Faz 6 kontrol listesinde ayrı bir onay maddesidir.

---

## 2. Her Faz Sonu Zorunlu 7 Adımlı Kalite Kapısı

Her önemli geliştirme veya faz tamamlandığında şu 7 kontrol sırayla uygulanır ve raporlanır:
1. TypeScript kontrolü (`tsc --noEmit`) — 0 hata.
2. ESLint kontrolü — 0 hata.
3. Birim testleri — `%100` yeşil.
4. İlgili Playwright E2E testleri — `%100` yeşil.
5. Tarayıcı konsol ve ağ (network) kontrolü — yakalanmamış hata veya 500 yanıtı yok.
6. Mobil (`360px` genişlik) ekran görüntüsü incelemesi — yatay taşma (horizontal overflow) yok, butonlar erişilebilir.
7. Güvenlik kontrolü — gizli anahtar sızıntısı yok, yetkisiz erişim ve veri sızıntısı yok (Faz 2+ için RLS testleri dahil).

---

## 3. Modül Bazlı Kabul Kriterleri

### M1. Giriş, Çıkış ve Rol Yetkileri
- [ ] Geçerli kimlikle giriş yapılabilir, çıkış sonrası korumalı `/app/*` sayfalarına erişilemez.
- [ ] `technician` kullanıcısı işletme ayarlarını veya başka kullanıcıların rollerini değiştiremez (hem UI'da hem DB'de reddedilir).
- [ ] `receptionist` müşteri ve randevu yönetebilir ancak `owner` rolü atayamaz veya denetim kayıtlarını silemez.

### M2. Çoklu İşletme (Multi-Tenant) İzolasyonu *(Faz 2 Zorunlu)*
- [ ] İki ayrı işletme (İşletme A ve İşletme B) otomatik testle oluşturulur.
- [ ] İşletme A personeli; İşletme B'nin `customers`, `vehicles`, `work_orders`, `appointments`, `inspections`, `media_assets`, `warranties`, `reminder_tasks`, `audit_logs` tablolarından **0 satır** okuyabilir ve hiçbirine yazamaz/güncelleyemez.
- [ ] İşletme A personeli, İşletme B'nin Storage yolundan doğrudan dosya veya imzalı URL alamaz.

### M3. Müşteri, Araç ve Plaka Normalizasyonu
- [ ] `"34 abc 123"`, `"34-ABC-123"` ve `"34abc123"` aynı normalized plakayı (`34ABC123`) üretir ve aynı işletmede mükerrer araç oluşturmaz.
- [ ] Plaka araması 3 karakterden itibaren anlık sonuç verir.
- [ ] Bir müşteriye birden fazla araç bağlanabilir.
- [ ] Bir araç yeni müşteriye devredildiğinde geçmiş iş emirleri araç kartında korunur; eski müşterinin iç notları yeni müşteri kartına karışmaz.

### M4. Fotoğraflı Araç Kabulü ve Müşteri Dijital Onayı
- [ ] Kabul sihirbazı mobil ekranda kesintisiz ve minimum adımla tamamlanır.
- [ ] İstemci fotoğrafı WebP'ye dönüştürür; önizleme dosyasında EXIF GPS verisi bulunmaz.
- [ ] Kanıt fotoğrafı yüklendikten sonra aynı dosya yoluna üzerine yazma (`upsert`) reddedilir; DB'de `captured_at_server` sunucu tarafından atanır.
- [ ] Fotoğraf üzerine hasar pini yerleştirilip kaydedilebilir ve doğru `(pos_x, pos_y)` koordinatında geri yüklenir.
- [ ] Müşteri onay ekranı (`/a/:token`) **Hasar Raporu**, **Hizmet Kapsamı** ve **KVKK Aydınlatması** için 3 ayrı onay gerektirir; her biri `consent_records` tablosuna metin sürümü ve sunucu zamanıyla kaydedilir.

### M5. Günlük İş Tahtası ve İş Emri Geçmişi
- [ ] İşletme paneli doğrudan Günlük İş Tahtası ile açılır.
- [ ] Karttaki ana buton en az `48px` yüksekliğindedir ve tek dokunuşla bir sonraki aşamaya geçer.
- [ ] Her aşama değişikliği `work_order_events` kaydı üretir (önceki aşama, yeni aşama, personel, UTC zaman); bu kayıt sonradan silinemez/değiştirilemez.

### M6. Peron Takvimi ve Randevu / İş Emri Ayrımı
- [ ] Online vitrinden gelen randevu talebi `pending_approval` durumundadır ve peron bloğu oluşturmaz.
- [ ] Onaylanan randevu belirli bir perona atanır ve tek tıkla iş emrine dönüştürülür.
- [ ] Aynı peronda 1 dakika bile kesişen (çok günlük PPF dahil) ikinci rezervasyon PostgreSQL `23P01` hatasıyla reddedilir ve kullanıcıya anlaşılır Türkçe uyarı gösterilir.
- [ ] Bitiş saati ile sonraki başlangıç saati eşitse (`14:00` bitiş / `14:00` başlangıç) çakışma sayılmaz ve izin verilir.
- [ ] Tüm tarih/saatler `Europe/Istanbul` saat diliminde doğru görünür.

### M7. Canlı Araç Takip Bağlantısı Güvenliği (`/t/:token`)
- [ ] Üyeliksiz mobil tarayıcıda açılır; yalnızca izin verilen alanları ve `visibility = 'customer_tracking'` fotoğrafları gösterir.
- [ ] API yanıtı ve HTML çıktısı `internal_notes`, `agreed_price`, müşteri telefonu veya diğer müşterilerin verilerini **kesinlikle içermez**.
- [ ] Geçersiz, süresi dolmuş veya iptal edilmiş tokenlar güvenli hata ekranı döner (HTTP 404/410, teknik stack trace yok).
- [ ] Sayfada `noindex, nofollow` ve `no-referrer` politikası doğrulanır.

### M8. Dijital Teslim ve Garanti Karnesi (`/w/:token`)
- [ ] Canlı takip bağlantısından ayrı bir token ile çalışır; canlı takip kapatılsa bile garanti karnesi kendi erişim politikasına göre açılabilir.
- [ ] İşletmenin kendi hizmet koşulları ile üretici garanti notu ayrı başlıklar halinde ve hukuki bilgilendirme notuyla görünür.
- [ ] Öncesi/sonrası fotoğrafları, ürün/marka bilgileri, bakım önerileri ve sonraki bakım tarihi görünür; yazdırılabilir görünüm düzgün formatlanır.

### M9. Bakım Hatırlatma ve WhatsApp Click-to-Chat
- [ ] 4 liste (Bugün / Yaklaşan / Geciken / Yarın Randevusu Olanlar) tarih filtrelerine göre doğru kayıtları gösterir.
- [ ] WhatsApp butonu geçerli `https://wa.me/90...` URL'si ve URL-encoded Türkçe kişisel mesaj üretir.
- [ ] WhatsApp'ı açmak durumu yalnızca `draft_opened` yapar; personel açıkça onaylamadan `sent_confirmed` olarak işaretlenmez.

### M10. Zayıf İnternet, Başarısız Yükleme ve Mobil Ergonomi
- [ ] `360px` genişlikte tüm 13 ekranda yatay taşma (`scrollWidth <= clientWidth`) bulunmaz.
- [ ] Ağ kesildiğinde veya fotoğraf yükleme 500/timeout döndüğünde sahte başarı gösterilmez; kullanıcı hatayı görür ve yalnızca başarısız fotoğrafı tekrar deneyebilir.
