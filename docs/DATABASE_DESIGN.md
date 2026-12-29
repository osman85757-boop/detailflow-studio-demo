# Veritabanı Tasarımı (PostgreSQL / Supabase)

**Doküman Durumu:** Taslak v1.0 (FAZ 0)  
**Tarih:** 29 Aralık 2026  
**Veritabanı Motoru:** PostgreSQL (Supabase) — Tüm tablolar `public` şemasında, İngilizce `snake_case`, birincil anahtarlar `UUID` (`gen_random_uuid()`), zaman damgaları `TIMESTAMPTZ` (UTC).

---

## 1. Veri Mimarisi Temel Kuralları

1. **Çoklu İşletme (Multi-Tenant) İzolasyonu:** İşletmeye ait her tabloda zorunlu `organization_id UUID NOT NULL REFERENCES organizations(id)` bulunur.
2. **Çoklu Şube Hazırlığı:** İlk sürümde her işletme tek bir varsayılan şube (`locations`) ile açılır; `resources`, `appointments` ve `work_orders` tablolarında `location_id` yer alır. İleride şube açıldığında şema kırılmaz.
3. **Müşteri / Araç Ayrımı ve Sahip Değişimi:** Müşteriler (`customers`) ve araçlar (`vehicles`) ayrıdır. Bir müşterinin birden fazla aracı olabilir; araç el değiştirdiğinde geçmiş korunarak `vehicle_ownerships` üzerinden yeni müşteriye bağlanır.
4. **Veritabanı Seviyesinde Peron Çakışma Koruması:** `btree_gist` eklentisi ve `EXCLUDE USING GIST` kısıtlaması sayesinde iki eşzamanlı istek bile aynı peronu çakıştıramaz.
5. **Değiştirilemezlik (Immutability):** İş aşama geçmişi (`work_order_events`), müşteri onayları (`consent_records`), denetim kayıtları (`audit_logs`) ve kanıt fotoğrafı kayıtları (`media_assets` kanıt türleri) sonradan sessizce değiştirilemez veya üzerine yazılamaz.

---

## 2. Varlık-İlişki Diyagramı (ERD)

```mermaid
erDiagram
    organizations ||--o{ locations : "has"
    organizations ||--o{ organization_memberships : "has"
    profiles ||--o{ organization_memberships : "belongs_to"
    organizations ||--o{ customers : "owns"
    organizations ||--o{ vehicles : "tracks"
    customers ||--o{ vehicle_ownerships : "has"
    vehicles ||--o{ vehicle_ownerships : "owned_by"
    organizations ||--o{ service_catalog : "offers"
    locations ||--o{ resources : "contains"
    organizations ||--o{ appointments : "receives"
    appointments ||--o| work_orders : "converts_to"
    customers ||--o{ work_orders : "requests"
    vehicles ||--o{ work_orders : "undergoes"
    work_orders ||--o{ work_order_services : "includes"
    service_catalog ||--o{ work_order_services : "referenced_in"
    work_orders ||--o{ work_order_events : "logs"
    resources ||--o{ resource_bookings : "reserved_by"
    work_orders ||--o{ resource_bookings : "uses"
    appointments ||--o{ resource_bookings : "holds_when_approved"
    work_orders ||--o{ inspections : "has"
    inspections ||--o{ inspection_items : "details"
    work_orders ||--o{ media_assets : "attaches"
    work_orders ||--o| warranties : "issues"
    work_orders ||--o{ reminder_tasks : "schedules"
    work_orders ||--o{ public_access_tokens : "shares_via"
    warranties ||--o{ public_access_tokens : "shares_via"
    work_orders ||--o{ consent_records : "records"
    organizations ||--o{ audit_logs : "audits"
```

---

## 3. Tablo Kataloğu ve Görevleri

Toplam **22 çekirdek tablo** (prompttaki 20 temel yapı + `vehicle_ownerships` ve `work_order_services` normalizasyon tabloları):

### A. İşletme, Şube ve Kullanıcı Tabloları

