<?php

namespace Database\Seeders;

use App\Models\FacilityCategory;
use Illuminate\Database\Seeder;

class FacilityCategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            [
                'name'        => 'Apotek',
                'slug'        => 'apotek',
                'icon_marker' => 'icon-apotek.png',
            ],
            [
                'name'        => 'Klinik / Balai Pengobatan',
                'slug'        => 'klinik-balai-pengobatan',
                'icon_marker' => 'icon-klinik.png',
            ],
            [
                'name'        => 'Praktik Mandiri',
                'slug'        => 'praktik-mandiri',
                'icon_marker' => 'icon-praktik.png',
            ],
            [
                'name'        => 'Puskesmas Pembantu',
                'slug'        => 'puskesmas-pembantu',
                'icon_marker' => 'icon-pustu.png',
            ],
        ];

        foreach ($categories as $cat) {
            FacilityCategory::updateOrCreate(
                ['slug' => $cat['slug']],
                $cat
            );
        }

        $this->command->info('Facility categories seeded successfully.');
    }
}
