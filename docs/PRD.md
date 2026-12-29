# Ürün Gereksinim Dokümanı (PRD)
## Profesyonel Oto Detailing Operasyon ve Müşteri Deneyimi Platformu

**Doküman Durumu:** Taslak v1.0 (FAZ 0)  
**Tarih:** 29 Aralık 2026  
**Hedef Dil:** Arayüz ve Dokümantasyon: Türkçe | Kod ve Veritabanı: İngilizce  
**Çalışma Adı (Geçici):** DetailFlow Studio *(Ticari marka adı FAZ 1 sonrası kesinleştirilebilir)*

---

## 1. Yönetici Özeti ve Ürün Vizyonu

Bu ürün; profesyonel oto detailing stüdyoları, PPF (boya koruma filmi) uygulama merkezleri, seramik kaplama stüdyoları, boya düzeltme (polisaj) atölyeleri ve üst segment araç bakım merkezleri için tasarlanmış **B2B SaaS operasyon ve müşteri deneyimi platformudur**.

> **Temel Konumlandırma:**  
> "Profesyonel detailing stüdyoları için araç kabulünden teslimata kadar bütün süreci dijitalleştiren, müşteriye şeffaflık sağlayan ve tekrar gelir oluşturan operasyon platformu."

### Bu Ürün NE DEĞİLDİR?
- Bir oto yıkama pazaryeri veya fiyat karşılaştırma sitesi **değildir**.
- Şehirdeki işletmeleri listeleyip müşteriye "en ucuz yıkamacı" bulan bir tüketici uygulaması **değildir**.
- Sadece saat seçilen basit bir randevu takvimi **değildir**.
- Karmaşık, muhasebe ağırlıklı, masaüstü zorunluluğu olan klasik bir ERP yazılımı **değildir**.

---

## 2. Pazar Problemi ve Temel Satış Değerleri

Profesyonel detailing stüdyolarında tek bir işlem (PPF, seramik, boya düzeltme) **15.000 TL ile 150.000 TL+** arasında değişen yüksek değerli işlemlerdir ve araçlar stüdyoda 1 ila 5 gün kalabilir. İşletmelerin günlük hayatta yaşadığı ve para ödemeye hazır olduğu 6 somut problem şunlardır:

| # | İşletmenin Gerçek Problemi | Platformun Çözümü | Ticari Satış Değeri |
|---|---|---|---|
| 1 | **Hasar Anlaşmazlıkları:** Müşteri teslimatta "bu çizik/göçük daha önce yoktu" diyerek tartışma ve tazminat riski çıkarır. | 2 dakikada zaman damgalı fotoğraflı araç kabulü + hasar işaretleme + müşterinin kendi ekranından dijital onayı. | İşletmeyi tek bir haksız hasar iddiasından korumak, yıllarca yazılım aboneliğini öder. |
| 2 | **Telefon / WhatsApp Trafiği:** Araç 3 gün stüdyoda kalırken müşteri sürekli "aracım ne durumda, fotoğraf atar mısın?" diye arar. | Uygulama indirmeden açılan, müşteriye özel canlı araç takip bağlantısı (`/t/token`). | Usta ve yöneticinin günde 1–2 saatini kurtarır, kurumsal güven yaratır. |
| 3 | **Atölye Operasyon Karmaşası:** Hangi araç hangi aşamada, hangi peron kaç gün dolu, kim neye bakıyor kağıt/WhatsApp gruplarında kaybolur. | Mobil-öncelikli Günlük İş Tahtası + çakışma korumalı çok günlük Peron Takvimi. | Peron kapasitesini verimli kullanır, teslim gecikmelerini önler. |
| 4 | **Hizmet Kalitesinin Görünmezliği:** Yapılan 50.000 TL'lik işlem sonunda müşteriye sadece anahtar teslim edilir. | Dijital Teslim ve Garanti Karnesi (öncesi/sonrası, kullanılan ürün/marka, bakım önerileri, bakım takvimi). | Stüdyoyu rakiplerinden ayırır, ağızdan ağıza tavsiyeyi artırır. |
| 5 | **Tekrar Satış Kaybı:** Seramik bakım yıkaması (6 ay) veya PPF kontrolü (1 ay / 1 yıl) zamanı gelen müşteriler unutulur. | Otomatik bakım hatırlatma listeleri + tek dokunuşla kişiselleştirilmiş WhatsApp Click-to-Chat. | Mevcut müşteriden düzenli ve yüksek marjlı tekrar gelir oluşturur. |
| 6 | **Kurumsal Vitrin Eksikliği:** Instagram DM üzerinden sürekli fiyat/süre/hizmet açıklaması yapılır. | İşletmeye özel sade web vitrini (`/s/isletme-adi`) ve ön onaylı randevu talep formu. | Profesyonel marka algısı + nitelikli randevu talebi. |

