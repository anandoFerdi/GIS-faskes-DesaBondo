<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class FacilityDetailResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'              => $this->id,
            'name'            => $this->name,
            'slug'            => $this->slug,
            'category'        => new CategoryResource($this->whenLoaded('category')),
            'description'     => $this->description,
            'services'        => $this->services ?? [],
            'address'         => $this->address,
            'latitude'        => $this->latitude,
            'longitude'       => $this->longitude,
            'operating_hours' => $this->operating_hours,
            'is_open_24_hours'=> $this->is_open_24_hours,
            'phone'           => $this->phone,
            'photo_url'       => $this->photo_url,
            'is_active'       => $this->is_active,
            'updated_at'      => $this->updated_at?->toISOString(),
        ];
    }
}
