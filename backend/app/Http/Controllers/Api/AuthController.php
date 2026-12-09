<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;

class AuthController extends Controller
{
    private const MAX_ATTEMPTS = 5;

    /**
     * Durasi cooldown bertahap dalam detik: 1m, 5m, 15m, 30m, 1j.
     */
    private const COOLDOWN_STAGES = [60, 300, 900, 1800, 3600];

    private const STATE_TTL_SECONDS = 86400;

    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'email'    => 'required|email',
            'password' => 'required|string',
        ]);

        $stateKey = $this->stateKey((string) $request->input('email'), (string) $request->ip());
        $state = Cache::get($stateKey, [
            'attempts'     => 0,
            'stage'        => 0,
            'locked_until' => null,
        ]);

        $now = now()->timestamp;

        if (!empty($state['locked_until']) && $now < $state['locked_until']) {
            $retryAfter = (int) ($state['locked_until'] - $now);
            $stage = (int) ($state['stage'] ?: 1);

            return response()->json([
                'message'        => 'Terlalu banyak percobaan login. Silakan coba lagi dalam ' . $this->formatDuration($retryAfter) . '.',
                'retry_after'    => $retryAfter,
                'cooldown_stage' => $stage,
            ], 429);
        }

        if (!Auth::guard('web')->attempt(['email' => $request->email, 'password' => $request->password])) {
            $attempts = (int) ($state['attempts'] ?? 0) + 1;
            $stage = (int) ($state['stage'] ?? 0);
            $remaining = max(0, self::MAX_ATTEMPTS - $attempts);

            $payload = [
                'message'            => 'Email atau password yang Anda masukkan salah.',
                'remaining_attempts' => $remaining,
            ];

            if ($attempts >= self::MAX_ATTEMPTS) {
                $stage = min($stage + 1, count(self::COOLDOWN_STAGES));
                $cooldownSeconds = self::COOLDOWN_STAGES[$stage - 1];

                $nextState = [
                    'attempts'     => 0,
                    'stage'        => $stage,
                    'locked_until' => $now + $cooldownSeconds,
                ];

                $payload['retry_after'] = $cooldownSeconds;
                $payload['cooldown_stage'] = $stage;
            } else {
                $nextState = [
                    'attempts'     => $attempts,
                    'stage'        => $stage,
                    'locked_until' => null,
                ];
            }

            Cache::put($stateKey, $nextState, self::STATE_TTL_SECONDS);

            return response()->json($payload, 401);
        }

        Cache::forget($stateKey);

        $user      = Auth::guard('web')->user();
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

    public function changePassword(Request $request): JsonResponse
    {
        $request->validate([
            'current_password' => 'required|string|current_password',
            'new_password'     => 'required|string|min:8|confirmed|different:current_password',
        ], [
            'current_password.required'         => 'Password saat ini wajib diisi.',
            'current_password.current_password' => 'Password saat ini tidak sesuai.',
            'new_password.required'             => 'Password baru wajib diisi.',
            'new_password.min'                  => 'Password baru minimal 8 karakter.',
            'new_password.confirmed'            => 'Konfirmasi password baru tidak cocok.',
            'new_password.different'            => 'Password baru harus berbeda dengan password saat ini.',
        ]);

        $user = $request->user();
        $user->password = $request->input('new_password');
        $user->save();

        // Cabut token lain agar sesi perangkat lain keluar, pertahankan sesi aktif saat ini
        $currentToken = $user->currentAccessToken();
        if ($currentToken && isset($currentToken->id)) {
            $user->tokens()->where('id', '!=', $currentToken->id)->delete();
        }

        return response()->json([
            'message' => 'Password admin berhasil diperbarui.',
        ]);
    }

    private function stateKey(string $email, string $ip): string
    {
        return 'admin-login:state:' . sha1(strtolower(trim($email)) . '|' . $ip);
    }

    private function formatDuration(int $seconds): string
    {
        if ($seconds >= 3600) {
            $hours = intdiv($seconds, 3600);
            $minutes = intdiv($seconds % 3600, 60);

            return $minutes > 0 ? "{$hours} jam {$minutes} menit" : "{$hours} jam";
        }

        if ($seconds >= 60) {
            $minutes = intdiv($seconds, 60);
            $remSeconds = $seconds % 60;

            return $remSeconds > 0 ? "{$minutes} menit {$remSeconds} detik" : "{$minutes} menit";
        }

        return "{$seconds} detik";
    }
}