---

## 3. Hedef Kullanıcı Profilleri (Personalar)

### 3.1. İşletme Sahibi (Owner)
- **Profil:** 1–5 peronlu, 2–10 personelli profesyonel detailing stüdyosu sahibi. Genellikle işin başında durur, çoğu zaman telefondan işletmeyi takip eder.
- **Hedefi:** Hasar riskini sıfırlamak, müşteri memnuniyetini ve kurumsal algıyı yükseltmek, peron doluluğunu ve tekrar satışları artırmak.
- **Hassasiyeti:** Kurulumu ve öğrenmesi karmaşık yazılımlara vakti yoktur; personelin gerçekten kullanacağı kadar basit olmalıdır.

### 3.2. Operasyon Yöneticisi (Manager)
- **Profil:** Randevuları, peron planlamasını, ustaların iş dağılımını ve müşteri iletişimini yöneten yetkili.
- **Hedefi:** Peron çakışması yaşamadan 3–5 günlük PPF/seramik işlerini planlamak, geciken işleri görmek, bakım zamanı gelen müşterilere ulaşmak.

### 3.3. Uygulama Ustası / Teknisyen (Technician)
- **Profil:** Atölyede aracı yıkayan, polisaj, seramik veya PPF uygulayan personel. **Elleri sık sık ıslak, eldivenli veya kimyasallı olabilir.**
- **Hedefi:** Araç kabul fotoğraflarını hızlıca çekmek, büyük tek bir butonla işin aşamasını ilerletmek, süreç fotoğrafı eklemek.
- **Kritik Kısıt:** Küçük formlar, karmaşık menüler, yavaş ekranlar ustanın sistemi terk etmesine neden olur.

### 3.4. Karşılama / Müşteri Temsilcisi (Receptionist)
- **Profil:** Müşteriyi karşılayan, araç kabulünü başlatan, randevu taleplerini onaylayan ve teslimat/hatırlatma iletişimini yürüten personel.
- **Hedefi:** Plakadan hızlıca müşteri/araç bulmak, 2 dakikada kabul raporu hazırlayıp müşteriye WhatsApp üzerinden onay ve takip bağlantısı göndermek.

### 3.5. Araç Sahibi / Son Müşteri (Guest Customer)
- **Profil:** Değerli aracını (BMW, Mercedes, Porsche, Tesla, yeni SUV vb.) koruma veya yenileme için emanet eden müşteri.
- **Kritik Kısıt:** **Uygulama indirmek ve üyelik/şifre oluşturmak istemez.** WhatsApp'tan gelen bağlantıya tıklayıp 3 saniyede aracının durumunu, fotoğraflarını veya dijital karnesini mobil tarayıcıda görmek ister.

---

## 4. Kullanıcı Rolleri ve Yetki Özeti

Tüm yetkiler hem arayüzde (UX) hem veritabanı RLS politikalarında ve sunucu fonksiyonlarında (güvenlik) zorunlu tutulur:

