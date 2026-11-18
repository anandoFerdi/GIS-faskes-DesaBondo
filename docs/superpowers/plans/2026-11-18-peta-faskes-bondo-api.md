# GIS Peta Faskes Bondo — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membangun REST API backend Laravel 13 lengkap untuk sistem GIS Peta Fasilitas Kesehatan & Laporan Kondisi Jalan Desa Bondo, Kecamatan Bangsri, Kabupaten Jepara.

**Architecture:** Headless REST API (`/api/v1/...`) dengan Laravel 13. Controller tipis, validasi di FormRequest, transformasi di API Resource 2-level, keamanan via Sanctum + CheckDeviceSpam middleware + RateLimiter berlapis.

**Tech Stack:** Laravel 13, PHP 8.2+, MySQL, laravel/sanctum, intervention/image ^3.x

**Spec:** `docs/superpowers/specs/2026-11-18-peta-faskes-bondo-design.md`

## Global Constraints

- PHP 8.2 (Laragon environment); Laravel 13 minimum requirement PHP 8.2
- Koordinat Desa Bondo: lat antara `-6.5150` dan `-6.4650`; lng antara `110.6850` dan `110.7450`
- Foto: `jpg,jpeg,png,webp`, maks 5MB, disimpan `storage/app/public/photos/`, dikompresi ke maks 1200px lebar
- Rate limit login: 5 percobaan/menit per `email+IP`
- Rate limit laporan: 3/hari per `X-Device-ID`, 10/jam per IP
- API prefix: `/api/v1/`
- Bearer Token: Laravel Sanctum, expired 7 hari
- `reporter_name` default tampilan: `"Warga Desa Bondo"` jika null/kosong
- CORS: allow all origins untuk endpoint publik

## Review Focus

1. **Koordinat di luar Desa Bondo** → `422 Unprocessable Entity` dengan pesan `"Koordinat berada di luar wilayah Desa Bondo"` — diuji di Task 5 (FormRequest geofencing)
2. **X-Device-ID kosong pada POST road-reports** → `400 Bad Request` JSON `{"message": "Header X-Device-ID wajib disertakan"}` — diuji di Task 4 (CheckDeviceSpam middleware)
3. **Device terblokir mencoba lapor** → `403 Forbidden` JSON `{"message": "Perangkat Anda telah diblokir"}` — diuji di Task 4
4. **Brute-force login admin** → setelah 5x gagal dalam 1 menit: `429 Too Many Requests` JSON dengan `retry_after` — diuji di Task 7 (AuthController + RateLimiter)
5. **Upload foto bukan gambar / >5MB** → `422 Unprocessable Entity` dengan pesan field `photo` — diuji di Task 5

---

### Task 1: Inisialisasi Project Laravel 13

**Files:**
- Create: `.env` (dari `.env.example`)
- Modify: `config/cors.php`
- Modify: `config/sanctum.php`

- [ ] **Step 1: Install Laravel 13 via Composer**

```bash
composer create-project laravel/laravel:^13.0 . --prefer-dist
```

- [ ] **Step 2: Install dependencies**

```bash
composer require laravel/sanctum intervention/image guzzlehttp/guzzle
php artisan vendor:publish --provider="Laravel\Sanctum\SanctumServiceProvider"
```

- [ ] **Step 3: Konfigurasi .env**

Set `DB_DATABASE=peta_faskes_bondo`, `DB_USERNAME=root`, `DB_PASSWORD=`, `APP_URL=http://peta-faskes-bondo.test`, `APP_NAME="Peta Faskes Bondo"`

- [ ] **Step 4: Konfigurasi CORS di `config/cors.php`**

Set `'allowed_origins' => ['*']`, `'allowed_methods' => ['*']`, `'allowed_headers' => ['*']`, `'exposed_headers' => ['X-Device-ID']`

- [ ] **Step 5: Konfigurasi Sanctum token expiry**

Di `config/sanctum.php`: set `'expiration' => 60 * 24 * 7` (7 hari dalam menit)

- [ ] **Step 6: Jalankan storage link**

```bash
php artisan storage:link
```

- [ ] **Step 7: Verifikasi instalasi**

```bash
php artisan --version
# Expected: Laravel Framework 13.x.x
```

- [ ] **Step 8: Commit**

