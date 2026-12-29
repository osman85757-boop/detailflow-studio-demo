# Mimari Karar Kayıtları (ADR — Architecture Decision Records)

**Doküman Durumu:** Canlı Doküman v1.0 (FAZ 0)  
**Tarih:** 29 Aralık 2026

Proje boyunca alınan her önemli ürün, mimari ve güvenlik kararı gerekçesi, reddedilen alternatifleri ve sonuçlarıyla birlikte buraya kaydedilir.

---

## ADR-001: Önce Tıklanabilir Demo (Faz 1), Sonra Gerçek Backend (Faz 2+)
- **Durum:** Kabul Edildi
- **Bağlam:** Detailing atölyelerinin günlük iş akışında (özellikle 2 dakikalık fotoğraflı kabul ve ıslak elle iş tahtası kullanımında) en büyük risk teknik değil, **kullanılabilirlik ve ürün-pazar uyumudur**.
- **Karar:** Faz 1'de Supabase/veritabanı kurmadan, `src/data/contracts/` arayüzleri arkasına mock veri deposu (`src/data/mock/`) bağlayarak 13 ekranlı gerçekçi bir tıklanabilir demo yapılacak.
- **Alternatifler:** Doğrudan backend + frontend paralel geliştirmek (reddedildi; ekran akışı değiştiğinde migration ve RLS yeniden yazım maliyeti çok artar).
- **Sonuç:** 0 TL maliyetle gerçek telefon ekranında ürün doğrulanır; Faz 2–3'te yalnızca veri adaptörü (`src/data/supabase/`) değiştirilir.

---

## ADR-002: Mikroservis Yerine Modüler Monolit Mimarisi
- **Durum:** Kabul Edildi
- **Bağlam:** Küçük/orta ölçekli bir B2B SaaS'ta ilk sürümde dağıtık sistem (mikroservis, mesaj kuyruğu, birden fazla DB) bakım ve hata ayıklama maliyetini katlar.
- **Karar:** Tek bir Vite+React+TypeScript frontend uygulaması ve tek bir Supabase PostgreSQL + Edge Functions backend'i içinde `src/features/*` modül sınırlarıyla modüler monolit kurulacak.
- **Sonuç:** Hızlı geliştirme, tek işlemde (ACID) veritabanı tutarlılığı, düşük altyapı maliyeti.

---

## ADR-003: Çoklu İşletme İzolasyonu İçin Paylaşımlı Şema + PostgreSQL RLS
- **Durum:** Kabul Edildi
- **Bağlam:** Çoklu işletme (multi-tenant) için 3 yaklaşım vardır: işletme başı ayrı veritabanı, işletme başı ayrı PostgreSQL şeması veya ortak tablolar + `organization_id` + RLS.
- **Karar:** Ortak tablolar + zorunlu `organization_id` + `FORCE ROW LEVEL SECURITY` seçildi.
- **Gerekçe:** Supabase ücretsiz ve Pro planlarında tek veritabanı bulunur; 100+ detailing stüdyosu için tek migration ile yönetilebilir, ekonomik ve PostgreSQL RLS ile veritabanı çekirdeğinde güvenli bir modeldir.
- **Risk ve Önlem:** Bir tabloda RLS unutulması riskine karşı her migration'da RLS kontrolü ve Faz 2'de otomatik 2-tenant izolasyon testleri zorunludur.

---

## ADR-004: Peron Çakışma Korumasında PostgreSQL `btree_gist` Exclusion Constraint
- **Durum:** Kabul Edildi
- **Bağlam:** Çok günlük PPF/seramik işlerinde iki personelin aynı perona eşzamanlı kayıt açması (race condition) yalnızca frontend veya uygulama içi `SELECT` kontrolüyle engellenemez.
- **Karar:** `resource_bookings` tablosunda `tstzrange(start_at, end_at, '[)')` üretilmiş kolonu ve `EXCLUDE USING GIST (resource_id WITH =, during WITH &&) WHERE (status = 'active')` kısıtlaması kullanılacak.
- **Sonuç:** Yarış durumlarında dahi `%100` atomik çakışma koruması; `23P01` hata kodu kullanıcıya sade Türkçe mesaj olarak çevrilir.

---

## ADR-005: Anonim Müşteri Erişimlerinde Sıfır Doğrudan Tablo İzni (Edge Function / Hash Token)
- **Durum:** Kabul Edildi
- **Bağlam:** Müşteriler üyelik oluşturmadan kabul onayı (`/a`), canlı takip (`/t`) ve dijital garanti (`/w`) sayfalarına erişmelidir. `anon` rolüne RLS ile tablo açmak yanlış yapılandırmada ciddi veri sızıntısı riski taşır.
- **Karar:** `anon` rolüne çekirdek tablolarda erişim verilmeyecek. Tüm üyeliksiz erişimler `public_access_tokens` üzerinde SHA-256 hash doğrulaması yapan Edge Functions / `SECURITY DEFINER` fonksiyonlarıyla, yalnızca izin verilen alanları içeren beyaz liste DTO döndürecek.
- **Sonuç:** İç personel notları, maliyetler ve diğer müşterilerin verileri yapısal olarak dışarı sızamaz.

