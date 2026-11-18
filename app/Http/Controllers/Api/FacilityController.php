<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\FacilityDetailResource;
use App\Http\Resources\FacilityMapResource;
use App\Models\HealthFacility;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class FacilityController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = HealthFacility::with('category')->where('is_active', true);

        if ($request->filled('category_id')) {
            $query->where('category_id', $request->integer('category_id'));
        }

        if ($request->filled('search')) {
            $search = '%' . $request->string('search') . '%';
            $query->where('name', 'LIKE', $search);
        }

        $facilities = $query->get();

        return FacilityMapResource::collection($facilities);
    }

    public function show(int $id): FacilityDetailResource
    {
        $facility = HealthFacility::with('category')->findOrFail($id);

        return new FacilityDetailResource($facility);
    }
}
