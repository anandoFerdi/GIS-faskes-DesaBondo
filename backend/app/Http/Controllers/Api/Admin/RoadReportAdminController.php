<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateRoadReportStatusRequest;
use App\Http\Resources\RoadReportResource;
use App\Models\RoadReport;
use App\Services\MediaStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class RoadReportAdminController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = RoadReport::query()->latest();

        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }

        $perPage = min(50, max(1, $request->integer('per_page', 20)));
        $reports = $query->paginate($perPage);

        return RoadReportResource::collection($reports);
    }

    public function updateStatus(UpdateRoadReportStatusRequest $request, int $id): RoadReportResource
    {
        $report = RoadReport::findOrFail($id);

        $report->update([
            'status'     => $request->input('status'),
            'admin_note' => $request->input('admin_note'),
        ]);

        return new RoadReportResource($report);
    }

    public function destroy(int $id): JsonResponse
    {
        $report = RoadReport::findOrFail($id);

        MediaStorageService::delete($report->photo_path);

        $report->delete();

        return response()->json(null, 204);
    }
}
