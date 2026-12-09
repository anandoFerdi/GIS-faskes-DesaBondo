<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RoadReportResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $isAdmin = $request->user() !== null;
        $isMyReports = $request->is('api/v1/road-reports/my');

        $data = [
            'id'            => $this->id,
            'reporter_name' => $this->reporter_name_display,
            'description'   => $this->description,
            'severity'      => $this->severity,
            'latitude'      => $this->latitude,
            'longitude'     => $this->longitude,
            'photo_url'     => $this->photo_url,
            'status'        => $this->status,
            'created_at'    => $this->created_at?->toISOString(),
        ];

        if ($isAdmin || $isMyReports) {
            $data['admin_note'] = $this->admin_note;
            $data['updated_at'] = $this->updated_at?->toISOString();
        }

        if ($isAdmin) {
            $data['device_id']      = $this->device_id;
            $data['ip_address']     = $this->ip_address;
            $data['reporter_phone'] = $this->reporter_phone;
        }

        return $data;
    }
}
