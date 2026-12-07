<?php

namespace Tests\Feature;

use App\Events\MapDataUpdated;
use App\Models\BlockedDevice;
use App\Models\FacilityCategory;
use App\Models\HealthFacility;
use App\Models\RoadReport;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PetaFaskesApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
        RateLimiter::clear('admin-login:admin@desabondo.id|127.0.0.1');
        RateLimiter::clear('admin-login:wrong@desabondo.id|127.0.0.1');
        RateLimiter::clear('road-report-device:DEV-TEST-001');
        RateLimiter::clear('road-report-ip:127.0.0.1');
    }

    /**
     * 1. Public Categories Endpoint
     */
    public function test_can_list_categories(): void
    {
        $response = $this->getJson('/api/v1/categories');

        $response->assertStatus(200)
                 ->assertJsonStructure([
                     'data' => [
                         '*' => ['id', 'name', 'slug', 'icon_marker'],
                     ],
                 ]);
    }

    /**
     * 2. Public Facilities Map Resource (Optimized lightweight payload)
     */
    public function test_can_list_facilities_map_resource(): void
    {
        $response = $this->getJson('/api/v1/faskes');

        $response->assertStatus(200)
                 ->assertJsonStructure([
                     'data' => [
                         '*' => [
                             'id',
                             'name',
                             'category' => ['id', 'name', 'slug', 'icon_marker'],
                             'latitude',
                             'longitude',
                             'operating_hours',
                             'is_open_24_hours',
                             'phone',
                             'photo_url',
                         ],
                     ],
                 ]);

        // Pastikan field detail berat TIDAK ada di MapResource
        $firstItem = $response->json('data.0');
        $this->assertArrayNotHasKey('description', $firstItem);
        $this->assertArrayNotHasKey('services', $firstItem);
        $this->assertArrayNotHasKey('address', $firstItem);
    }

    /**
     * 3. Filter Facilities by Category and Search
     */
    public function test_can_filter_and_search_facilities(): void
    {
        $category = FacilityCategory::where('slug', 'apotek')->firstOrFail();

        $response = $this->getJson('/api/v1/faskes?category_id=' . $category->id . '&search=Medizone');

        $response->assertStatus(200);
        $data = $response->json('data');
        $this->assertNotEmpty($data);
        $this->assertEquals('Apotek Medizone', $data[0]['name']);
    }

    /**
     * 4. Facility Detail Resource
     */
    public function test_can_get_facility_detail(): void
    {
        $facility = HealthFacility::firstOrFail();

        $response = $this->getJson('/api/v1/faskes/' . $facility->id);

        $response->assertStatus(200)
                 ->assertJsonStructure([
                     'data' => [
                         'id',
                         'name',
                         'slug',
                         'category' => ['id', 'name', 'slug', 'icon_marker'],
                         'description',
                         'services',
                         'address',
                         'latitude',
                         'longitude',
                         'operating_hours',
                         'is_open_24_hours',
                         'phone',
                         'photo_url',
                         'is_active',
                         'updated_at',
                     ],
                 ]);

        $this->assertIsArray($response->json('data.services'));
    }

    /**
     * 5. Road Reports - Missing X-Device-ID should return 400
     */
    public function test_road_report_fails_without_device_id_header(): void
    {
        $response = $this->postJson('/api/v1/road-reports', [
            'description' => 'Jalan berlubang besar',
            'severity'    => 'berat',
            'latitude'    => -6.4850,
            'longitude'   => 110.7050,
        ]);

        $response->assertStatus(400)
                 ->assertJson(['message' => 'Header X-Device-ID wajib disertakan.']);
    }

    /**
     * 6. Road Reports - Blocked Device should return 403
     */
    public function test_road_report_fails_if_device_is_blocked(): void
    {
        BlockedDevice::firstOrCreate([
            'device_id' => 'DEV-BLOCKED-999',
            'reason'    => 'Spamming testing',
        ]);

        $response = $this->withHeader('X-Device-ID', 'DEV-BLOCKED-999')
                         ->postJson('/api/v1/road-reports', [
                             'description' => 'Jalan rusak',
                             'severity'    => 'ringan',
                             'latitude'    => -6.4850,
                             'longitude'   => 110.7050,
                         ]);

        $response->assertStatus(403)
                 ->assertJson(['message' => 'Perangkat Anda telah diblokir dari layanan ini.']);
    }

    /**
     * 7. Road Reports - Geofencing outside Desa Bondo should return 422
     */
    public function test_road_report_fails_outside_desa_bondo_geofence(): void
    {
        Storage::fake('public');

        $file = UploadedFile::fake()->image('road.jpg', 600, 400);

        // Koordinat Kota Semarang (jauh di luar Desa Bondo)
        $response = $this->withHeader('X-Device-ID', 'DEV-TEST-001')
                         ->postJson('/api/v1/road-reports', [
                             'description' => 'Jalan aspal mengelupas',
                             'severity'    => 'sedang',
                             'latitude'    => -6.9932,
                             'longitude'   => 110.4203,
                             'photo'       => $file,
                         ]);

        $response->assertStatus(422)
                 ->assertJsonValidationErrors(['latitude', 'longitude']);
    }

    /**
     * 8. Road Reports - Successful Submission
     */
    public function test_can_submit_valid_road_report(): void
    {
        Storage::fake('public');

        $file = UploadedFile::fake()->image('road_bondo.jpg', 800, 600);

        $response = $this->withHeader('X-Device-ID', 'DEV-TEST-001')
                         ->postJson('/api/v1/road-reports', [
                             'reporter_name'  => 'Ahmad Bondo',
                             'reporter_phone' => '081234567890',
                             'description'    => 'Jalan berlubang cukup dalam dekat pantai',
                             'severity'       => 'berat',
                             'latitude'       => -6.4865,
                             'longitude'      => 110.7065,
                             'photo'          => $file,
                         ]);

        $response->assertStatus(201)
                 ->assertJsonPath('data.status', 'pending')
                 ->assertJsonPath('data.reporter_name', 'Ahmad Bondo');

        $this->assertDatabaseHas('road_reports', [
            'device_id'     => 'DEV-TEST-001',
            'severity'      => 'berat',
            'status'        => 'pending',
            'reporter_name' => 'Ahmad Bondo',
        ]);
    }

    /**
     * 9. Public Road Reports Endpoint only returns 'verified' reports
     */
    public function test_public_road_reports_only_returns_verified(): void
    {
        // Pastikan ada satu yang verified
        RoadReport::create([
            'device_id'     => 'DEV-TEST-001',
            'ip_address'    => '127.0.0.1',
            'description'   => 'Laporan terverifikasi',
            'severity'      => 'sedang',
            'latitude'      => -6.4850,
            'longitude'     => 110.7050,
            'photo_path'    => 'photos/road-reports/dummy.jpg',
            'status'        => 'verified',
        ]);

        $response = $this->getJson('/api/v1/road-reports');

        $response->assertStatus(200);
        $data = $response->json('data');

        foreach ($data as $item) {
            $this->assertEquals('verified', $item['status']);
        }
    }

    /**
     * 10. Admin Authentication - Invalid Credentials & Brute Force Rate Limiting
     */
    public function test_admin_login_rate_limiting_and_auth(): void
    {
        $rateLimitKey = 'admin-login:wrong@desabondo.id|127.0.0.1';
        RateLimiter::clear($rateLimitKey);

        // 5x percobaan salah
        for ($i = 0; $i < 5; $i++) {
            $response = $this->postJson('/api/v1/admin/login', [
                'email'    => 'wrong@desabondo.id',
                'password' => 'WrongPassword',
            ]);
            $response->assertStatus(401);
        }

        // Percobaan ke-6 harus ditolak 429 Too Many Requests
        $response = $this->postJson('/api/v1/admin/login', [
            'email'    => 'wrong@desabondo.id',
            'password' => 'WrongPassword',
        ]);
        $response->assertStatus(429);
    }

    /**
     * 11. Admin Login Success with Bearer Token
     */
    public function test_admin_can_login_and_logout(): void
    {
        $response = $this->postJson('/api/v1/admin/login', [
            'email'    => 'admin@desabondo.id',
            'password' => 'Admin@Bondo2026',
        ]);

        $response->assertStatus(200)
                 ->assertJsonStructure([
                     'token',
                     'expires_at',
                     'user' => ['id', 'name', 'email'],
                 ]);

        $token = $response->json('token');

        // Logout
        $logoutResponse = $this->withToken($token)->postJson('/api/v1/admin/logout');
        $logoutResponse->assertStatus(200)
                       ->assertJson(['message' => 'Berhasil logout.']);
    }

    /**
     * 12. Admin Protected CRUD Facility & Road Report Moderation
     */
    public function test_admin_protected_facility_crud_and_report_moderation(): void
    {
        $admin = User::where('email', 'admin@desabondo.id')->firstOrFail();
        $token = $admin->createToken('test-token')->plainTextToken;

        $category = FacilityCategory::firstOrFail();

        // Admin Create Faskes
        $createResponse = $this->withToken($token)->postJson('/api/v1/admin/faskes', [
            'category_id'      => $category->id,
            'name'             => 'Poskesdes Bondo Krajan',
            'description'      => 'Pos Kesehatan Desa melayani warga dusun krajan',
            'services'         => ['Timbang Balita', 'Imunisasi', 'Konsultasi Bidan'],
            'address'          => 'Dusun Krajan, Desa Bondo, Jepara',
            'latitude'         => -6.4880,
            'longitude'        => 110.7070,
            'operating_hours'  => 'Senin - Kamis: 08.00 - 12.00 WIB',
            'is_open_24_hours' => false,
        ]);

        $createResponse->assertStatus(201);
        $facilityId = $createResponse->json('data.id');

        // Admin Update Faskes
        $updateResponse = $this->withToken($token)->postJson('/api/v1/admin/faskes/' . $facilityId, [
            '_method' => 'PUT',
            'name'    => 'Poskesdes Bondo Krajan Update',
        ]);
        $updateResponse->assertStatus(200);

        // Admin Update Status Road Report
        $report = RoadReport::firstOrCreate([
            'device_id'     => 'DEV-TEST-ADMIN',
            'ip_address'    => '127.0.0.1',
            'description'   => 'Laporan untuk moderasi',
            'severity'      => 'sedang',
            'latitude'      => -6.4860,
            'longitude'     => 110.7040,
            'photo_path'    => 'photos/road-reports/sample.jpg',
            'status'        => 'pending',
        ]);

        $patchResponse = $this->withToken($token)->patchJson('/api/v1/admin/road-reports/' . $report->id . '/status', [
            'status'     => 'verified',
            'admin_note' => 'Sudah dicek oleh perangkat desa RT 03',
        ]);

        $patchResponse->assertStatus(200)
                      ->assertJsonPath('data.status', 'verified')
                      ->assertJsonPath('data.admin_note', 'Sudah dicek oleh perangkat desa RT 03');

        // Admin Blacklist Device
        $blockResponse = $this->withToken($token)->postJson('/api/v1/admin/blocked-devices', [
            'device_id' => 'DEV-SPAMMER-123',
            'reason'    => 'Mengirim laporan palsu berkali-kali',
        ]);
        $blockResponse->assertStatus(201);

        // Admin Unblock Device
        $unblockResponse = $this->withToken($token)->deleteJson('/api/v1/admin/blocked-devices/DEV-SPAMMER-123');
        $unblockResponse->assertStatus(204);

        // Admin Delete Faskes
        $deleteResponse = $this->withToken($token)->deleteJson('/api/v1/admin/faskes/' . $facilityId);
        $deleteResponse->assertStatus(204);
    }

    /**
     * 13. Road Report upload respects configured MEDIA_DISK (e.g. s3 / Supabase Storage)
     */
    public function test_road_report_uses_configured_media_disk_s3(): void
    {
        Storage::fake('s3');
        config(['filesystems.media_disk' => 's3']);

        $file = UploadedFile::fake()->image('road_s3.jpg', 800, 600);

        $response = $this->withHeader('X-Device-ID', 'DEV-TEST-S3')
                         ->postJson('/api/v1/road-reports', [
                             'reporter_name' => 'Warga Uji S3',
                             'description'   => 'Uji penyimpanan ke disk s3',
                             'severity'      => 'ringan',
                             'latitude'      => -6.4865,
                             'longitude'     => 110.7065,
                             'photo'         => $file,
                         ]);

        $response->assertStatus(201);

        $report = RoadReport::where('device_id', 'DEV-TEST-S3')->firstOrFail();
        Storage::disk('s3')->assertExists($report->photo_path);
        $this->assertNotEmpty($response->json('data.photo_url'));
    }

    /**
     * 14. Admin Protected CRUD Facility Categories
     */
    public function test_admin_can_crud_facility_categories_and_cannot_delete_used_category(): void
    {
        $admin = User::where('email', 'admin@desabondo.id')->firstOrFail();
        $token = $admin->createToken('test-token')->plainTextToken;

        // Unauthenticated should fail
        $this->getJson('/api/v1/admin/categories')->assertStatus(401);

        // List with facilities_count
        $listResponse = $this->withToken($token)->getJson('/api/v1/admin/categories');
        $listResponse->assertStatus(200)
                     ->assertJsonStructure([
                         'data' => [
                             '*' => ['id', 'name', 'slug', 'icon_marker', 'facilities_count'],
                         ],
                     ]);

        // Create
        $createResponse = $this->withToken($token)->postJson('/api/v1/admin/categories', [
            'name'        => 'Posyandu Lansia',
            'icon_marker' => 'icon-posyandu.png',
        ]);
        $createResponse->assertStatus(201)
                       ->assertJsonPath('data.slug', 'posyandu-lansia')
                       ->assertJsonPath('data.facilities_count', 0);

        $categoryId = $createResponse->json('data.id');

        // Duplicate slug rejected
        $this->withToken($token)->postJson('/api/v1/admin/categories', [
            'name' => 'Posyandu Lansia',
        ])->assertStatus(422);

        // Update
        $updateResponse = $this->withToken($token)->putJson('/api/v1/admin/categories/' . $categoryId, [
            'name'        => 'Posyandu Terpadu',
            'slug'        => 'posyandu-terpadu',
            'icon_marker' => 'icon-terpadu.png',
        ]);
        $updateResponse->assertStatus(200)
                       ->assertJsonPath('data.name', 'Posyandu Terpadu')
                       ->assertJsonPath('data.slug', 'posyandu-terpadu');

        // Delete unused succeeds
        $this->withToken($token)->deleteJson('/api/v1/admin/categories/' . $categoryId)
             ->assertStatus(204);

        // Delete category that still has facilities should fail with 422
        $usedCategory = FacilityCategory::has('facilities')->firstOrFail();
        $this->withToken($token)->deleteJson('/api/v1/admin/categories/' . $usedCategory->id)
             ->assertStatus(422);
    }

    /**
     * 15. Model Observer dispatches MapDataUpdated broadcast event on create/update/delete
     */
    public function test_map_data_updated_event_is_dispatched_on_model_changes(): void
    {
        Event::fake([MapDataUpdated::class]);

        $category = FacilityCategory::create([
            'name'        => 'Lab Kesehatan',
            'slug'        => 'lab-kesehatan',
            'icon_marker' => 'icon-lab.png',
        ]);

        Event::assertDispatched(MapDataUpdated::class, function (MapDataUpdated $event) {
            return $event->entity === 'category' && $event->action === 'created';
        });

        $category->update(['name' => 'Lab Kesehatan Bondo']);

        Event::assertDispatched(MapDataUpdated::class, function (MapDataUpdated $event) {
            return $event->entity === 'category' && $event->action === 'updated';
        });

        $category->delete();

        Event::assertDispatched(MapDataUpdated::class, function (MapDataUpdated $event) {
            return $event->entity === 'category' && $event->action === 'deleted';
        });
    }
}