| # | Tablo Adı | Görevi ve Önemli Kolonlar |
|---|---|---|
| 1 | `organizations` | İşletme ana kaydı. `id`, `name`, `slug` (UNIQUE, vitrin URL'i), `logo_path`, `phone`, `whatsapp_phone`, `address`, `working_hours` (JSONB), `social_links` (JSONB), `brand_color`, `timezone` (varsayılan `'Europe/Istanbul'`), `mask_plate_on_tracking` (BOOLEAN), `default_warranty_terms` (TEXT), `kvkk_notice_text` (TEXT), `kvkk_notice_version` (INT), `storage_quota_bytes` (BIGINT), `is_active`, `created_at`, `updated_at`. |
| 2 | `locations` | İşletme şubeleri (MVP'de varsayılan 1 şube otomatik oluşur). `id`, `organization_id`, `name`, `address`, `phone`, `is_default`, `is_active`, `created_at`. |
| 3 | `profiles` | `auth.users` ile 1-1 eşleşen kullanıcı profili. `id` (PK, `REFERENCES auth.users(id)`), `full_name`, `phone`, `avatar_url`, `created_at`, `updated_at`. |
| 4 | `organization_memberships` | Kullanıcının hangi işletmede hangi rolde çalıştığını belirler. `id`, `organization_id`, `user_id` (`REFERENCES profiles(id)`), `role` (`'owner' \| 'manager' \| 'technician' \| 'receptionist'`), `default_location_id`, `is_active`, `invited_by`, `created_at`. `UNIQUE(organization_id, user_id)`. |

### B. Müşteri, Araç ve Hizmet Kataloğu Tabloları

| # | Tablo Adı | Görevi ve Önemli Kolonlar |
|---|---|---|
| 5 | `customers` | İşletmeye ait müşteri kartı. `id`, `organization_id`, `full_name`, `phone`, `phone_normalized`, `email` (opsiyonel), `internal_notes` (yalnızca personel), `created_by`, `created_at`, `updated_at`. İndeks: `(organization_id, phone_normalized)`. |
| 6 | `vehicles` | Araç ana kaydı. `id`, `organization_id`, `plate_display` (ör. `34 ABC 123`), `plate_normalized` (ör. `34ABC123`), `brand`, `model`, `model_year`, `color`, `vin` (opsiyonel), `current_customer_id` (hızlı sorgu için güncel sahip), `notes`, `created_at`, `updated_at`. `UNIQUE(organization_id, plate_normalized)`. |
| 7 | `vehicle_ownerships` | Araç-müşteri sahip değişim tarihçesi. `id`, `organization_id`, `vehicle_id`, `customer_id`, `is_current` (BOOLEAN), `started_at`, `ended_at`, `notes`. Bir araç satıldığında yeni sahip eklenir, eski müşterinin özel bilgileri gizli kalırken araç işlem geçmişi korunur. |
| 8 | `service_catalog` | İşletmenin sunduğu detailing hizmetleri. `id`, `organization_id`, `name`, `description`, `category` (`ppf`, `ceramic`, `polish`, `interior`, `wash`, `other`), `estimated_duration_minutes`, `base_price` (NUMERIC, opsiyonel), `currency` (`'TRY'`), `show_price_on_storefront` (BOOLEAN), `show_on_storefront` (BOOLEAN), `default_warranty_months` (INT), `default_maintenance_interval_days` (INT), `sort_order`, `is_active`. |

### C. Randevu, İş Emri ve Peron Takvimi Tabloları

| # | Tablo Adı | Görevi ve Önemli Kolonlar |
|---|---|---|
| 9 | `resources` | Atölye peronları / uygulama odaları (ileride farklı sektörlerde cihaz/tezgah olabilir). `id`, `organization_id`, `location_id`, `name` (ör. `PPF Odası 1`), `resource_type` (`'bay'`), `color_hex`, `sort_order`, `is_active`. |
| 10 | `appointments` | Online vitrinden veya telefonla gelen randevu talepleri (**henüz iş emri değildir**). `id`, `organization_id`, `location_id`, `source` (`'storefront' \| 'phone' \| 'walk_in'`), `status` (`'pending_approval' \| 'approved' \| 'rejected' \| 'cancelled' \| 'converted_to_work_order'`), `customer_id` (opsiyonel), `vehicle_id` (opsiyonel), `guest_name`, `guest_phone`, `guest_plate_normalized`, `guest_vehicle_info`, `requested_service_ids` (UUID[]), `requested_start_at`, `approved_start_at`, `approved_end_at`, `customer_note`, `internal_note`, `reviewed_by`, `reviewed_at`, `created_at`. |
| 11 | `work_orders` | Kesinleşmiş atölye iş emri. `id`, `organization_id`, `location_id`, `work_order_number` (işletme içi okunabilir numara, ör. `WO-2026-0042`), `appointment_id` (opsiyonel), `customer_id`, `vehicle_id`, `assigned_to` (`profiles.id`), `status` (`'intake' \| 'inspection' \| 'awaiting_approval' \| 'queued' \| 'in_progress' \| 'quality_check' \| 'ready_for_delivery' \| 'delivered' \| 'cancelled'`), `odometer_km` (INT), `fuel_level` (TEXT, opsiyonel), `belongings_note` (TEXT, opsiyonel), `scheduled_start_at`, `estimated_end_at`, `actual_end_at`, `agreed_price` (NUMERIC, opsiyonel bilgi amaçlı), `internal_notes` (Müşteriye ASLA açılmaz), `created_by`, `created_at`, `updated_at`. |
| 12 | `work_order_services` | Bir iş emrinde birden fazla hizmet (ör. Boya Düzeltme + Seramik + Cam Filmi) uygulanmasını destekler. `id`, `organization_id`, `work_order_id`, `service_id` (nullable), `service_name_snapshot` (hizmet adı sonradan değişse bile eski iş emri bozulmaz), `product_brand_used` (ör. *XPEL Ultimate Plus*), `estimated_duration_minutes`, `price_snapshot`. |
| 13 | `work_order_events` | Değiştirilemez aşama geçiş ve olay tarihçesi. `id`, `organization_id`, `work_order_id`, `event_type` (`'status_changed' \| 'bay_changed' \| 'assignee_changed' \| 'approval_signed' \| 'note_added'`), `from_status`, `to_status`, `actor_user_id` (nullable; müşteri aksiyonunda null), `actor_type` (`'staff' \| 'customer' \| 'system'`), `public_summary` (müşteri takip zaman çizelgesi için güvenli özet), `metadata` (JSONB), `created_at` (sunucu `now()`). |
| 14 | `resource_bookings` | Peron rezervasyonları (hem onaylı randevular hem aktif iş emirleri peronu rezerve edebilir). `id`, `organization_id`, `location_id`, `resource_id`, `work_order_id` (nullable), `appointment_id` (nullable), `status` (`'active' \| 'released' \| 'cancelled'`), `start_at` (`TIMESTAMPTZ`), `end_at` (`TIMESTAMPTZ`), `during` (`TSTZRANGE GENERATED ALWAYS AS (tstzrange(start_at, end_at, '[)')) STORED`), `created_by`, `created_at`. |

#### Peron Çakışma Engelleme SQL Kısıtlaması (Zorunlu)
```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE resource_bookings
  ADD CONSTRAINT chk_booking_valid_range CHECK (end_at > start_at),
  ADD CONSTRAINT chk_booking_has_owner CHECK (work_order_id IS NOT NULL OR appointment_id IS NOT NULL),
  ADD CONSTRAINT no_overlapping_resource_bookings
  EXCLUDE USING GIST (
    resource_id WITH =,
    during WITH &&
  ) WHERE (status = 'active');
```
- `[)` aralığı sayesinde saat `14:00`'te biten bir işlemle `14:00`'te başlayan bir sonraki işlem çakışmaz; ancak 1 dakikalık bile kesişim PostgreSQL tarafından **`23P01`** hatasıyla atomik olarak reddedilir.

### D. Araç Kabul, Hasar İşaretleme ve Kanıt Medya Tabloları

| # | Tablo Adı | Görevi ve Önemli Kolonlar |
|---|---|---|
| 15 | `inspections` | Araç kabul veya teslim inceleme kaydı. `id`, `organization_id`, `work_order_id`, `vehicle_id`, `inspection_type` (`'intake' \| 'delivery'`), `odometer_km`, `inspector_user_id`, `summary_notes`, `locked_at` (müşteri onayladıktan sonra kilitlenir), `created_at`. |
| 16 | `inspection_items` | Fotoğraf üzerine işaretlenen hasar/kusur noktaları. `id`, `organization_id`, `inspection_id`, `media_asset_id` (hangi fotoğrafta işaretlendiği), `defect_type` (`'scratch' \| 'dent' \| 'stone_chip' \| 'paint_defect' \| 'crack' \| 'interior_wear' \| 'other'`), `severity` (`'minor' \| 'moderate' \| 'severe'`), `zone_label` (ör. `Ön Tampon Sol`), `pos_x` (NUMERIC 0–100 yüzde koordinat), `pos_y` (NUMERIC 0–100 yüzde koordinat), `note`, `created_by`, `created_at`. |
| 17 | `media_assets` | Tüm kanıt, süreç ve portföy fotoğraflarının üst verisi. `id`, `organization_id`, `work_order_id` (nullable — vitrin portföyü için), `vehicle_id` (nullable), `inspection_id` (nullable), `category` (`'intake_exterior' \| 'intake_interior' \| 'intake_odometer' \| 'intake_damage' \| 'process' \| 'before' \| 'after' \| 'portfolio'`), `visibility` (`'internal_only' \| 'customer_approval' \| 'customer_tracking' \| 'warranty_card' \| 'public_storefront'`), `storage_provider` (`'supabase' \| 'r2'`), `original_path` (değiştirilemez orijinal), `preview_path` (EXIF'siz WebP), `mime_type`, `original_size_bytes`, `preview_size_bytes`, `checksum_sha256`, `is_evidence_locked` (BOOLEAN — `true` ise güncelleme/üzerine yazma yasak), `uploaded_by`, `captured_at_server` (`DEFAULT now()`, sunucu zaman damgası), `archived_at` (soft-archive; kanıt fiziksel silinmez). |

### E. Garanti, Hatırlatma, Erişim Token, Onay ve Denetim Tabloları

| # | Tablo Adı | Görevi ve Önemli Kolonlar |
|---|---|---|
| 18 | `warranties` | Dijital teslim ve garanti karnesi. `id`, `organization_id`, `work_order_id` (UNIQUE), `vehicle_id`, `customer_id`, `certificate_code` (ör. `GRN-2026-0042`), `applied_date`, `warranty_start_date`, `warranty_end_date`, `products_used` (JSONB: marka, ürün, seri/not), `studio_warranty_terms` (TEXT — işletmenin kendi koşulları), `manufacturer_warranty_note` (TEXT — üretici garanti bilgilendirmesi, ayrı alan), `legal_disclaimer_version` (INT), `care_instructions` (TEXT), `next_maintenance_date` (DATE), `status` (`'active' \| 'expired' \| 'voided'`), `issued_by`, `created_at`. |
| 19 | `reminder_tasks` | Bakım hatırlatma ve randevu teyit görevleri. `id`, `organization_id`, `customer_id`, `vehicle_id`, `work_order_id` (nullable), `warranty_id` (nullable), `appointment_id` (nullable), `reminder_type` (`'maintenance_due' \| 'ppf_check' \| 'ceramic_maintenance' \| 'appointment_tomorrow' \| 'custom'`), `due_date` (DATE), `status` (`'pending' \| 'draft_opened' \| 'sent_confirmed' \| 'snoozed' \| 'completed' \| 'dismissed'`), `whatsapp_opened_at`, `sent_confirmed_at`, `sent_confirmed_by`, `snoozed_until`, `note`, `created_at`. |
| 20 | `public_access_tokens` | Üyeliksiz müşteri bağlantılarının güvenli yönetimi. `id`, `organization_id`, `scope` (`'intake_approval' \| 'live_tracking' \| 'warranty_card'`), `work_order_id` (nullable), `warranty_id` (nullable), `token_hash` (TEXT UNIQUE — ham token asla saklanmaz, yalnızca SHA-256 hash), `expires_at` (`TIMESTAMPTZ NOT NULL`), `revoked_at`, `revoked_by`, `last_accessed_at`, `access_count` (INT), `created_by`, `created_at`. |
| 21 | `consent_records` | Müşteri onaylarının hukuki ve teknik izi. `id`, `organization_id`, `work_order_id`, `inspection_id` (nullable), `customer_id`, `consent_type` (`'damage_report' \| 'service_scope' \| 'kvkk_notice'`), `document_version` (INT), `document_text_snapshot` (TEXT — onay anındaki tam metin kopyası), `accepted` (BOOLEAN), `accepted_by_name` (TEXT), `access_token_id` (`REFERENCES public_access_tokens(id)`), `accepted_at` (sunucu `now()`), `client_ip_hash` (SHA-256 hash'li IP), `user_agent` (TEXT). |
| 22 | `audit_logs` | Hassas işlemler için değiştirilemez denetim günlüğü. `id`, `organization_id`, `actor_user_id`, `action` (ör. `'member.role_changed'`, `'token.revoked'`, `'warranty.issued'`, `'media.archived'`, `'customer.exported'`), `entity_type`, `entity_id`, `before_data` (JSONB — hassas/token alanları maskelenmiş), `after_data` (JSONB), `created_at` (`DEFAULT now()`). |

---

## 4. Performans ve İndeks Stratejisi

- `idx_vehicles_org_plate` on `vehicles (organization_id, plate_normalized)` — Anlık plaka araması (`< 10ms`).
- `idx_work_orders_org_status` on `work_orders (organization_id, status, updated_at DESC)` — Günlük İş Tahtası.
- `idx_resource_bookings_org_range` on `resource_bookings USING GIST (organization_id, resource_id, during)` — Takvim ve çakışma.
- `idx_reminder_tasks_org_due` on `reminder_tasks (organization_id, status, due_date)` — Günlük hatırlatma listeleri.
- `idx_public_tokens_hash` on `public_access_tokens (token_hash)` WHERE `revoked_at IS NULL` — Milisaniyelik güvenli token doğrulaması.
- `idx_media_assets_org_wo` on `media_assets (organization_id, work_order_id, category)` WHERE `archived_at IS NULL` — Fotoğraf galerisi ve kota hesabı.

---

## 5. Depolama Kotası Takibi

Supabase ücretsiz planın 1 GB sınırını aşmadan yöneticiyi uyarmak için `media_assets` tablosundaki `original_size_bytes + preview_size_bytes` toplamı işletme bazında özet bir görünüm veya PostgreSQL fonksiyonu (`get_organization_storage_usage(org_id)`) ile hesaplanır. Kullanım `%80`'e ulaştığında işletme sahibine panelde uyarı bandı gösterilir.
