<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreRoadReportRequest;
use App\Http\Resources\RoadReportResource;
use App\Models\RoadReport;
use App\Services\MediaStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class RoadReportController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $reports = RoadReport::where('status', 'verified')->latest()->get();

        return RoadReportResource::collection($reports);
    }

    public function store(StoreRoadReportRequest $request): JsonResponse
    {
        $photoPath = MediaStorageService::storePhoto($request->file('photo'), 'road-reports');

        $report = RoadReport::create([
            'device_id'      => $request->header('X-Device-ID'),
            'ip_address'     => $request->ip(),
            'reporter_name'  => $request->input('reporter_name'),
            'reporter_phone' => $request->input('reporter_phone'),
            'description'    => $request->input('description'),
            'severity'       => $request->input('severity'),
            'latitude'       => $request->input('latitude'),
            'longitude'      => $request->input('longitude'),
            'photo_path'     => $photoPath,
            'status'         => 'pending',
        ]);

        return (new RoadReportResource($report))
            ->response()
            ->setStatusCode(201);
    }
}
