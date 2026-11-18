<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class HealthFacility extends Model
{
    use HasFactory;

    protected $fillable = [
        'category_id',
        'name',
        'slug',
        'description',
        'services',
        'address',
        'latitude',
        'longitude',
        'operating_hours',
        'is_open_24_hours',
        'phone',
        'photo_path',
        'is_active',
    ];

    protected $casts = [
        'services'         => 'array',
        'is_open_24_hours' => 'boolean',
        'is_active'        => 'boolean',
        'latitude'         => 'float',
        'longitude'        => 'float',
    ];

    protected $appends = ['photo_url'];

    public function getPhotoUrlAttribute(): ?string
    {
        if (!$this->photo_path) {
            return null;
        }

        return Storage::disk('public')->url($this->photo_path);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(FacilityCategory::class, 'category_id');
    }
}
