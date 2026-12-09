<?php

namespace App\Providers;

use App\Models\FacilityCategory;
use App\Models\HealthFacility;
use App\Models\RoadReport;
use App\Observers\MapBroadcastObserver;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        if ($this->app->environment('production')) {
            URL::forceScheme('https');
        }

        HealthFacility::observe(MapBroadcastObserver::class);
        FacilityCategory::observe(MapBroadcastObserver::class);
        RoadReport::observe(MapBroadcastObserver::class);
    }
}