| Yetki Alanı | Owner | Manager | Technician | Receptionist | Müşteri (Token) |
|---|---|---|---|---|---|
| İşletme profili, logo, marka renkleri, çalışma saatleri | Tam | Okuma / Kısmi Düzenleme | Okuma | Okuma | Vitrin özeti |
| Hizmet kataloğu ve peron yönetimi | Tam | Tam | Okuma | Okuma | Vitrin özeti |
| Personel ekleme, rol değiştirme, pasife alma | Tam | Sınırlı (Tech/Rec davet) | Yok | Yok | Yok |
| Müşteri ve araç kayıtları (CRUD) | Tam | Tam | Okuma / Kabulde ekleme | Tam | Yok |
| Fotoğraflı araç kabulü ve hasar işaretleme | Tam | Tam | Tam | Tam | Kendi kabul onayı |
| İş tahtası aşama ilerletme | Tam | Tam | Atandığı/izinli işler | Sınırlı (Kabul/Teslim) | Yok |
| Peron takvimi ve peron taşıma | Tam | Tam | Okuma | Oluşturma / Düzenleme | Yok |
| Randevu taleplerini onaylama / reddetme | Tam | Tam | Yok | Tam | Talep oluşturma |
| İç personel notlarını görme / yazma | Tam | Tam | Tam | Tam | **Kesinlikle Yok** |
| Dijital garanti oluşturma ve koşul düzenleme | Tam | Oluşturma | Yok | Oluşturma | Salt okunur karne |
| Bakım hatırlatma ve WhatsApp iletişimi | Tam | Tam | Yok | Tam | Yok |
| Denetim kayıtları (Audit Logs) ve kota takibi | Tam | Okuma | Yok | Yok | Yok |

---

## 5. Çekirdek Ürün Modülleri ve Fonksiyonel Gereksinimler

### Modül A: İşletme Yönetimi ve Vitrin Ayarları
- **FR-A1:** İşletme adı, URL kısa adı (`slug`), logo, telefon, WhatsApp numarası, adres, çalışma saatleri, sosyal medya bağlantıları ve marka vurgu rengi yönetilebilmelidir.
- **FR-A2:** Hizmet kataloğu (ad, açıklama, tahmini süre saat/gün, başlangıç veya sabit fiyat, vitrinde gösterim durumu, varsayılan garanti/bakım aralığı) tanımlanabilmelidir.
- **FR-A3:** Peronlar (ör. "PPF Odası 1", "Seramik Kabini", "Polisaj Peronu 2") eklenip sıralanabilmeli ve pasife alınabilmelidir.
- **FR-A4:** Personel listesi ve rol atamaları yönetilebilmelidir.
- **FR-A5:** İleride birden fazla şube açılabilmesi için her işletme varsayılan en az 1 şube (`locations`) kaydıyla çalışmalıdır.

### Modül B: Müşteri ve Araç Yönetimi
- **FR-B1:** Plaka üzerinden anlık arama (boşluk, tire, küçük/büyük harf ve Türkçe karakter farklarını tolere eden normalizasyon, ör. `34 abc 123` → `34ABC123`).
- **FR-B2:** Müşteri bilgileri (ad soyad, telefon, isteğe bağlı e-posta, iç notlar) ile araç bilgileri (plaka, marka, model, yıl, renk, şasi/VIN isteğe bağlı) ayrı tablolarda saklanmalıdır.
- **FR-B3:** Bir müşterinin birden fazla aracı olabilmeli; bir araç satılıp el değiştirdiğinde geçmiş işlemler korunarak yeni müşteriyle ilişkilendirilebilmelidir (`vehicle_ownerships` tarihçesi).
- **FR-B4:** Araç kartında geçmiş tüm iş emirleri, kabul raporları, fotoğraflar ve garantiler kronolojik listelenmelidir.

### Modül C: Fotoğraflı Araç Kabulü (Amiral Gemisi Özellik)
- **FR-C1:** Kabul akışı mobil telefonda **en fazla 2 dakikada** tamamlanacak şekilde adım adım (wizard) ve minimum zorunlu alanla tasarlanmalıdır.
- **FR-C2:** Doğrudan telefon kamerası erişimi (`getUserMedia` + güvenilir fallback olarak `<input type="file" accept="image/*" capture="environment">`) desteklenmelidir.
- **FR-C3:** Önerilen standart fotoğraf açıları (Ön, Arka, Sağ Yan, Sol Yan, İç Mekan, Kilometre Göstergesi, Mevcut Hasar Detayları) hızlı rehber olarak sunulmalı, zorunlu asgari set işletme tarafından belirlenebilmelidir.
- **FR-C4:** Fotoğraf üzerinde dokunarak hasar noktası işaretleme (çizik, göçük, taş izi, boya kusuru, kırık/çatlak) ve kısa açıklama ekleme bulunmalıdır.
- **FR-C5:** Kanıt fotoğrafları sunucu zaman damgalı olmalı, sonradan sessizce üzerine yazılmamalı; orijinal kanıt kaydı ile WebP önizleme kopyası ayrılmalı ve müşteriye açık görsellerde EXIF konum/cihaz verisi temizlenmelidir.
- **FR-C6:** Müşteri onayı yalnızca personelin işaretlediği bir kutu olmamalıdır. Müşteriye özel güvenli onay bağlantısı gönderilmeli; müşteri kendi cihazından (veya atölyede teslimat sırasında müşteri onay modunda) **1) Hasar tespit raporunu, 2) Hizmet kapsamını, 3) KVKK aydınlatma metnini** ayrı ayrı onaylamalıdır. Onay zamanı, metin sürümü ve teknik kanıtlar kayıt altına alınmalıdır.