```bash
git init && git add . && git commit -m "chore: init Laravel 13 project with Sanctum and Intervention Image"
```

---

### Task 2: Database Migrations

**Files:**
- Create: `database/migrations/xxxx_create_facility_categories_table.php`
- Create: `database/migrations/xxxx_create_health_facilities_table.php`
- Create: `database/migrations/xxxx_create_road_reports_table.php`
- Create: `database/migrations/xxxx_create_blocked_devices_table.php`

**Interfaces:**
- Produces: tabel `facility_categories`, `health_facilities`, `road_reports`, `blocked_devices` di database

- [ ] **Step 1: Buat migration `facility_categories`**

```bash
php artisan make:migration create_facility_categories_table
```

Kolom: `id` PK, `name` VARCHAR(100), `slug` VARCHAR(100) unique, `icon_marker` VARCHAR(255) nullable, `timestamps`

- [ ] **Step 2: Buat migration `health_facilities`**

```bash
php artisan make:migration create_health_facilities_table
```

Kolom: `id` PK, `category_id` FK→`facility_categories.id` cascade delete, `name` VARCHAR(150), `slug` VARCHAR(160) unique, `description` TEXT, `services` JSON nullable, `address` TEXT, `latitude` DECIMAL(10,8), `longitude` DECIMAL(11,8), `operating_hours` VARCHAR(150), `is_open_24_hours` BOOLEAN default false, `phone` VARCHAR(20) nullable, `photo_path` VARCHAR(255) nullable, `is_active` BOOLEAN default true, `timestamps`

- [ ] **Step 3: Buat migration `road_reports`**

```bash
php artisan make:migration create_road_reports_table
```

Kolom: `id` PK, `device_id` VARCHAR(100) index, `ip_address` VARCHAR(45), `reporter_name` VARCHAR(100) nullable, `reporter_phone` VARCHAR(20) nullable, `description` TEXT, `severity` ENUM('ringan','sedang','berat'), `latitude` DECIMAL(10,8), `longitude` DECIMAL(11,8), `photo_path` VARCHAR(255), `status` ENUM('pending','verified','repaired','rejected') default 'pending', `admin_note` VARCHAR(255) nullable, `timestamps`

- [ ] **Step 4: Buat migration `blocked_devices`**

```bash
php artisan make:migration create_blocked_devices_table
```

Kolom: `id` PK, `device_id` VARCHAR(100) unique, `reason` VARCHAR(255) nullable, `timestamps`

- [ ] **Step 5: Jalankan migration**

```bash
php artisan migrate
```

Expected: semua tabel terbuat tanpa error

- [ ] **Step 6: Commit**

```bash
git add database/migrations/ && git commit -m "feat: add migrations for facility_categories, health_facilities, road_reports, blocked_devices"
```

---

### Task 3: Eloquent Models

**Files:**
- Create: `app/Models/FacilityCategory.php`
- Create: `app/Models/HealthFacility.php`
- Create: `app/Models/RoadReport.php`
- Create: `app/Models/BlockedDevice.php`

**Interfaces:**
- Consumes: tabel dari Task 2
- Produces:
  - `FacilityCategory::hasMany(HealthFacility::class)`
  - `HealthFacility::belongsTo(FacilityCategory::class)` + accessor `photo_url`
  - `RoadReport` accessor `photo_url`, cast `severity` dan `status`
  - `BlockedDevice` fillable `['device_id','reason']`

- [ ] **Step 1: Model `FacilityCategory`**

```bash
php artisan make:model FacilityCategory
```

`$fillable`: `['name','slug','icon_marker']`; relasi `facilities()` → `hasMany(HealthFacility::class)`

- [ ] **Step 2: Model `HealthFacility`**

```bash
php artisan make:model HealthFacility
```

`$fillable`: semua kolom kecuali id dan timestamps; `$casts`: `['services'=>'array','is_open_24_hours'=>'boolean','is_active'=>'boolean','latitude'=>'float','longitude'=>'float']`; relasi `category()` → `belongsTo(FacilityCategory::class)`; accessor `getPhotoUrlAttribute()` → return `$this->photo_path ? Storage::url($this->photo_path) : null`

- [ ] **Step 3: Model `RoadReport`**

```bash
php artisan make:model RoadReport
```

