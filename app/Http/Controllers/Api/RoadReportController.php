<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreRoadReportRequest;
use App\Http\Resources\RoadReportResource;
use App\Models\RoadReport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Storage;

class RoadReportController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $reports = RoadReport::where('status', 'verified')->latest()->get();

        return RoadReportResource::collection($reports);
    }

    public function store(StoreRoadReportRequest $request): JsonResponse
    {
        // Upload foto
        $photoPath = $request->file('photo')->store('photos/road-reports', 'public');

        // Kompresi gambar (dilakukan via Intervention Image jika tersedia)
        $this->compressImage(Storage::disk('public')->path($photoPath));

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

    private function compressImage(string $absolutePath): void
    {
        try {
            if (class_exists(\Intervention\Image\ImageManager::class)) {
                $manager = \Intervention\Image\ImageManager::gd();
                $image = $manager->read($absolutePath);

                if ($image->width() > 1200) {
                    $image->scale(width: 1200);
                }

                $image->save($absolutePath);
            } elseif (class_exists(\Intervention\Image\Laravel\Facades\Image::class)) {
                $image = \Intervention\Image\Laravel\Facades\Image::read($absolutePath);

                if ($image->width() > 1200) {
                    $image->scale(width: 1200);
                }

                $image->save($absolutePath);
            }
        } catch (\Throwable $e) {
            // Jangan gagalkan upload jika kompresi gagal
            \Illuminate\Support\Facades\Log::warning('Image compression failed: ' . $e->getMessage());
        }
    }
}
