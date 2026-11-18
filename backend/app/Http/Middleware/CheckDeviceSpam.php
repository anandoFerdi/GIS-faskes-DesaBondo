<?php

namespace App\Http\Middleware;

use App\Models\BlockedDevice;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Symfony\Component\HttpFoundation\Response;

class CheckDeviceSpam
{
    public function handle(Request $request, Closure $next): Response
    {
        // 1. Wajibkan header X-Device-ID
        $deviceId = $request->header('X-Device-ID');

        if (empty($deviceId)) {
            return response()->json([
                'message' => 'Header X-Device-ID wajib disertakan.',
            ], 400);
        }

        // 2. Cek blacklist perangkat
        if (BlockedDevice::where('device_id', $deviceId)->exists()) {
            return response()->json([
                'message' => 'Perangkat Anda telah diblokir dari layanan ini.',
            ], 403);
        }

        // 3. Rate limit per device: 3 laporan per hari
        $deviceKey = 'road-report-device:' . $deviceId;
        if (RateLimiter::tooManyAttempts($deviceKey, 3)) {
            return response()->json([
                'message'     => 'Batas 3 laporan per hari telah tercapai. Silakan coba lagi besok.',
                'retry_after' => RateLimiter::availableIn($deviceKey),
            ], 429);
        }

        // 4. Rate limit per IP: 10 laporan per jam
        $ipKey = 'road-report-ip:' . $request->ip();
        if (RateLimiter::tooManyAttempts($ipKey, 10)) {
            return response()->json([
                'message'     => 'Batas laporan per jam dari alamat IP ini telah tercapai.',
                'retry_after' => RateLimiter::availableIn($ipKey),
            ], 429);
        }

        // 5. Catat percobaan
        RateLimiter::hit($deviceKey, 86400);  // decay 24 jam
        RateLimiter::hit($ipKey, 3600);       // decay 1 jam

        return $next($request);
    }
}