`$fillable`: semua kolom kecuali id dan timestamps; accessor `getPhotoUrlAttribute()`; accessor `getReporterNameDisplayAttribute()` → return `$this->reporter_name ?: 'Warga Desa Bondo'`

- [ ] **Step 4: Model `BlockedDevice`**

```bash
php artisan make:model BlockedDevice
```

`$fillable`: `['device_id','reason']`

- [ ] **Step 5: Verifikasi relasi via tinker**

```bash
php artisan tinker
# >>> App\Models\FacilityCategory::with('facilities')->get();
# Expected: collection (kosong, belum ada seed)
```

- [ ] **Step 6: Commit**

```bash
git add app/Models/ && git commit -m "feat: add Eloquent models with relations, casts, and photo URL accessors"
```

---

### Task 4: Middleware CheckDeviceSpam

**Files:**
- Create: `app/Http/Middleware/CheckDeviceSpam.php`
- Modify: `bootstrap/app.php` (daftarkan middleware alias `check.device.spam`)

**Interfaces:**
- Consumes: `BlockedDevice` model, `RateLimiter` facade
- Produces: middleware `check.device.spam` siap digunakan di routes

- [ ] **Step 1: Buat middleware**

```bash
php artisan make:middleware CheckDeviceSpam
```

- [ ] **Step 2: Implementasi logika di `CheckDeviceSpam::handle()`**

Urutan pengecekan:
1. Ambil `$deviceId = $request->header('X-Device-ID')` → jika kosong/null: `return response()->json(['message' => 'Header X-Device-ID wajib disertakan'], 400)`
2. Cek `BlockedDevice::where('device_id', $deviceId)->exists()` → jika true: `return response()->json(['message' => 'Perangkat Anda telah diblokir dari layanan ini'], 403)`
3. Rate limit per device (3/hari): key = `"road-report-device:{$deviceId}"`, maxAttempts=3, decaySeconds=86400 → jika exceeded: `return response()->json(['message' => 'Batas 3 laporan per hari telah tercapai', 'retry_after' => RateLimiter::availableIn($key)], 429)`
4. Rate limit per IP (10/jam): key = `"road-report-ip:{$request->ip()}"`, maxAttempts=10, decaySeconds=3600 → jika exceeded: `return response()->json(['message' => 'Batas laporan per jam dari IP ini telah tercapai', 'retry_after' => RateLimiter::availableIn($key)], 429)`
5. `RateLimiter::hit()` untuk kedua key
6. `return $next($request)`

- [ ] **Step 3: Daftarkan alias middleware di `bootstrap/app.php`**

```php
->withMiddleware(function (Middleware $middleware) {
    $middleware->alias([
        'check.device.spam' => \App\Http\Middleware\CheckDeviceSpam::class,
    ]);
})
```

- [ ] **Step 4: Commit**

```bash
git add app/Http/Middleware/CheckDeviceSpam.php bootstrap/app.php && git commit -m "feat: add CheckDeviceSpam middleware with device ID check, blacklist check, and rate limiting"
```

---

### Task 5: Form Requests (Validasi + Geofencing)

**Files:**
- Create: `app/Http/Requests/StoreFacilityRequest.php`
- Create: `app/Http/Requests/UpdateFacilityRequest.php`
- Create: `app/Http/Requests/StoreRoadReportRequest.php`
- Create: `app/Http/Requests/UpdateRoadReportStatusRequest.php`

**Interfaces:**
- Produces: rule geofencing (lat -6.5150...-6.4650, lng 110.6850...110.7450) sebagai custom rule yang dipakai di kedua request

Geofencing rule (inline di `rules()`):
```php
function ($attribute, $value, $fail) {
    // untuk latitude
    if ($value < -6.5150 || $value > -6.4650) {
        $fail('Koordinat berada di luar wilayah Desa Bondo.');
    }
}
```

- [ ] **Step 1: Buat `StoreFacilityRequest`**

```bash
php artisan make:request StoreFacilityRequest
```

`authorize()` → `return true`; `rules()`: `name` required string max:150, `category_id` required exists:facility_categories,id, `description` required string, `services` nullable array, `services.*` string, `address` required string, `latitude` required numeric + closure geofencing lat, `longitude` required numeric + closure geofencing lng, `operating_hours` required string max:150, `is_open_24_hours` boolean, `phone` nullable string max:20, `photo` nullable image mimes:jpg,jpeg,png,webp max:5120, `is_active` boolean; `messages()`: pesan error bahasa Indonesia

