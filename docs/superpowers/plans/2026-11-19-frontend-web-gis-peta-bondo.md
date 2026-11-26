# Frontend Web GIS Peta Faskes & Laporan Jalan Desa Bondo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membangun antarmuka Frontend Web GIS (React + Vite + Leaflet + Tailwind CSS) untuk pemetaan fasilitas kesehatan, navigasi rute OSRM dengan deteksi jalan rusak, pelaporan warga, serta panel dashboard admin yang terhubung ke REST API Laravel 13 (`/api/v1/...`).

**Architecture:** Single Page Application (SPA) berbasis React 18 / 19 + Vite dengan arsitektur modular berorientasi layer (services API, GIS utils/routing, public map components, admin CRUD/moderation components). State dikelola via React hooks pragmatis dengan Axios interceptor untuk `X-Device-ID` dan `Authorization: Bearer <token>`.

**Tech Stack:** React, Vite, Tailwind CSS, Lucide React, Leaflet, React-Leaflet, Axios, Browser Image Compression, React Hot Toast, SweetAlert2, OSRM Public Routing API.

**Spec:** `docs/superpowers/specs/2026-11-18-peta-faskes-bondo-design.md`

## Global Constraints
- Target direktori frontend: `c:\laragon\www\peta-faskes-bondo\frontend`
- Base URL API: `http://127.0.0.1:8000/api/v1` via environment variable `VITE_API_BASE_URL`
- Geofence Desa Bondo: Latitude `-6.5150` s/d `-6.4650`, Longitude `110.6850` s/d `110.7450` (Center default: `[-6.4880, 110.7060]`)
- Routing navigasi menggunakan OSRM Public Driving API + rendering `<Polyline>` bawaan react-leaflet (tanpa leaflet-routing-machine)
- Deteksi bahaya rute: jarak titik jalan rusak (verified) terhadap polyline rute < 50 meter
- Kompresi gambar client: target maks ~500KB sebelum dikirim via `FormData`
- Admin Auth: Token disimpan di `localStorage` ('admin_token'), interceptor 401 redirect ke `/admin/login`

## Review Focus
1. Leaflet default marker icons patah/hilang di Vite bundle jika tidak ditimpa dengan SVG/DivIcon kustom.
2. Koordinat OSRM GeoJSON mengembalikan format `[lon, lat]` sedangkan Leaflet memerlukan `[lat, lon]`.
3. Kompresi gambar kamera smartphone resolusi tinggi (>12MP) harus aman tanpa memicu crash memori browser.
4. Desain responsif mobile: Bottom Sheet harus nyaman disentuh (touch-friendly) dan tidak menutupi FAB atau floating buttons.
5. Form submit faskes dengan file upload di Laravel membutuhkan method spoofing `_method: 'PUT'` atau match POST saat update.

---

