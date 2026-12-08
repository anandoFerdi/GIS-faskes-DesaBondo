<?php

namespace Database\Seeders;

use App\Models\FacilityCategory;
use App\Models\HealthFacility;
use Illuminate\Database\Seeder;

class HealthFacilitySeeder extends Seeder
{
    public function run(): void
    {
        $apotek = FacilityCategory::where('slug', 'apotek')->first();
        $klinik = FacilityCategory::where('slug', 'klinik-balai-pengobatan')->first();

        if (!$apotek || !$klinik) {
            $this->command->error('Categories must be seeded first.');
            return;
        }

        $facilities = [
            [
                'category_id'      => $apotek->id,
                'name'             => 'Apotek Medizone',
                'slug'             => 'apotek-medizone',
                'description'      => 'Apotek Medizone melayani penjualan berbagai jenis obat resep dokter, obat bebas, vitamin, serta alat kesehatan dasar dengan harga terjangkau untuk warga Desa Bondo dan sekitarnya.',
                'services'         => ['Penjualan Obat Resep', 'Obat Bebas & OTC', 'Konsultasi Obat', 'Vitamin & Suplemen'],
                'address'          => 'Jl. Raya Bangsri No. 12, RT 02 / RW 01, Desa Bondo, Kec. Bangsri, Kab. Jepara',
                'latitude'         => -6.485449387865715,
                'longitude'        => 110.72959104819927,
                'operating_hours'  => 'Senin - Sabtu: 08.00 - 21.00 WIB',
                'is_open_24_hours' => false,
                'phone'            => '0291-771234',
                'is_active'        => true,
            ],
            [
                'category_id'      => $apotek->id,
                'name'             => 'Apotek Mitra Kasih',
                'slug'             => 'apotek-mitra-kasih',
                'description'      => 'Apotek Mitra Kasih hadir sebagai solusi kesehatan masyarakat Desa Bondo dengan pelayanan ramah, ketersediaan obat lengkap, serta layanan cek tensi dan gula darah gratis.',
                'services'         => ['Penjualan Obat Resep', 'Obat Bebas', 'Alat Medis Ringan', 'Cek Gula Darah & Kolesterol', 'Konsultasi Apoteker'],
                'address'          => 'Jl. Pemuda No. 45, RT 04 / RW 02, Desa Bondo, Kec. Bangsri, Kab. Jepara',
                'latitude'         => -6.484458187063418,
                'longitude'        => 110.7182127800592,
                'operating_hours'  => 'Senin - Minggu: 07.00 - 22.00 WIB',
                'is_open_24_hours' => false,
                'phone'            => '0291-771456',
                'is_active'        => true,
            ],
            [
                'category_id'      => $apotek->id,
                'name'             => 'Apotek Wafa Jepara',
                'slug'             => 'apotek-wafa-jepara',
                'description'      => 'Apotek Wafa menyediakan aneka obat generik dan paten, obat tradisional berizin BPOM, perlengkapan bayi dan ibu hamil, serta susu formula.',
                'services'         => ['Obat Generik & Paten', 'Obat Herbal Terstandar', 'Perlengkapan Ibu & Anak', 'Konsultasi Kesehatan Ringan'],
                'address'          => 'Jl. Diponegoro No. 8, RT 01 / RW 03, Desa Bondo, Kec. Bangsri, Kab. Jepara',
                'latitude'         => -6.479702248380782,
                'longitude'        => 110.72632597887821,
                'operating_hours'  => 'Senin - Sabtu: 08.00 - 20.00 WIB',
                'is_open_24_hours' => false,
                'phone'            => '0291-771789',
                'is_active'        => true,
            ],
            [
                'category_id'      => $klinik->id,
                'name'             => 'Balai Pengobatan dan Khitan ANUGRAH',
                'slug'             => 'balai-pengobatan-dan-khitan-anugrah',
                'description'      => 'Balai Pengobatan dan Khitan ANUGRAH merupakan fasilitas pelayanan kesehatan primer dengan dokter dan tenaga perawat profesional, melayani rawat jalan umum, tindakan gawat darurat ringan, serta spesialisasi khitan / sirkumsisi modern minim nyeri.',
                'services'         => [
                    'Pemeriksaan Umum Dokter',
                    'Khitan Modern / Sirkumsisi Anak & Dewasa',
                    'Tindakan Gawat Darurat Ringan',
                    'Perawatan Luka Jahitan & Diabetes',
                    'Laboratorium Sederhana (Gula Darah, Asam Urat, Kolesterol)',
                    'Imunisasi Balita'
                ],
                'address'          => 'Jl. Gotong Royong No. 23, RT 03 / RW 02, Desa Bondo, Kec. Bangsri, Kab. Jepara',
                'latitude'         => -6.496905924766532,
                'longitude'        => 110.72783075770964,
                'operating_hours'  => 'Senin - Jumat: 08.00 - 17.00 WIB | Sabtu: 08.00 - 13.00 WIB (Layanan Khitan 24 Jam dengan Perjanjian)',
                'is_open_24_hours' => false,
                'phone'            => '0291-772100',
                'is_active'        => true,
            ],
        ];

        foreach ($facilities as $facility) {
            HealthFacility::updateOrCreate(
                ['slug' => $facility['slug']],
                $facility
            );
        }

        $this->command->info('4 health facilities in Desa Bondo seeded successfully.');
    }
}
