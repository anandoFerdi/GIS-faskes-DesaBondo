<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class FacilityMapResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'              => $this->id,
            'name'            => $this->name,
            'category'        => [
                'id'          => $this->category->id,
                'name'        => $this->category->name,
                'slug'        => $this->category->slug,
                'icon_marker' => $this->category->icon_marker,
            ],
            'latitude'        => $this->latitude,
            'longitude'       => $this->longitude,
            'operating_hours' => $this->operating_hours,
            'is_open_24_hours'=> $this->is_open_24_hours,
            'phone'           => $this->phone,
            'photo_url'       => $this->photo_url,
        ];
    }
}