### Task 1: Scaffolding Vite React, Tailwind CSS, & Dependency Setup

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/vite.config.js`
- Create: `frontend/tailwind.config.js`
- Create: `frontend/postcss.config.js`
- Create: `frontend/.env`
- Create: `frontend/.env.example`
- Create: `frontend/index.html`
- Create: `frontend/src/index.css`
- Create: `frontend/src/main.jsx`
- Create: `frontend/src/App.jsx`

**Interfaces:**
- Consumes: Node.js & npm environment
- Produces: Base running Vite + Tailwind CSS app with all required packages

- [ ] **Step 1: Inisialisasi struktur proyek dan package.json**
- [ ] **Step 2: Konfigurasi Vite, Tailwind CSS, PostCSS, dan Environment Variables**
- [ ] **Step 3: Setup Leaflet CSS, Tailwind base styles, dan root React entry point**
- [ ] **Step 4: Verifikasi instalasi dependencies dan build script**

---

### Task 2: Core API Service & Security Client (`src/services/api.js`)

**Files:**
- Create: `frontend/src/services/api.js`

**Interfaces:**
- Consumes: `VITE_API_BASE_URL`, `localStorage` (`bondo_device_id`, `admin_token`)
- Produces: Axios client instance with automatic `X-Device-ID` and `Bearer` token injection, 401 auto-logout interceptor, and typed API helper functions:
  - `fetchCategories()`, `fetchPublicFaskes()`, `fetchPublicFaskesDetail(id)`
  - `fetchPublicRoadReports()`, `submitRoadReport(formData)`
  - `adminLogin(credentials)`, `adminLogout()`
  - `fetchAdminFaskes()`, `createAdminFaskes(formData)`, `updateAdminFaskes(id, formData)`, `deleteAdminFaskes(id)`
  - `fetchAdminRoadReports(status)`, `updateAdminRoadReportStatus(id, payload)`
  - `blockDevice(payload)`

- [ ] **Step 1: Implementasi UUID device generator otomatis menggunakan `crypto.randomUUID()`**
- [ ] **Step 2: Setup Axios instance & interceptors (Auth header, Device-ID header, 401 handler)**
- [ ] **Step 3: Implementasi seluruh fungsi pemanggil endpoint REST API**
- [ ] **Step 4: Pengujian unit koneksi client**

---

### Task 3: GIS Utilities, OSRM Routing, & Geofencing Data (`src/utils/` & `src/data/`)

**Files:**
- Create: `frontend/src/data/bondoBoundary.json`
- Create: `frontend/src/utils/geoConstants.js`
- Create: `frontend/src/utils/routing.js`
- Create: `frontend/src/utils/leafletIcons.js`

**Interfaces:**
- Consumes: Coordinates pairs, OSRM public API, Leaflet Icon primitives
- Produces:
  - `bondoBoundary.json`: GeoJSON poligon batas wilayah administratif Desa Bondo
  - `geoConstants.js`: Bounding box, center default `[-6.4880, 110.7060]`, zoom levels, geofence validator
  - `routing.js`: `fetchOsrmRoute(start, end)`, `calculateDistance(lat1, lon1, lat2, lon2)`, `findRoadDamagesOnRoute(routeCoords, roadReports, radiusMeters)`
  - `leafletIcons.js`: Custom SVG/DivIcon markers untuk faskes kategori (Apotek, Klinik, Praktik, Pustu), status kerusakan jalan (Kuning, Oranye, Merah), dan User GPS dot.

- [ ] **Step 1: Siapkan GeoJSON poligon batas wilayah Desa Bondo**
- [ ] **Step 2: Implementasi algoritma OSRM routing parser & deteksi bahaya jalan rusak di radius 50m**
- [ ] **Step 3: Buat custom high-contrast SVG marker icons untuk Leaflet**

---

### Task 4: Public Map Components & Responsive 2-Level UI

**Files:**
- Create: `frontend/src/components/map/MainMap.jsx`
- Create: `frontend/src/components/map/FloatingTopBar.jsx`
- Create: `frontend/src/components/map/FacilityDetailDrawer.jsx`
- Create: `frontend/src/components/map/MobileFacilityCard.jsx`
- Create: `frontend/src/components/map/RouteInfoCard.jsx`
- Create: `frontend/src/components/map/MapActionButtons.jsx`
- Create: `frontend/src/components/modals/RoadReportModal.jsx`
- Create: `frontend/src/components/modals/LocationPickerMap.jsx`
- Create: `frontend/src/pages/public/PublicMapPage.jsx`

**Interfaces:**
- Consumes: `api.js`, `routing.js`, `leafletIcons.js`, `bondoBoundary.json`
- Produces: Full public map experience with responsive Desktop Drawer / Mobile Bottom Sheet, OSRM route drawer, and Citizen Road Report Modal with camera image compression.

- [ ] **Step 1: Buat FloatingTopBar dengan debounced search, category chips swipeable, & layer switcher**
- [ ] **Step 2: Buat MainMap dengan TileLayers (OSRM/Satelit), GeoJSON boundary, faskes markers, road damage markers, dan GPS pulse**
- [ ] **Step 3: Buat tampilan responsif 2-level (Desktop Leaflet Popup & Side Drawer vs Mobile Bottom Card & Expanded Sheet)**
- [ ] **Step 4: Buat RouteInfoCard dengan estimasi waktu/jarak, Google Maps launcher, & alert jalan rusak**
- [ ] **Step 5: Buat RoadReportModal dengan LocationPickerMap, camera capture, dan kompresi browser-image-compression**

---

### Task 5: Admin Panel & Moderation Flow

**Files:**
- Create: `frontend/src/components/common/ProtectedRoute.jsx`
- Create: `frontend/src/components/admin/AdminLayout.jsx`
- Create: `frontend/src/components/admin/FacilityFormModal.jsx`
- Create: `frontend/src/pages/admin/AdminLoginPage.jsx`
- Create: `frontend/src/pages/admin/AdminFacilityListPage.jsx`
- Create: `frontend/src/pages/admin/AdminRoadReportsPage.jsx`

**Interfaces:**
- Consumes: `api.js`, `localStorage` token, SweetAlert2, React Hot Toast
- Produces: Protected admin dashboard with full Faskes CRUD and Road Damage Report Moderation.

- [ ] **Step 1: Buat ProtectedRoute & AdminLayout (Desktop Sidebar + Mobile Drawer + Logout)**
- [ ] **Step 2: Buat AdminLoginPage dengan validasi form & handling rate limiting**
- [ ] **Step 3: Buat AdminFacilityListPage (Desktop Table + Mobile Cards + Add/Edit Modal dengan Map Coordinate Picker & Dynamic Services Tag Input)**
- [ ] **Step 4: Buat AdminRoadReportsPage (Tab status pending/verified/repaired/rejected, Quick Status Actions, & Blacklist Device dengan SweetAlert2)**

---

### Task 6: Routing Integration, Testing, & Verification

**Files:**
- Modify: `frontend/src/App.jsx`
- Modify: `frontend/src/main.jsx`

**Interfaces:**
- Consumes: React Router DOM, all public and admin pages
- Produces: Fully functional frontend ready for dev execution (`npm run dev`) and production build (`npm run build`).

- [ ] **Step 1: Konfigurasi routing di `App.jsx` (`/`, `/admin/login`, `/admin/faskes`, `/admin/laporan-jalan`)**
- [ ] **Step 2: Uji build Vite (`npm run build`) untuk memastikan zero-syntax/bundle errors**
- [ ] **Step 3: Uji integrasi API dengan backend Laravel**