- [ ] **Step 2: Buat `UpdateFacilityRequest`**

```bash
php artisan make:request UpdateFacilityRequest
```

Sama dengan Store tapi semua field `sometimes|required` (partial update); `photo` nullable

- [ ] **Step 3: Buat `StoreRoadReportRequest`**

```bash
php artisan make:request StoreRoadReportRequest
```

`authorize()` → `return true`; `rules()`: `reporter_name` nullable string max:100, `reporter_phone` nullable string max:20, `description` required string, `severity` required in:ringan,sedang,berat, `latitude` required numeric + closure geofencing lat, `longitude` required numeric + closure geofencing lng, `photo` required image mimes:jpg,jpeg,png,webp max:5120; `messages()` bahasa Indonesia

- [ ] **Step 4: Buat `UpdateRoadReportStatusRequest`**

```bash
php artisan make:request UpdateRoadReportStatusRequest
```

`rules()`: `status` required in:pending,verified,repaired,rejected, `admin_note` nullable string max:255

- [ ] **Step 5: Commit**

```bash
git add app/Http/Requests/ && git commit -m "feat: add FormRequests with geofencing validation for Desa Bondo bounding box"
```

---

### Task 6: API Resources (2-Level)

**Files:**
- Create: `app/Http/Resources/CategoryResource.php`
- Create: `app/Http/Resources/FacilityMapResource.php`
- Create: `app/Http/Resources/FacilityDetailResource.php`
- Create: `app/Http/Resources/RoadReportResource.php`

**Interfaces:**
- Consumes: `HealthFacility` model (dengan accessor `photo_url`), `FacilityCategory` model
- Produces:
  - `FacilityMapResource`: fields `id,name,category{id,name,slug,icon_marker},latitude,longitude,operating_hours,is_open_24_hours,phone,photo_url`
  - `FacilityDetailResource`: semua fields termasuk `slug,description,services,address,updated_at`

- [ ] **Step 1: Buat `CategoryResource`**

```bash
php artisan make:resource CategoryResource
```

Fields: `id`, `name`, `slug`, `icon_marker`

- [ ] **Step 2: Buat `FacilityMapResource`**

```bash
php artisan make:resource FacilityMapResource
```

Fields: `id`, `name`, `category` (inline array: `id,name,slug,icon_marker`), `latitude`, `longitude`, `operating_hours`, `is_open_24_hours`, `phone`, `photo_url`

- [ ] **Step 3: Buat `FacilityDetailResource`**

```bash
php artisan make:resource FacilityDetailResource
```

Fields: semua dari MapResource + `slug`, `description`, `services` (array), `address`, `updated_at`; `category` gunakan `new CategoryResource($this->category)`

- [ ] **Step 4: Buat `RoadReportResource`**

```bash
php artisan make:resource RoadReportResource
```

Fields: `id`, `reporter_name` (pakai accessor `reporter_name_display`), `description`, `severity`, `latitude`, `longitude`, `photo_url`, `status`, `created_at`; untuk admin: tambah `device_id`, `ip_address`, `reporter_phone`, `admin_note`

- [ ] **Step 5: Commit**

```bash
git add app/Http/Resources/ && git commit -m "feat: add 2-level API Resources (FacilityMapResource + FacilityDetailResource)"
```

---

### Task 7: RateLimiter Config & AuthController

**Files:**
- Modify: `app/Providers/AppServiceProvider.php`
- Create: `app/Http/Controllers/Api/AuthController.php`

**Interfaces:**
- Produces:
  - Named rate limiter `"admin-login"` → 5 attempts per menit per `email+IP`
  - `AuthController::login(Request $request)` → `{token, user, expires_at}`
  - `AuthController::logout(Request $request)` → `{message}`

- [ ] **Step 1: Tambah RateLimiter di `AppServiceProvider::boot()`**

```php
RateLimiter::for('admin-login', function (Request $request) {
    return Limit::perMinute(5)
        ->by($request->input('email') . '|' . $request->ip())
        ->response(fn() => response()->json([
            'message' => 'Terlalu banyak percobaan login. Silakan coba lagi dalam 1 menit.',
            'retry_after' => RateLimiter::availableIn('admin-login:' . $request->input('email') . '|' . $request->ip()),
        ], 429));
});
```

