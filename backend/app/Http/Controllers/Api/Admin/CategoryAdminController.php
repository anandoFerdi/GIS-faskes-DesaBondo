<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Models\FacilityCategory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;

class CategoryAdminController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $categories = FacilityCategory::withCount('facilities')
            ->orderBy('name')
            ->get();

        return CategoryResource::collection($categories);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name'        => 'required|string|max:100',
            'slug'        => 'nullable|string|max:100',
            'icon_marker' => 'nullable|string|max:255',
        ], [
            'name.required' => 'Nama kategori wajib diisi.',
            'name.max'      => 'Nama kategori maksimal 100 karakter.',
        ]);

        $slug = Str::slug(filled($validated['slug'] ?? null) ? $validated['slug'] : $validated['name']);
        if (empty($slug)) {
            return response()->json([
                'message' => 'Slug kategori tidak valid.',
                'errors'  => ['slug' => ['Slug kategori tidak valid.']],
            ], 422);
        }

        if (FacilityCategory::where('slug', $slug)->exists()) {
            return response()->json([
                'message' => 'Slug kategori sudah digunakan.',
                'errors'  => ['slug' => ['Slug kategori sudah digunakan.']],
            ], 422);
        }

        $category = FacilityCategory::create([
            'name'        => $validated['name'],
            'slug'        => $slug,
            'icon_marker' => $validated['icon_marker'] ?? null,
        ]);

        $category->loadCount('facilities');

        return (new CategoryResource($category))
            ->response()
            ->setStatusCode(201);
    }

    public function update(Request $request, int $id): JsonResponse|CategoryResource
    {
        $category = FacilityCategory::findOrFail($id);

        $validated = $request->validate([
            'name'        => 'required|string|max:100',
            'slug'        => 'nullable|string|max:100',
            'icon_marker' => 'nullable|string|max:255',
        ], [
            'name.required' => 'Nama kategori wajib diisi.',
            'name.max'      => 'Nama kategori maksimal 100 karakter.',
        ]);

        $slugInput = array_key_exists('slug', $validated) && filled($validated['slug'])
            ? $validated['slug']
            : ($request->has('slug') ? $validated['name'] : $category->slug);

        $slug = Str::slug($slugInput);
        if (empty($slug)) {
            return response()->json([
                'message' => 'Slug kategori tidak valid.',
                'errors'  => ['slug' => ['Slug kategori tidak valid.']],
            ], 422);
        }

        $exists = FacilityCategory::where('slug', $slug)
            ->where('id', '!=', $category->id)
            ->exists();

        if ($exists) {
            return response()->json([
                'message' => 'Slug kategori sudah digunakan.',
                'errors'  => ['slug' => ['Slug kategori sudah digunakan.']],
            ], 422);
        }

        $category->update([
            'name'        => $validated['name'],
            'slug'        => $slug,
            'icon_marker' => array_key_exists('icon_marker', $validated)
                ? $validated['icon_marker']
                : $category->icon_marker,
        ]);

        $category->loadCount('facilities');

        return new CategoryResource($category);
    }

    public function destroy(int $id): JsonResponse
    {
        $category = FacilityCategory::withCount('facilities')->findOrFail($id);

        // Cegah cascade delete yang dapat menghapus data faskes secara tidak sengaja
        if ($category->facilities_count > 0) {
            return response()->json([
                'message' => "Kategori tidak dapat dihapus karena masih digunakan oleh {$category->facilities_count} fasilitas kesehatan.",
            ], 422);
        }

        $category->delete();

        return response()->json(null, 204);
    }
}