### Modül D: Günlük İş Tahtası (Ana Ekran)
- **FR-D1:** İşletme panelinin açılış ekranı Günlük İş Tahtası olmalıdır.
- **FR-D2:** Temel iş akışı aşamaları:
  1. `intake` — Yeni Kabul
  2. `inspection` — İnceleme
  3. `awaiting_approval` — Müşteri Onayı Bekliyor
  4. `queued` — İşleme Alınacak
  5. `in_progress` — İşlem Devam Ediyor
  6. `quality_check` — Kalite Kontrol
  7. `ready_for_delivery` — Teslime Hazır
  8. `delivered` — Teslim Edildi *(ek olarak `cancelled` iptal durumu)*
- **FR-D3:** Mobil görünümde aşama bazlı hızlı filtre sekmeleri ve her kartta **büyük tek dokunuşlu "Sonraki Aşamaya Geç"** butonu bulunmalıdır.
- **FR-D4:** Her aşama geçişi `work_order_events` tablosuna önceki aşama, yeni aşama, işlemi yapan personel ve UTC zaman damgasıyla değiştirilemez olarak yazılmalıdır.

### Modül E: İş Emri ve Peron Takvimi
- **FR-E1:** Müşteriden gelen randevu talebi (`appointments`) ile kesinleşmiş atölye işlemi (`work_orders`) kesin olarak ayrı kavramlardır.
- **FR-E2:** Onaylanan randevu belirli bir perona ve zaman aralığına (`resource_bookings`) bağlanır; araç işletmeye geldiğinde tek dokunuşla gerçek iş emrine dönüştürülür.
- **FR-E3:** Çok günlük PPF ve seramik işleri dahil olmak üzere aynı peronda zaman çakışması **veritabanı seviyesinde (PostgreSQL GiST exclusion constraint)** engellenir.
- **FR-E4:** Takvimde Günlük, Haftalık ve Aylık görünüm bulunmalı; yönetici/karşılama personeli iş emrini farklı bir perona veya tarihe taşıyabilmelidir.
- **FR-E5:** Tüm zaman damgaları veritabanında `UTC` saklanır, arayüzde `Europe/Istanbul` saat diliminde gösterilir.

### Modül F: Online İşletme Vitrini ve Randevu Talebi
- **FR-F1:** Her işletmenin paylaşılabilir adresi: `/s/:organizationSlug`.
- **FR-F2:** Logo, tanıtım metni, hizmet listesi (açıklama, yaklaşık süre, isteğe bağlı fiyat aralığı), görsel portföy, çalışma saatleri, konum/iletişim bilgileri ve Randevu Talep Formu yer alır.
- **FR-F3:** Müşteri uygulama indirmeden ve üye olmadan tarih/saat tercihi, hizmet seçimi, araç bilgisi ve iletişim bilgileriyle talep bırakır.
- **FR-F4:** Talep, işletme panelinde "Bekleyen Talepler" listesine düşer; işletme onaylayıp peron atamadıkça kesin rezervasyon sayılmaz.