---

## ADR-006: Fotoğraf Depolamada Çift Kopya ve `MediaStorageProvider` Soyutlaması
- **Durum:** Kabul Edildi
- **Bağlam:** Supabase Free Tier yalnızca `1 GB` depolama ve `5 GB` standart egress sunar. Bir detailing stüdyosu araç başına 10–15 fotoğraf çektiğinde ücretsiz kota birkaç haftada dolabilir. Ayrıca hasar kanıt fotoğrafları değiştirilemez olmalı, müşteriye açık görsellerde EXIF konum verisi silinmelidir.
- **Karar:**
  1. İstemci tarafında WebP optimizasyonu + EXIF temizleme yapılacak.
  2. Kanıt orijinali (`upsert: false`, `is_evidence_locked`) ile müşteriye açık `preview_webp` ayrılacak.
  3. Depolama erişimi `MediaStorageProvider` arayüzü arkasında tutulacak; başlangıçta `SupabaseStorageAdapter`, pilot büyümesinde `CloudflareR2Adapter` (10 GB ücretsiz, 0 egress ücreti) takılabilecek.

---

## ADR-007: Müşteri Onaylarında Hasar Raporu, Hizmet Kapsamı ve KVKK'nın Ayrılması
- **Durum:** Kabul Edildi
- **Bağlam:** Hukuki ve KVKK uyumu açısından tek bir "Her şeyi kabul ediyorum" kutusu geçersizlik ve itiraz riski taşır. Personelin kendi işaretlediği onay kutusu da müşteri iradesini kanıtlamaz.
- **Karar:** Müşteriye özel `/a/:token` ekranında 3 ayrı onay kaydı (`damage_report`, `service_scope`, `kvkk_notice`) alınacak; her biri onay anındaki metin kopyası, sürüm numarası ve sunucu zaman damgasıyla `consent_records` tablosuna değiştirilemez olarak yazılacak.

---

## ADR-008: Canlı Araç Takip ve Dijital Garanti Erişimlerinin Ayrılması
- **Durum:** Kabul Edildi
- **Bağlam:** Canlı takip operasyonel bir ekrandır ve araç teslim edildikten sonra kapatılmalıdır; dijital garanti karnesi ise 1–5 yıl boyunca müşterinin tekrar açmak isteyeceği kalıcı bir vitrindir.
- **Karar:** `public_access_tokens` tablosunda `live_tracking` ve `warranty_card` ayrı `scope`, ayrı token ve ayrı geçerlilik süresine sahip olacak.

---

## ADR-009: İlk Sürümde WhatsApp Cloud API Yerine Click-to-Chat (`wa.me`)
- **Durum:** Kabul Edildi
- **Bağlam:** WhatsApp Cloud API; Meta işletme doğrulaması, şablon onayı ve konuşma başı ücret maliyeti gerektirir.
- **Karar:** MVP'de `NotificationProvider` arkasında ücretsiz `WhatsAppClickToChatAdapter` (`wa.me`) kullanılacak. Uygulama mesajı otomatik gönderdiğini **asla** iddia etmeyecek; `draft_opened` (WhatsApp açıldı) ve `sent_confirmed` (personel gönderdiğini onayladı) durumları ayrı tutulacak.

---

## ADR-010: Araç-Müşteri İlişkisinde `vehicle_ownerships` Tarihçesi
- **Durum:** Kabul Edildi
- **Bağlam:** Üst segment araçlar el değiştirdiğinde aynı plaka stüdyoya yeni bir sahip ile gelebilir.
- **Karar:** `vehicles` ile `customers` arasında `vehicle_ownerships` ilişki tablosu tutulacak. Böylece araç üzerindeki geçmiş PPF/seramik tarihçesi kaybolmazken, eski müşterinin kişisel telefon ve iç notları yeni müşteriye sızmaz.

---

## ADR-011: Zaman Dilimi Standardı (UTC Depolama, `Europe/Istanbul` Gösterim)
- **Durum:** Kabul Edildi
- **Karar:** Veritabanında tüm tarih/saatler `TIMESTAMPTZ` (UTC) saklanır; işletme `timezone` alanı (varsayılan `Europe/Istanbul`) üzerinden arayüzde dönüştürülür. Yaz/kış saati veya cihaz saati farklarından kaynaklı randevu kayması önlenir.

---

## ADR-012: Frontend Yönlendirme İçin React Router v7 ve UI İçin Tailwind CSS v4 + shadcn/ui
- **Durum:** Kabul Edildi
- **Gerekçe:** 2026 güncel kararlı sürümleriyle (`React 19`, `Vite 8`, `Tailwind v4`, `shadcn/ui v4`, `React Router v7`, `TanStack Query v5`) olgun, dokümantasyonu güçlü ve başlangıç seviyesindeki proje sahibi tarafından uzun vadede ekip bulunması en kolay yığındır.
