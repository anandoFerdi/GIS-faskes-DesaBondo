<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\FacilityController;
use App\Http\Controllers\Api\RoadReportController;
use App\Http\Controllers\Api\Admin\BlockedDeviceController;
use App\Http\Controllers\Api\Admin\CategoryAdminController;
use App\Http\Controllers\Api\Admin\FacilityAdminController;
use App\Http\Controllers\Api\Admin\RoadReportAdminController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes — GIS Peta Faskes & Laporan Jalan Desa Bondo
|--------------------------------------------------------------------------
*/

Route::prefix('v1')->group(function () {

    // =========================================================
    // A. PUBLIC ENDPOINTS (Tanpa Autentikasi)
    // =========================================================

    // Daftar semua kategori fasilitas kesehatan
    Route::get('/categories', [CategoryController::class, 'index']);

    // Daftar faskes aktif (dengan filter ?category_id= dan ?search=)
    Route::get('/faskes', [FacilityController::class, 'index']);

    // Detail lengkap satu fasilitas kesehatan
    Route::get('/faskes/{id}', [FacilityController::class, 'show']);

    // Laporan jalan yang sudah diverifikasi (untuk tampilan peta publik)
    Route::get('/road-reports', [RoadReportController::class, 'index']);

    // Kirim laporan kerusakan jalan (dengan middleware anti-spam)
    Route::post('/road-reports', [RoadReportController::class, 'store'])
        ->middleware('check.device.spam');

    // =========================================================
    // B. ADMIN AUTH ENDPOINTS
    // =========================================================

    // Login admin (dengan rate limiting brute-force: 5x/menit)
    Route::post('/admin/login', [AuthController::class, 'login'])
        ->middleware('throttle:admin-login');

    // Logout admin (memerlukan Bearer Token aktif)
    Route::post('/admin/logout', [AuthController::class, 'logout'])
        ->middleware('auth:sanctum');

    // =========================================================
    // C. ADMIN PROTECTED ENDPOINTS (Memerlukan Bearer Token)
    // =========================================================

    Route::middleware('auth:sanctum')->prefix('admin')->group(function () {

        // --- Manajemen Kategori Fasilitas ---
        Route::get('/categories', [CategoryAdminController::class, 'index']);
        Route::post('/categories', [CategoryAdminController::class, 'store']);
        Route::put('/categories/{id}', [CategoryAdminController::class, 'update']);
        Route::delete('/categories/{id}', [CategoryAdminController::class, 'destroy']);

        // --- Manajemen Fasilitas Kesehatan ---
        Route::get('/faskes', [FacilityAdminController::class, 'index']);
        Route::post('/faskes', [FacilityAdminController::class, 'store']);
        Route::match(['post', 'put'], '/faskes/{id}', [FacilityAdminController::class, 'update']);   // mendukung direct PUT & POST dengan _method=PUT
        Route::delete('/faskes/{id}', [FacilityAdminController::class, 'destroy']);

        // --- Manajemen Laporan Jalan ---
        Route::get('/road-reports', [RoadReportAdminController::class, 'index']);
        Route::patch('/road-reports/{id}/status', [RoadReportAdminController::class, 'updateStatus']);

        // --- Manajemen Blacklist Perangkat ---
        Route::post('/blocked-devices', [BlockedDeviceController::class, 'store']);
        Route::delete('/blocked-devices/{device_id}', [BlockedDeviceController::class, 'destroy']);
    });
});
