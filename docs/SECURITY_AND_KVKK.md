# Güvenlik Mimarisi ve KVKK Uyum Yaklaşımı

**Doküman Durumu:** Taslak v1.0 (FAZ 0)  
**Tarih:** 29 Aralık 2026  
**Kapsam:** Çoklu İşletme (Multi-Tenant) İzolasyonu, RLS, Rol Yetkilendirme, Anonim Bağlantı Güvenliği, Medya Kanıt Bütünlüğü ve KVKK.

---

## 1. Güvenlik Prensipleri (Sıfır Güven / Savunma Derinliği)

1. **İstemciye Asla Güvenme:** Frontend'den gelen `organization_id`, rol veya kullanıcı bilgisi yetki kararı için asla tek başına kabul edilmez. Kimlik yalnızca Supabase Auth tarafından imzalanmış JWT (`auth.uid()`) üzerinden okunur.
2. **Varsayılan Kapalı (Default Deny):** Tüm PostgreSQL tablolarında `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` ve `FORCE ROW LEVEL SECURITY;` zorunludur. Politika tanımlanmamış hiçbir tablo okunamaz veya yazılamaz.
3. **Sıfır Anonim Tablo Erişimi:** `anon` veritabanı rolüne `customers`, `vehicles`, `work_orders`, `media_assets`, `warranties` tablolarında **hiçbir `SELECT/INSERT/UPDATE/DELETE` izni verilmez**. Tüm üyeliksiz müşteri sayfaları (`/s`, `/a`, `/t`, `/w`) kontrollü Edge Functions veya daraltılmış sunucu fonksiyonları üzerinden yalnızca izin verilen alanları alır.
4. **Gizli Anahtar Hijyeni:** `SUPABASE_SERVICE_ROLE_KEY` yalnızca sunucu tarafı Edge Functions ortam değişkenlerinde yaşar; frontend koduna, `.env.example` içine veya Git geçmişine asla girmez.

---

## 2. Çoklu İşletme (Multi-Tenant) RLS Tasarımı

### 2.1. Çekirdek SQL Yardımcı Fonksiyonları
RLS politikalarının sade, hızlı ve tutarlı olması için `auth` / `public` içinde güvenli yardımcı fonksiyonlar tanımlanır:

```sql
-- Kullanıcının aktif üyesi olduğu işletmelerin ID'lerini döndürür
CREATE OR REPLACE FUNCTION public.get_user_organization_ids()
RETURNS SETOF UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT organization_id
  FROM organization_memberships
  WHERE user_id = auth.uid()
    AND is_active = true;
$$;

-- Kullanıcının ilgili işletmede izin verilen rollerden birine sahip olup olmadığını kontrol eder
CREATE OR REPLACE FUNCTION public.has_org_role(target_org_id UUID, allowed_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM organization_memberships
    WHERE organization_id = target_org_id
      AND user_id = auth.uid()
      AND is_active = true
      AND role = ANY(allowed_roles)
  );
$$;
```

### 2.2. Veritabanı Seviyesinde Rol Politikaları (Özet)
- **`organizations`:** Üyeler kendi işletmesini okur; yalnızca `owner` günceller.
- **`organization_memberships`:** Üyeler kendi işletme ekibini okur; `owner` tüm rolleri yönetir, `manager` yalnızca `technician`/`receptionist` ekleyebilir (`owner` rolü atayamaz veya `owner` silemez).
- **`customers` & `vehicles`:** İşletmenin tüm aktif personeli okur; `owner`, `manager`, `receptionist` tam düzenler; `technician` kabul sırasında ekleyebilir ama müşteri silemez.
- **`work_orders`:** İşletme personeli okur; aşama güncellemesi `owner`, `manager`, `receptionist` (kabul/teslim) ve atanan/yetkili `technician` tarafından yapılır. `DELETE` kapatılır (iptal `status = 'cancelled'` ile yapılır).
- **`work_order_events`, `consent_records`, `audit_logs`:** Yalnızca `INSERT` ve `SELECT` (eklenebilir, sonradan `UPDATE` ve `DELETE` tamamen kapalı — değiştirilemez tarihçe).
- **`media_assets`:** `is_evidence_locked = true` olan kayıtlarda `original_path`, `checksum_sha256` ve `captured_at_server` alanlarının güncellenmesi veritabanı trigger'ı ile engellenir.