- [ ] **Step 2: Buat `AuthController`**

```bash
php artisan make:controller Api/AuthController
```

`login(Request $request)`:
1. Validasi: `email` required email, `password` required string
2. Throttle check via `RateLimiter::tooManyAttempts()`
3. `Auth::attempt(['email'=>$email,'password'=>$password])` → jika gagal: hit limiter, return `401 {"message":"Email atau password salah"}`
4. Jika berhasil: clear limiter, `$user->createToken('admin-token',['*'],now()->addDays(7))`, return `200 {"token","user":{"id","name","email"},"expires_at"}`

`logout(Request $request)`:
1. `$request->user()->currentAccessToken()->delete()`
2. Return `200 {"message":"Berhasil logout"}`

- [ ] **Step 3: Verifikasi**

```bash
php artisan route:list --path=api/v1/admin
# Expected: login dan logout terdaftar
```

- [ ] **Step 4: Commit**

```bash
git add app/Providers/AppServiceProvider.php app/Http/Controllers/Api/AuthController.php && git commit -m "feat: add admin login/logout with Sanctum token and brute-force rate limiting"
```

---

### Task 8: Public Controllers

**Files:**
- Create: `app/Http/Controllers/Api/CategoryController.php`
- Create: `app/Http/Controllers/Api/FacilityController.php`
- Create: `app/Http/Controllers/Api/RoadReportController.php`

**Interfaces:**
- Consumes: FormRequests (Task 5), Resources (Task 6), Models (Task 3)
- Produces:
  - `GET /api/v1/categories` → `CategoryResource::collection()`
  - `GET /api/v1/faskes` → `FacilityMapResource::collection()` dengan filter `?category_id=` dan `?search=`
  - `GET /api/v1/faskes/{id}` → `FacilityDetailResource`
  - `GET /api/v1/road-reports` → `RoadReportResource::collection()` hanya status `verified`
  - `POST /api/v1/road-reports` → store + upload foto + set device_id & ip_address

- [ ] **Step 1: `CategoryController::index()`**

```bash
php artisan make:controller Api/CategoryController
```

Return: `CategoryResource::collection(FacilityCategory::all())`

- [ ] **Step 2: `FacilityController::index()` dan `show()`**

```bash
php artisan make:controller Api/FacilityController
```

`index()`: query `HealthFacility::with('category')->where('is_active',true)`, filter `category_id` jika ada, filter `name LIKE %search%` jika ada, return `FacilityMapResource::collection()`

`show($id)`: `HealthFacility::with('category')->findOrFail($id)`, return `FacilityDetailResource`

- [ ] **Step 3: `RoadReportController::index()` dan `store()`**

```bash
php artisan make:controller Api/RoadReportController
```

`index()`: `RoadReport::where('status','verified')->latest()->get()`, return `RoadReportResource::collection()`

`store(StoreRoadReportRequest $request)`:
1. Upload foto: `$path = $request->file('photo')->store('photos/road-reports','public')`
2. Kompresi via Intervention Image: buka `Storage::path($path)`, resize width 1200 (maintain ratio), save kembali
3. Simpan: `RoadReport::create([...$request->validated(),'photo_path'=>$path,'device_id'=>$request->header('X-Device-ID'),'ip_address'=>$request->ip(),'status'=>'pending'])`
4. Return `201 RoadReportResource`

- [ ] **Step 4: Commit**

```bash
git add app/Http/Controllers/Api/ && git commit -m "feat: add public API controllers (categories, facilities, road-reports)"
```

---

### Task 9: Admin Controllers

**Files:**
- Create: `app/Http/Controllers/Api/Admin/FacilityAdminController.php`
- Create: `app/Http/Controllers/Api/Admin/RoadReportAdminController.php`
- Create: `app/Http/Controllers/Api/Admin/BlockedDeviceController.php`

