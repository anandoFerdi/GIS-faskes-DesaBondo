<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\BlockedDevice;
use App\Models\FacilityCategory;
use App\Models\HealthFacility;
use App\Models\RoadReport;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function stats(): JsonResponse
    {
        $activeFacilities = HealthFacility::where('is_active', true)->count();
        $inactiveFacilities = HealthFacility::where('is_active', false)->count();

        $reportCounts = RoadReport::query()
            ->selectRaw('status, COUNT(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $pending = (int) ($reportCounts['pending'] ?? 0);
        $verified = (int) ($reportCounts['verified'] ?? 0);
        $repaired = (int) ($reportCounts['repaired'] ?? 0);
        $rejected = (int) ($reportCounts['rejected'] ?? 0);

        return response()->json([
            'data' => [
                'facilities' => [
                    'total'    => $activeFacilities + $inactiveFacilities,
                    'active'   => $activeFacilities,
                    'inactive' => $inactiveFacilities,
                ],
                'categories' => [
                    'total' => FacilityCategory::count(),
                ],
                'road_reports' => [
                    'total'    => $pending + $verified + $repaired + $rejected,
                    'pending'  => $pending,
                    'verified' => $verified,
                    'repaired' => $repaired,
                    'rejected' => $rejected,
                ],
                'blocked_devices' => [
                    'total' => BlockedDevice::count(),
                ],
            ],
        ]);
    }
}