---

## 3. Anonim Müşteri Bağlantıları Güvenliği (`/a`, `/t`, `/w` ve `/s`)

Müşterilerin uygulama indirmeden eriştiği 4 herkese açık uç nokta sıkı kurallarla korunur:

| Bağlantı | Amaç | Token Politikası | Varsayılan Süre |
|---|---|---|---|
| `/s/:slug` | Online İşletme Vitrini & Randevu Talebi | Token gerekmez; yalnızca `show_on_storefront = true` olan kamu verileri döner. | Süresiz |
| `/a/:token` | Kabul Hasar Raporu & Müşteri Dijital Onayı | 256-bit (32 byte) kriptografik rastgele token (`crypto.getRandomValues`), DB'de yalnızca **SHA-256 hash**. | 48 saat (onaylanınca tek seferlik kilitlenir) |
| `/t/:token` | Canlı Araç Takip Ekranı | 256-bit rastgele token, DB'de yalnızca **SHA-256 hash**. | İş teslim edildikten +3 gün sonra otomatik kapanır (veya anında iptal) |
| `/w/:token` | Dijital Teslim ve Garanti Karnesi | Canlı takipten **tamamen ayrı** 256-bit token + SHA-256 hash. | Garanti bitiş tarihine kadar (işletme iptal/yenileme yapabilir) |

### Zorunlu Koruma Önlemleri
1. **Hash Saklama:** Veritabanı sızıntısı olsa bile ham takip/garanti bağlantıları ele geçirilemez.
2. **İptal Edilebilirlik:** İşletme yöneticisi tek dokunuşla bir bağlantıyı iptal edip (`revoked_at = now()`) yeni bağlantı üretebilir.
3. **Rate Limiting (Hız Sınırlama):** Edge Function seviyesinde IP başına istek sınırı uygulanır (ör. token doğrulamada dakikada max 30 istek; randevu talebi göndermede IP başına saatte max 5 talep + görünmez honeypot alanıyla basit bot koruması).
4. **Arama Motoru Koruması:** `/a/*`, `/t/*`, `/w/*` sayfaları hem HTML `<meta name="robots" content="noindex, nofollow, noarchive">` hem HTTP `X-Robots-Tag: noindex, nofollow` hem de `Referrer-Policy: no-referrer` başlığıyla sunulur (token başka sitelere `Referer` başlığında sızmaz).
5. **Log Maskeleme:** Token değerleri, müşteri telefonları ve kişisel notlar sunucu loglarına, hata izleme araçlarına veya tarayıcı konsoluna **yazılmaz**.
6. **Minimum Veri İlkesi (DTO Filtreleme):** Edge Function yanıtında yalnızca beyaz listedeki alanlar döndürülür. `internal_notes`, `agreed_price`, `customers.phone`, personel notları ve `visibility = 'internal_only'` fotoğraflar yanıt nesnesine hiç alınmaz.

---

## 4. Storage ve Fotoğraf Güvenliği

- **Özel (Private) Bucket:** `vehicle-media` bucket'ı tamamen özeldir. Doğrudan public URL ile kimse fotoğrafa erişemez. *(Yalnızca işletme logosu ve vitrin portföy görselleri için ayrı `storefront-public` bucket'ı veya kontrollü imzalı yol kullanılır.)*
- **Yükleme Politikası:** Yalnızca ilgili işletmenin aktif personeli, yalnızca kendi `org/{organization_id}/...` klasörüne, izin verilen MIME türlerinde ve max `5 MB` boyutunda dosya yükleyebilir.
- **Okuma Politikası:** Personel kendi işletmesinin dosyaları için kısa ömürlü (15–30 dk) imzalı URL alır. Anonim müşteri ise yalnızca Edge Function token doğruladıktan sonra, yalnızca izin verilen (`visibility`) görsellerin `preview_path` (EXIF temizlenmiş WebP) kopyaları için kısa ömürlü imzalı URL alır.
- **Kanıt Üzerine Yazma Yasağı:** Storage `upsert: false` zorunludur. Mevcut bir kanıt dosyasının üzerine aynı yolla yeni dosya yazılamaz.

---

## 5. KVKK (6698 Sayılı Kanun) Uyum Yaklaşımı

