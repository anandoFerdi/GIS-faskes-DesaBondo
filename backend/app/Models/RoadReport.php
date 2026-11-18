<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class RoadReport extends Model
{
    use HasFactory;

    protected $fillable = [
        'device_id',
        'ip_address',
        'reporter_name',
        'reporter_phone',
        'description',
        'severity',
        'latitude',
        'longitude',
        'photo_path',
        'status',
        'admin_note',
    ];

    protected $casts = [
        'latitude'  => 'float',
        'longitude' => 'float',
    ];

    protected $appends = ['photo_url', 'reporter_name_display'];

    public function getPhotoUrlAttribute(): ?string
    {
        if (!$this->photo_path) {
            return null;
        }

        return Storage::disk('public')->url($this->photo_path);
    }

    public function getReporterNameDisplayAttribute(): string
    {
        return $this->reporter_name ?: 'Warga Desa Bondo';
    }
}
