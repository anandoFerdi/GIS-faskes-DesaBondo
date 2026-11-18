<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\BlockedDevice;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BlockedDeviceController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'device_id' => 'required|string|max:100',
            'reason'    => 'nullable|string|max:255',
        ]);

        $blocked = BlockedDevice::updateOrCreate(
            ['device_id' => $request->input('device_id')],
            ['reason'    => $request->input('reason')]
        );

        return response()->json([
            'message'    => 'Perangkat berhasil diblokir.',
            'device_id'  => $blocked->device_id,
            'reason'     => $blocked->reason,
            'created_at' => $blocked->created_at?->toISOString(),
        ], 201);
    }

    public function destroy(string $deviceId): JsonResponse
    {
        $blocked = BlockedDevice::where('device_id', $deviceId)->firstOrFail();
        $blocked->delete();

        return response()->json(null, 204);
    }
}
