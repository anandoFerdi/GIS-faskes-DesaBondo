<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreFacilityRequest;
use App\Http\Requests\UpdateFacilityRequest;
use App\Http\Resources\FacilityDetailResource;
use App\Models\HealthFacility;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class FacilityAdminController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $facilities = HealthFacility::with('category')->latest()->get();

        return FacilityDetailResource::collection($facilities);
    }

    public function store(StoreFacilityRequest $request): JsonResponse
    {
        $data = $request->validated();

        if (empty($data['slug'])) {
            $data['slug'] = Str::slug($data['name']) . '-' . Str::random(4);
        }

        if ($request->hasFile('photo')) {
            $data['photo_path'] = $this->uploadAndCompressPhoto(
                $request->file('photo'),
                'health-facilities'
            );
        }

        unset($data['photo']);

        $facility = HealthFacility::create($data);
        $facility->load('category');

        return (new FacilityDetailResource($facility))
            ->response()
            ->setStatusCode(201);
    }

    public function update(UpdateFacilityRequest $request, int $id): FacilityDetailResource
    {
        $facility = HealthFacility::findOrFail($id);
        $data     = $request->validated();

        if (isset($data['name']) && empty($data['slug'])) {
            $data['slug'] = Str::slug($data['name']) . '-' . Str::random(4);
        }

        if ($request->hasFile('photo')) {
            if ($facility->photo_path) {
                Storage::disk('public')->delete($facility->photo_path);
            }

            $data['photo_path'] = $this->uploadAndCompressPhoto(
                $request->file('photo'),
                'health-facilities'
            );
        }

        unset($data['photo']);

        $facility->update($data);
        $facility->load('category');

        return new FacilityDetailResource($facility);
    }

    public function destroy(int $id): JsonResponse
    {
        $facility = HealthFacility::findOrFail($id);

        if ($facility->photo_path) {
            Storage::disk('public')->delete($facility->photo_path);
        }

        $facility->delete();

        return response()->json(null, 204);
    }

    private function uploadAndCompressPhoto(UploadedFile $file, string $subdir): string
    {
        $path = $file->store("photos/{$subdir}", 'public');

        try {
            $absolutePath = Storage::disk('public')->path($path);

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
            Log::warning('Image compression failed: ' . $e->getMessage());
        }

        return $path;
    }
}
