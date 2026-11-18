<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'email'    => 'required|email',
            'password' => 'required|string',
        ]);

        $throttleKey = 'admin-login:' . $request->input('email') . '|' . $request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            return response()->json([
                'message'     => 'Terlalu banyak percobaan login. Silakan coba lagi dalam beberapa saat.',
                'retry_after' => RateLimiter::availableIn($throttleKey),
            ], 429);
        }

        if (!Auth::attempt(['email' => $request->email, 'password' => $request->password])) {
            RateLimiter::hit($throttleKey, 60);

            return response()->json([
                'message' => 'Email atau password yang Anda masukkan salah.',
            ], 401);
        }

        RateLimiter::clear($throttleKey);

        $user      = Auth::user();
        $expiresAt = now()->addDays(7);
        $token     = $user->createToken('admin-token', ['*'], $expiresAt);

        return response()->json([
            'message'    => 'Login berhasil.',
            'token'      => $token->plainTextToken,
            'expires_at' => $expiresAt->toISOString(),
            'user'       => [
                'id'    => $user->id,
                'name'  => $user->name,
                'email' => $user->email,
            ],
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $token = $request->user()?->currentAccessToken();

        if ($token && method_exists($token, 'delete')) {
            $token->delete();
        }

        return response()->json([
            'message' => 'Berhasil logout.',
        ]);
    }
}