**Interfaces:**
- Consumes: FormRequests (Task 5), Resources (Task 6), Models (Task 3), Storage facade
- Produces:
  - `GET /api/v1/admin/faskes` → semua faskes termasuk nonaktif, dengan kategori
  - `POST /api/v1/admin/faskes` → store + kompresi foto
  - `POST /api/v1/admin/faskes/{id}` (`_method=PUT`) → update + ganti foto lama
  - `DELETE /api/v1/admin/faskes/{id}` → hapus beserta file foto
  - `GET /api/v1/admin/road-reports` → semua laporan, filter `?status=`
  - `PATCH /api/v1/admin/road-reports/{id}/status` → ubah status + admin_note
  - `POST /api/v1/admin/blocked-devices` → blacklist device_id
  - `DELETE /api/v1/admin/blocked-devices/{device_id}` → unblock

- [ ] **Step 1: `FacilityAdminController` (index, store, update, destroy)**

```bash
php artisan make:controller Api/Admin/FacilityAdminController
```

Helper private `uploadAndCompressPhoto(UploadedFile $file, string $subdir): string`:
- Store ke `storage/app/public/photos/{$subdir}/`
- Buka dengan `InterventionImage::read(Storage::path($path))`
- Resize: `->scale(width: 1200)` (maintain ratio)
- Save: `->save(Storage::path($path))`
- Return `$path`

`store(StoreFacilityRequest $request)`: buat slug dari name via `Str::slug()`, upload foto jika ada, `HealthFacility::create()`, return `FacilityDetailResource` 201

`update(UpdateFacilityRequest $request, $id)`: `findOrFail`, jika ada foto baru → hapus lama (`Storage::disk('public')->delete($facility->photo_path)`), upload baru; `$facility->update()`, return `FacilityDetailResource`

`destroy($id)`: `findOrFail`, hapus file foto dari storage, `$facility->delete()`, return `204`

- [ ] **Step 2: `RoadReportAdminController` (index, updateStatus)**

```bash
php artisan make:controller Api/Admin/RoadReportAdminController
```

`index(Request $request)`: query semua road reports, filter `?status=` jika ada, `latest()->paginate(20)`, return `RoadReportResource::collection()` dengan wrap pagination

`updateStatus(UpdateRoadReportStatusRequest $request, $id)`: `findOrFail`, update `status` dan `admin_note`, return `RoadReportResource`

- [ ] **Step 3: `BlockedDeviceController` (store, destroy)**

```bash
php artisan make:controller Api/Admin/BlockedDeviceController
```

`store(Request $request)`: validasi `device_id` required string, `reason` nullable string; `BlockedDevice::updateOrCreate(['device_id'=>$deviceId],['reason'=>$reason])`, return `201`

`destroy($deviceId)`: `BlockedDevice::where('device_id',$deviceId)->firstOrFail()->delete()`, return `204`

- [ ] **Step 4: Commit**

```bash
git add app/Http/Controllers/Api/Admin/ && git commit -m "feat: add admin CRUD controllers for facilities, road reports, and blocked devices"
```

---

### Task 10: Routes (`routes/api.php`)

**Files:**
- Modify: `routes/api.php`

**Interfaces:**
- Consumes: semua controller dari Task 7-9, middleware dari Task 4

- [ ] **Step 1: Tulis `routes/api.php`**

```php
Route::prefix('v1')->group(function () {
    // Public
    Route::get('/categories', [CategoryController::class, 'index']);
    Route::get('/faskes', [FacilityController::class, 'index']);
    Route::get('/faskes/{id}', [FacilityController::class, 'show']);
    Route::get('/road-reports', [RoadReportController::class, 'index']);
    Route::post('/road-reports', [RoadReportController::class, 'store'])
        ->middleware(['check.device.spam']);

    // Admin Auth
    Route::post('/admin/login', [AuthController::class, 'login'])
        ->middleware('throttle:admin-login');
    Route::post('/admin/logout', [AuthController::class, 'logout'])
        ->middleware('auth:sanctum');

    // Admin Protected
    Route::middleware('auth:sanctum')->prefix('admin')->group(function () {
        Route::get('/faskes', [FacilityAdminController::class, 'index']);
        Route::post('/faskes', [FacilityAdminController::class, 'store']);
        Route::post('/faskes/{id}', [FacilityAdminController::class, 'update']); // _method=PUT
        Route::delete('/faskes/{id}', [FacilityAdminController::class, 'destroy']);

        Route::get('/road-reports', [RoadReportAdminController::class, 'index']);
        Route::patch('/road-reports/{id}/status', [RoadReportAdminController::class, 'updateStatus']);

        Route::post('/blocked-devices', [BlockedDeviceController::class, 'store']);
        Route::delete('/blocked-devices/{device_id}', [BlockedDeviceController::class, 'destroy']);
    });
});
```