> **Önemli Hukuki Not:** Bu platform bir hukuk bürosu değildir; teknik altyapıyı KVKK prensiplerine uygun ("Privacy by Design") kurar. İşletmelerin kendi hukuk danışmanlarıyla metinlerini gözden geçirmesi gerekir.

### 5.1. Rollerin Ayrımı
- **Veri Sorumlusu:** Platformu kullanan her oto detailing işletmesi (müşteri telefonunu, plakasını, araç fotoğraflarını toplayan taraf).
- **Veri İşleyen:** SaaS platformu sağlayıcısı (veriyi işletme adına güvenle saklayan ve işleyen taraf).

### 5.2. Üç Ayrı Onay ve Beyanın Ayrılması (Kritik Kural)
KVKK ve Tüketici Hukuku açısından aşağıdaki üç kavram tek bir onay kutusunda birleştirilmez:
1. **Hasar Tespit Raporu Onayı (`damage_report`):** Aracın teslim anındaki fiziksel durumunun ve fotoğraflarının kabulü.
2. **Hizmet Kapsamı Onayı (`service_scope`):** Uygulanacak işlemler ve tahmini teslim süresinin kabulü.
3. **KVKK Aydınlatma Metni Okundu Bilgilendirmesi (`kvkk_notice`):** Kişisel verilerin (ad, telefon, plaka, araç fotoğrafları) hangi amaçla işlendiğinin bildirimi. *(Sözleşmenin ifası için gerekli veriler açık rızaya bağlanmaz; pazarlama/hatırlatma amaçlı ticari elektronik ileti izni gerekiyorsa ayrı isteğe bağlı kutu olarak ele alınır.)*

### 5.3. Veri Minimizasyonu ve Saklama
- Müşteri takip ekranında gereksiz kişisel veri gösterilmez (plaka maskeleme opsiyonu).
- Orijinal fotoğraflardaki EXIF GPS konum bilgisi müşteriye açık önizlemelerden tamamen temizlenir.
- İşletme bir müşterinin verilerini dışa aktarma veya silme/anonimleştirme talebi aldığında yönetici düzeyinde işlem yapılabilmesi için veri modeli hazır tasarlanır (ancak hukuki saklama süresi içindeki kanıt kayıtları işletme sorumluluğunda yönetilir).
- **Yurt Dışı Veri Aktarımı Uyarısı:** Supabase ve Cloudflare küresel bulut altyapıları (AB/ABD bölgeleri) kullanır. Pilot öncesinde Supabase proje bölgesi olarak mümkün olan en yakın **AB (Frankfurt `eu-central-1`)** seçilmeli ve KVKK yurt dışı aktarım aydınlatması/standart sözleşme gereksinimleri işletmelere açıkça bildirilmelidir.

---

## 6. Tehdit Modeli ve Zorunlu Güvenlik Testleri

| Tehdit | Saldırı Senaryosu | Önlem | Doğrulama Testi |
|---|---|---|---|
| **Tenant Sızıntısı (IDOR)** | İşletme A personeli, İşletme B'nin `work_order_id` veya `customer_id`'sini sorgular. | PostgreSQL RLS + `organization_id` kontrolü | Faz 2 otomatik 2-tenant RLS test paketi |
| **Yetki Yükseltme** | `technician` rolündeki kullanıcı API'ye istek atarak kendi rolünü `owner` yapmaya çalışır. | `organization_memberships` RLS + rol kısıtı | Otomatik rol bazlı yetki testleri |
| **Token Tahmini (Brute Force)** | Saldırgan `/t/...` veya `/w/...` adreslerini tarar. | 256-bit rastgele token + SHA-256 hash + rate limit | Geçersiz/süresi dolmuş/iptal token testleri |
| **İç Veri Sızıntısı** | Takip sayfası API cevabında `internal_notes` veya müşteri telefonu döner. | Edge Function beyaz liste DTO | API yanıt şeması güvenlik testi |
| **Storage Yetkisiz Erişim** | Başka işletmenin dosya yolu tahmin edilerek indirilir. | Özel bucket + UUID dosya adı + Storage RLS + kısa imzalı URL | Çapraz işletme Storage erişim testi |
| **Kanıt Manipülasyonu** | Araç kabul sonrası personel hasar fotoğrafını gizlice değiştirir. | `upsert: false`, `is_evidence_locked` trigger, `audit_logs` | Kanıt üzerine yazma reddi testi |
