<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateRoadReportStatusRequest;
use App\Http\Resources\RoadReportResource;
use App\Models\RoadReport;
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

        $reports = $query->paginate(20);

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
}
