<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Rate limiter untuk proteksi brute-force login admin: 5 percobaan per menit per email+IP
        RateLimiter::for('admin-login', function (Request $request) {
            $key = $request->input('email', '') . '|' . $request->ip();

            return Limit::perMinute(5)
                ->by($key)
                ->response(function () use ($key) {
                    return response()->json([
                        'message'     => 'Terlalu banyak percobaan login. Silakan coba lagi dalam beberapa saat.',
                        'retry_after' => RateLimiter::availableIn('admin-login:' . $key),
                    ], 429);
                });
        });
    }
}