- [ ] **Step 2: Verifikasi routes**

```bash
php artisan route:list --path=api/v1
# Expected: semua 15 endpoint terdaftar
```

- [ ] **Step 3: Commit**

```bash
git add routes/api.php && git commit -m "feat: define all API routes v1 (public + admin protected)"
```

---

### Task 11: Database Seeders

**Files:**
- Create: `database/seeders/AdminUserSeeder.php`
- Create: `database/seeders/FacilityCategorySeeder.php`
- Create: `database/seeders/HealthFacilitySeeder.php`
- Modify: `database/seeders/DatabaseSeeder.php`

**Interfaces:**
- Produces:
  - Admin user: `admin@desabondo.id` / `Admin@Bondo2026`
  - 4 kategori: Apotek, Klinik / Balai Pengobatan, Praktik Mandiri, Puskesmas Pembantu
  - 4 faskes contoh nyata di Desa Bondo/sekitar Bangsri

- [ ] **Step 1: `AdminUserSeeder`**

```bash
php artisan make:seeder AdminUserSeeder
```

Buat 1 user: `name=Admin Desa Bondo`, `email=admin@desabondo.id`, `password=bcrypt('Admin@Bondo2026')`

- [ ] **Step 2: `FacilityCategorySeeder`**

```bash
php artisan make:seeder FacilityCategorySeeder
```

4 kategori:
1. `{name:'Apotek', slug:'apotek', icon_marker:'icon-apotek.png'}`
2. `{name:'Klinik / Balai Pengobatan', slug:'klinik-balai-pengobatan', icon_marker:'icon-klinik.png'}`
3. `{name:'Praktik Mandiri', slug:'praktik-mandiri', icon_marker:'icon-praktik.png'}`
4. `{name:'Puskesmas Pembantu', slug:'puskesmas-pembantu', icon_marker:'icon-pustu.png'}`

- [ ] **Step 3: `HealthFacilitySeeder`**

```bash
php artisan make:seeder HealthFacilitySeeder
```

4 faskes (koordinat perkiraan di wilayah Bangsri/sekitar Bondo, Jepara):
1. Apotek Medizone — `category: apotek`, lat: -6.4850, lng: 110.7050
2. Apotek Mitra Kasih — `category: apotek`, lat: -6.4870, lng: 110.7080
3. Apotek Wafa Jepara — `category: apotek`, lat: -6.4890, lng: 110.7020
4. Balai Pengobatan dan Khitan ANUGRAH — `category: klinik-balai-pengobatan`, lat: -6.4860, lng: 110.7040

Masing-masing dengan `services` JSON, `address`, `operating_hours`, `is_active: true`

- [ ] **Step 4: Jalankan seeder**

```bash
php artisan db:seed
```

Expected: data masuk ke database tanpa error

- [ ] **Step 5: Commit**

```bash
git add database/seeders/ && git commit -m "feat: add seeders for admin user, 4 categories, and 4 real health facilities in Desa Bondo area"
```

---

### Task 12: Intervention Image Config & Final Polish

**Files:**
- Create: `config/image.php` (publish Intervention Image config)
- Modify: `app/Http/Controllers/Api/Admin/FacilityAdminController.php` (pastikan import benar)
- Modify: `app/Http/Controllers/Api/RoadReportController.php` (pastikan import benar)

- [ ] **Step 1: Publish Intervention Image config**

```bash
php artisan vendor:publish --provider="Intervention\Image\Laravel\ServiceProvider"
```

Set driver ke `gd` di `config/image.php`

- [ ] **Step 2: Pastikan `use Intervention\Image\Laravel\Facades\Image as InterventionImage;` di controller yang upload foto**

- [ ] **Step 3: Final test semua routes**

```bash
php artisan route:list --path=api
# Expected: 15+ routes terdaftar
php artisan config:clear && php artisan cache:clear && php artisan route:clear
```

- [ ] **Step 4: Commit final**

```bash
git add . && git commit -m "chore: final polish, Intervention Image GD driver config, import cleanup"
```
