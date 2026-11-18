# GIS Peta Faskes & Laporan Jalan Desa Bondo — Design Document

## Intent & Why

Membangun REST API backend headless menggunakan Laravel 13 yang melayani dua klien sekaligus:
1. **Web (Leaflet.js)** — Peta interaktif untuk masyarakat umum melihat fasilitas kesehatan dan laporan kerusakan jalan.
2. **Aplikasi Android (Kotlin/Flutter)** — Klien mobile untuk masyarakat melapor kerusakan jalan dan melihat faskes.
3. **Admin Dashboard** — Pengelola desa (CRUD faskes, moderasi laporan, blacklist spam device).

Desa Bondo, Kecamatan Bangsri, Kabupaten Jepara memerlukan sistem digital terpadu untuk transparansi layanan kesehatan dan pelaporan infrastruktur jalan kepada masyarakat.

## Goals

- API publik ringan dan cepat untuk memuat pin peta faskes (payload minimal via 2-level Resource)
- Pelaporan kerusakan jalan oleh masyarakat umum (tanpa login) dengan bukti foto
- Admin CRUD faskes + moderasi laporan jalan via Bearer Token (Sanctum)
- Anti-spam berlapis untuk mencegah bom laporan palsu
- Geofencing bounding box Desa Bondo untuk memastikan data geografis valid

## Non-Goals

- Registrasi publik (admin dibuat via Seeder/Artisan saja)
- Real-time notifikasi (WebSocket/SSE)
- Front-end web atau Android (hanya backend API)
- Multi-tenant / multi-desa

## Anti-Goals

- API yang lambat saat memuat ratusan pin peta (dicegah dengan FacilityMapResource yang ringan)
- Foto ukuran besar yang membebani bandwidth mobile (dicegah dengan kompresi Intervention Image)
- Spam laporan jalan (dicegah dengan CheckDeviceSpam middleware + RateLimiter berlapis)

## Constraints

- PHP 8.2+ (8.3+ dianjurkan; lingkungan saat ini 8.2)
- Laravel 13 (framework utama)
- MySQL (Laragon environment)
- `intervention/image` ^3.x untuk kompresi foto
- `laravel/sanctum` untuk autentikasi admin
- Koordinat Desa Bondo: lat `-6.5150` s/d `-6.4650`, lng `110.6850` s/d `110.7450`
- Foto: format `jpg,jpeg,png,webp`, maks 5MB, disimpan ke `storage/app/public`
- Rate limit login: 5x/menit per email+IP
- Rate limit laporan: 3x/hari per Device-ID, 10x/jam per IP
- CORS diaktifkan untuk semua origin (konfigurasi via `config/cors.php`)

## Approaches Considered

### A: Laravel 13 Monolith API (DIPILIH)
Satu project Laravel 13 sebagai pure REST API backend. Controller tipis, semua logika bisnis di FormRequest + Service layer sederhana. Paling mudah deploy di shared hosting/VPS kecil. Sesuai skala Desa Bondo.

### B: Laravel + Octane (Swoole/RoadRunner)
Performa lebih tinggi, tapi memerlukan ekstensi PHP tambahan yang tidak tersedia di Laragon standar. Overkill untuk skala desa.

### C: Lumen (Laravel Microframework)
Lebih ringan, tapi tidak mendukung Sanctum secara resmi di versi terbaru dan ekosistemnya sudah deprecated. Tidak dipilih.

**Pilihan: A** — Laravel 13 monolith API, clean architecture dengan FormRequest + Resource + Controller tipis.

## Architecture Decision

```
routes/api.php
    → Middleware (CheckDeviceSpam, auth:sanctum, throttle)
        → FormRequest (validasi + geofencing)
            → Controller (koordinasi)
                → Model (Eloquent + relasi)
                → Storage (foto via Intervention Image)
                    → API Resource (transformasi payload)
                        → JSON Response
```

## File Structure (Key Files)

```
app/
├── Http/
│   ├── Controllers/Api/
│   │   ├── AuthController.php
│   │   ├── CategoryController.php
│   │   ├── FacilityController.php
│   │   ├── RoadReportController.php
│   │   └── Admin/
│   │       ├── FacilityAdminController.php
│   │       ├── RoadReportAdminController.php
│   │       └── BlockedDeviceController.php
│   ├── Middleware/
│   │   └── CheckDeviceSpam.php
│   ├── Requests/
│   │   ├── StoreFacilityRequest.php
│   │   ├── UpdateFacilityRequest.php
│   │   ├── StoreRoadReportRequest.php
│   │   └── UpdateRoadReportStatusRequest.php
│   └── Resources/
│       ├── FacilityMapResource.php
│       ├── FacilityDetailResource.php
│       ├── CategoryResource.php
│       └── RoadReportResource.php
├── Models/
│   ├── FacilityCategory.php
│   ├── HealthFacility.php
│   ├── RoadReport.php
│   └── BlockedDevice.php
└── Providers/
    └── AppServiceProvider.php  (RateLimiter config)

database/
├── migrations/
│   ├── xxxx_create_facility_categories_table.php
│   ├── xxxx_create_health_facilities_table.php
│   ├── xxxx_create_road_reports_table.php
│   └── xxxx_create_blocked_devices_table.php
└── seeders/
    ├── DatabaseSeeder.php
    ├── AdminUserSeeder.php
    ├── FacilityCategorySeeder.php
    └── HealthFacilitySeeder.php

routes/
└── api.php

config/
└── cors.php  (modified)
```
