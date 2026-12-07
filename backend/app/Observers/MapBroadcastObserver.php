<?php

namespace App\Observers;

use App\Events\MapDataUpdated;
use App\Models\FacilityCategory;
use App\Models\HealthFacility;
use App\Models\RoadReport;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Log;

class MapBroadcastObserver
{
    public function created(Model $model): void
    {
        $this->notify($model, 'created');
    }

    public function updated(Model $model): void
    {
        $this->notify($model, 'updated');
    }

    public function deleted(Model $model): void
    {
        $this->notify($model, 'deleted');
    }

    private function notify(Model $model, string $action): void
    {
        $entity = match ($model::class) {
            HealthFacility::class   => 'faskes',
            FacilityCategory::class => 'category',
            RoadReport::class       => 'road_report',
            default                 => null,
        };

        if (!$entity) {
            return;
        }

        // Jangan gagalkan transaksi database/API jika server Reverb lokal sedang tidak aktif
        try {
            MapDataUpdated::dispatch($entity, $action);
        } catch (\Throwable $e) {
            Log::warning("Broadcast Reverb gagal ({$entity}.{$action}): {$e->getMessage()}");
        }
    }
}