### Modül G: Canlı Araç Takip Sistemi
- **FR-G1:** Her iş emri için kriptografik olarak güvenli, tahmin edilemez takip bağlantısı (`/t/:token`) üretilir.
- **FR-G2:** Takip ekranında yalnızca müşteriye açık veriler görünür: işletme logosu/adı, aracın maskelenmiş veya güvenli tanıtımı (marka/model ve opsiyonel plaka görünürlük kuralı), aşama ilerleme çubuğu, tahmini teslim zamanı, yalnızca "müşteriye açık" işaretlenmiş süreç fotoğrafları, özet işlem geçmişi ve işletme iletişim/WhatsApp butonu.
- **FR-G3:** İç notlar, maliyetler, personel iç yorumları ve diğer müşterilerin hiçbir bilgisi bu ekrana kesinlikle sızmaz.
- **FR-G4:** Araç teslim edildiğinde canlı takip bağlantısı otomatik veya manuel olarak kapatılabilir / sınırlanabilir; dijital garanti karnesi ayrı erişim token'ı ve politikasıyla çalışır.

### Modül H: Dijital Teslim ve Garanti Karnesi
- **FR-H1:** İş tamamlandığında müşteriye özel ayrı erişimli dijital teslim ve garanti karnesi (`/w/:token`) oluşturulur.
- **FR-H2:** Araç bilgileri, yapılan işlemler, uygulama tarihi, kullanılan ürün/marka/seri bilgisi, garanti başlangıç/bitiş tarihleri, işletmenin düzenlenebilir garanti koşulları, öncesi/sonrası fotoğrafları, bakım önerileri, bir sonraki bakım tarihi ve işletme iletişimi gösterilir.
- **FR-H3:** Üretici garantisi bilgisi ile işletmenin kendi hizmet/uygulama koşulları görsel ve metinsel olarak net biçimde ayrılır; dijital karne hukuken resmi üretici garanti belgesi yerine geçmediğine dair açık bilgilendirme notu içerir.
- **FR-H4:** Yazdırılabilir / PDF olarak kaydedilebilir temiz çıktı görünümü (`@media print`) desteklenir.

### Modül I: Bakım Hatırlatma ve WhatsApp Click-to-Chat
- **FR-I1:** İş tamamlandığında hizmetin tanımlı periyoduna göre (ör. 1 ay PPF kontrolü, 6 ay seramik bakım yıkaması) otomatik hatırlatma görevi (`reminder_tasks`) oluşturulur.
- **FR-I2:** Günlük hatırlatma panelinde 4 ayrı sekme/liste bulunur:
  1. Bugün iletişime geçilecekler
  2. Bakım zamanı yaklaşanlar (önümüzdeki 14 gün)
  3. Bakımı gecikenler
  4. Yarın randevusu olanlar
- **FR-I3:** İlk sürümde ücretli WhatsApp Cloud API yoktur; `https://wa.me/90...` üzerinden müşteriye ve araca özel hazırlanmış Türkçe mesaj şablonu açılır.
- **FR-I4:** Mesaj durumu dürüstçe takip edilir: `pending` (Bekliyor) → `draft_opened` (WhatsApp Açıldı) → `sent_confirmed` (Gönderildi Onaylandı) / `snoozed` (Ertelendi) / `completed` (Randevuya Dönüştü).

---

## 6. Fonksiyonel Olmayan Gereksinimler (NFR)

- **Mobil Öncelik:** Tüm ekranlar öncelikle `360px` telefon genişliğine göre tasarlanır; dokunma alanları en az `48x48px` olur.
- **Performans:** Müşteri takip sayfası mobil 4G bağlantıda `< 2.5 sn` içinde açılmalıdır. Fotoğraflar istemci tarafında WebP formatına optimize edilir.
- **Güvenilirlik ve Bağlantı Dayanıklılığı:** Zayıf atölye Wi-Fi'sinde fotoğraf yükleme ilerleme çubuğu ve başarısız yüklemede tek dokunuşla güvenli tekrar deneme bulunur. Form taslakları bağlantı koptuğunda sessizce kaybolmaz.
- **Güvenlik:** Çoklu işletme izolasyonu PostgreSQL RLS ile zorunlu kılınır. Tüm anonim müşteri token'ları SHA-256 hash olarak saklanır, süre sınırlıdır ve iptal edilebilir.
- **Erişilebilirlik ve Dil:** İlk sürümde %100 doğal, sektöre uygun Türkçe arayüz.

---

## 7. Başarı Metrikleri (Pilot İşletme KPI'ları)

1. **Kabul Hızı:** Bir aracın fotoğraflı kabulünün ortalama `<= 120 saniye` içinde tamamlanması.
2. **Müşteri Onay Oranı:** Oluşturulan kabul raporlarının `>= %80`'inin müşteri tarafından dijital onaylanması.
3. **Takip Bağlantısı Etkileşimi:** Paylaşılan canlı takip bağlantılarının müşterilerce açılma oranının `>= %75` olması.
4. **Sıfır Peron Çakışması:** Veritabanı seviyesinde çakışma hatası engelleme oranı `%100`.
5. **Pilot Kullanım Sürekliliği:** Pilot işletmelerin haftada en az 5 gün iş tahtasını aktif kullanması.

---

## 8. Faz 0 Analizinde Tespit Edilen Eksiklikler ve İyileştirme Önerileri

Ürün vizyonu çok güçlü ve net. Ticari satış başarısını ve hukuki/teknik sağlamlığı artırmak için aşağıdaki 7 iyileştirme FAZ 0 tasarımına dahil edilmiştir:

1. **Atölyede Yüz Yüze Müşteri Onayı Akışı:** Araç sahibi aracı bırakırken zaten ustanın yanındadır. WhatsApp'tan link atıp beklemek her zaman hızlı olmayabilir. Öneri: Hem **WhatsApp ile uzaktan onay bağlantısı** hem de **QR Kod / "Müşteriye Uzat" kilitli onay ekranı** (işletme paneline geri dönmek için PIN/oturum korumalı) desteklenmelidir.
2. **Kilometre ve Değerli Eşya / Yakıt Seviyesi Beyanı:** Detailing kabulünde hasar kadar "araçta kişisel eşya bırakılmadı / yakıt seviyesi / teslim kilometre" kaydı da anlaşmazlıkları önler. Kabul formuna opsiyonel ama tek dokunuşluk **Yakıt Seviyesi** ve **Araç İçi Eşya Notu** eklenmesi önerilir.
3. **Fotoğraf Görünürlük Kontrolü (İç Kanıt vs Müşteri Vitrini):** Her kabul veya süreç fotoğrafı müşteriye gösterilmek istenmeyebilir (ör. sökülmüş trim parçası müşteriyi tedirgin edebilir). Her fotoğrafta `visibility` (`internal_only` | `customer_tracking` | `warranty_before_after`) bayrağı olmalıdır.
4. **Müşteri Takip Sayfasında Plaka Gizliliği:** Link yanlışlıkla üçüncü bir kişiye iletilirse tam plaka + araç fotoğrafı mahremiyet riski doğurabilir. İşletme ayarlarında takip sayfasında plakanın maskelenmesi (ör. `34 *** 123` veya yalnızca `BMW 320i • Siyah`) seçeneği sunulmalıdır.
5. **Araç El Değiştirmesi (İkinci El Satış) Senaryosu:** Üst segment araçlar 1–2 yılda el değiştirebilir. Aynı plaka yeni bir müşteriyle geldiğinde eski müşterinin kişisel bilgileri (telefon/notlar) yeni sahibe görünmemeli, ancak işletme aracın önceki PPF/seramik geçmişini görebilmelidir. Bu nedenle `vehicle_ownerships` ilişki tablosu tasarlanmıştır.
6. **KVKK Aydınlatma ve Hukuki Sorumluluk Sınırı:** İşletme, KVKK kapsamında **Veri Sorumlusu**, SaaS platformu ise **Veri İşleyen** konumundadır. Sistemin işletmelere varsayılan şablon sunması ama son hukuki metnin sorumluluğunun işletmede olduğunu açıkça belirtmesi gerekir.
7. **Depolama Maliyeti Koruması:** Fotoğraf ağırlıklı bir SaaS'ta Supabase'in 1 GB ücretsiz depolaması 1–2 yoğun işletmeyle 1–2 ayda dolabilir. Hem ilk günden istemci tarafı WebP optimizasyonu hem de `MediaStorageProvider` soyutlamasıyla **Cloudflare R2 (10 GB ücretsiz, 0 TL trafik ücreti)** geçişine hazır mimari kritik bir ticari avantaj sağlar.
