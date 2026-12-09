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
use Illuminate\Support\Facades\Cache;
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
        Cache::forget('admin-login:state:' . sha1('admin@desabondo.id|127.0.0.1'));
        Cache::forget('admin-login:state:' . sha1('wrong@desabondo.id|127.0.0.1'));
        RateLimiter::clear('road-report-device:DEV-TEST-001');
        RateLimiter::clear('road-report-device:DEV-NORTH-001');
        RateLimiter::clear('road-report-device:DEV-NORTH-002');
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

    /**
     * 16. Admin Login Progressive Cooldown (1m -> 5m -> 15m -> 30m -> 1h) and reset on success
     */
    public function test_admin_login_progressive_cooldown_escalates_and_resets_on_success(): void
    {
        $email = 'admin@desabondo.id';
        $expectedCooldowns = [
            1 => 60,
            2 => 300,
            3 => 900,
            4 => 1800,
            5 => 3600,
            6 => 3600, // capped at 1 hour
        ];

        foreach ($expectedCooldowns as $stage => $seconds) {
            for ($i = 0; $i < 5; $i++) {
                $failRes = $this->postJson('/api/v1/admin/login', [
                    'email'    => $email,
                    'password' => 'WrongPassword',
                ]);
                $failRes->assertStatus(401)
                        ->assertJsonPath('remaining_attempts', 4 - $i);
            }

            $blockedRes = $this->postJson('/api/v1/admin/login', [
                'email'    => $email,
                'password' => 'WrongPassword',
            ]);

            $blockedRes->assertStatus(429)
                       ->assertJsonPath('cooldown_stage', min($stage, 5));

            $retryAfter = $blockedRes->json('retry_after');
            $this->assertGreaterThan($seconds - 5, $retryAfter);
            $this->assertLessThanOrEqual($seconds, $retryAfter);

            // Fast-forward past current cooldown
            $this->travel($seconds + 1)->seconds();
        }

        // Login with valid credentials resets the progressive cooldown stage
        $this->postJson('/api/v1/admin/login', [
            'email'    => $email,
            'password' => 'Admin@Bondo2026',
        ])->assertStatus(200);

        // Next 5 failures should start back at stage 1 (60s)
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/v1/admin/login', [
                'email'    => $email,
                'password' => 'WrongPassword',
            ])->assertStatus(401);
        }

        $resetCheck = $this->postJson('/api/v1/admin/login', [
            'email'    => $email,
            'password' => 'WrongPassword',
        ]);
        $resetCheck->assertStatus(429)
                   ->assertJsonPath('cooldown_stage', 1);
        $this->assertLessThanOrEqual(60, $resetCheck->json('retry_after'));
    }

    /**
     * 17. Admin can list blocked devices and unblock them
     */
    public function test_admin_can_list_and_unblock_blocked_devices(): void
    {
        // Unauthenticated should fail
        $this->getJson('/api/v1/admin/blocked-devices')->assertStatus(401);

        $admin = User::where('email', 'admin@desabondo.id')->firstOrFail();
        $token = $admin->createToken('test-token')->plainTextToken;

        BlockedDevice::create([
            'device_id' => 'DEV-SPAM-001',
            'reason'    => 'Foto tidak sesuai',
        ]);
        BlockedDevice::create([
            'device_id' => 'DEV-SPAM-002',
            'reason'    => 'Spam berulang',
        ]);

        $listResponse = $this->withToken($token)->getJson('/api/v1/admin/blocked-devices');
        $listResponse->assertStatus(200)
                     ->assertJsonCount(2, 'data')
                     ->assertJsonStructure([
                         'data' => [
                             '*' => ['id', 'device_id', 'reason', 'created_at'],
                         ],
                     ]);

        // Unblock one device
        $this->withToken($token)->deleteJson('/api/v1/admin/blocked-devices/DEV-SPAM-001')
             ->assertStatus(204);

        // Listing should now only contain 1 device
        $afterUnblock = $this->withToken($token)->getJson('/api/v1/admin/blocked-devices');
        $afterUnblock->assertStatus(200)
                     ->assertJsonCount(1, 'data')
                     ->assertJsonPath('data.0.device_id', 'DEV-SPAM-002');
    }

    /**
     * 18. Geofencing accepts northern Desa Bondo boundary (-6.4437) and rejects outside (-6.4300)
     */
    public function test_geofencing_accepts_updated_northern_bondo_boundary(): void
    {
        Storage::fake('public');
        $admin = User::where('email', 'admin@desabondo.id')->firstOrFail();
        $token = $admin->createToken('test-token')->plainTextToken;
        $category = FacilityCategory::firstOrFail();

        // Facility at -6.4437 should succeed
        $this->withToken($token)->postJson('/api/v1/admin/faskes', [
            'category_id'     => $category->id,
            'name'            => 'Pustu Bondo Utara',
            'description'     => 'Layanan kesehatan wilayah utara Desa Bondo',
            'address'         => 'Pesisir Utara Desa Bondo',
            'latitude'        => -6.4437,
            'longitude'       => 110.7200,
            'operating_hours' => '08.00 - 14.00 WIB',
        ])->assertStatus(201);

        // Road report at -6.4437 should succeed
        $file = UploadedFile::fake()->image('north.jpg', 400, 300);
        $this->withHeader('X-Device-ID', 'DEV-NORTH-001')
             ->postJson('/api/v1/road-reports', [
                 'description' => 'Jalan rusak dekat pantai utara Bondo',
                 'severity'    => 'sedang',
                 'latitude'    => -6.4437,
                 'longitude'   => 110.7200,
                 'photo'       => $file,
             ])->assertStatus(201);

        // Outside north (-6.4300) still rejected
        $file2 = UploadedFile::fake()->image('outside.jpg', 400, 300);
        $this->withHeader('X-Device-ID', 'DEV-NORTH-002')
             ->postJson('/api/v1/road-reports', [
                 'description' => 'Di luar batas utara',
                 'severity'    => 'ringan',
                 'latitude'    => -6.4300,
                 'longitude'   => 110.7200,
                 'photo'       => $file2,
             ])->assertStatus(422)->assertJsonValidationErrors(['latitude']);
    }

    /**
     * 19. Updating facility with empty phone and empty services resets them
     */
    public function test_admin_can_clear_phone_and_services_when_updating_facility(): void
    {
        $admin = User::where('email', 'admin@desabondo.id')->firstOrFail();
        $token = $admin->createToken('test-token')->plainTextToken;
        $facility = HealthFacility::firstOrFail();

        $this->assertNotEmpty($facility->phone);
        $this->assertNotEmpty($facility->services);

        $response = $this->withToken($token)->postJson('/api/v1/admin/faskes/' . $facility->id, [
            '_method'  => 'PUT',
            'phone'    => '',
            'services' => '',
        ]);

        $response->assertStatus(200)
                 ->assertJsonPath('data.phone', null)
                 ->assertJsonPath('data.services', []);

        $facility->refresh();
        $this->assertNull($facility->phone);
        $this->assertEmpty($facility->services);
    }

    /**
     * 20. Admin road reports pagination & delete report with photo cleanup
     */
    public function test_admin_road_reports_pagination_and_delete(): void
    {
        Storage::fake('public');
        config(['filesystems.media_disk' => 'public']);

        // Unauthorized delete fails
        $this->deleteJson('/api/v1/admin/road-reports/1')->assertStatus(401);

        $admin = User::where('email', 'admin@desabondo.id')->firstOrFail();
        $token = $admin->createToken('test-token')->plainTextToken;

        $reports = [];
        for ($i = 1; $i <= 25; $i++) {
            $path = "photos/road-reports/test-{$i}.jpg";
            Storage::disk('public')->put($path, 'dummy');
            $reports[] = RoadReport::create([
                'device_id'   => "DEV-PAGE-{$i}",
                'ip_address'  => '127.0.0.1',
                'description' => "Laporan ke-{$i}",
                'severity'    => 'ringan',
                'latitude'    => -6.4850,
                'longitude'   => 110.7050,
                'photo_path'  => $path,
                'status'      => 'pending',
            ]);
        }

        // Page 1 returns 20 items
        $page1 = $this->withToken($token)->getJson('/api/v1/admin/road-reports?status=pending&page=1');
        $page1->assertStatus(200)
              ->assertJsonCount(20, 'data')
              ->assertJsonPath('meta.total', 25)
              ->assertJsonPath('meta.last_page', 2);

        // Page 2 returns 5 items
        $page2 = $this->withToken($token)->getJson('/api/v1/admin/road-reports?status=pending&page=2');
        $page2->assertStatus(200)
              ->assertJsonCount(5, 'data')
              ->assertJsonPath('meta.current_page', 2);

        // Delete first report & verify photo removed
        $target = $reports[0];
        $this->withToken($token)->deleteJson('/api/v1/admin/road-reports/' . $target->id)
             ->assertStatus(204);

        $this->assertDatabaseMissing('road_reports', ['id' => $target->id]);
        Storage::disk('public')->assertMissing($target->photo_path);
    }

    /**
     * 21. Admin can change password
     */
    public function test_admin_can_change_password(): void
    {
        $this->patchJson('/api/v1/admin/password', [])->assertStatus(401);

        $admin = User::where('email', 'admin@desabondo.id')->firstOrFail();
        $token = $admin->createToken('test-token')->plainTextToken;

        // Wrong current password rejected
        $this->withToken($token)->patchJson('/api/v1/admin/password', [
            'current_password'          => 'WrongOldPass',
            'new_password'              => 'NewBondo#2026',
            'new_password_confirmation' => 'NewBondo#2026',
        ])->assertStatus(422)->assertJsonValidationErrors(['current_password']);

        // Valid change succeeds
        $this->withToken($token)->patchJson('/api/v1/admin/password', [
            'current_password'          => 'Admin@Bondo2026',
            'new_password'              => 'NewBondo#2026',
            'new_password_confirmation' => 'NewBondo#2026',
        ])->assertStatus(200);

        // Old password fails, new password succeeds
        $this->postJson('/api/v1/admin/login', [
            'email'    => 'admin@desabondo.id',
            'password' => 'Admin@Bondo2026',
        ])->assertStatus(401);

        $this->postJson('/api/v1/admin/login', [
            'email'    => 'admin@desabondo.id',
            'password' => 'NewBondo#2026',
        ])->assertStatus(200);
    }

    /**
     * 22. Public My Road Reports by X-Device-ID (no login required)
     */
    public function test_citizen_can_view_own_road_reports_by_device_id(): void
    {
        // Missing header rejected with 400
        $this->getJson('/api/v1/road-reports/my')->assertStatus(400);

        RoadReport::create([
            'device_id'   => 'DEV-WARGA-A',
            'ip_address'  => '10.0.0.1',
            'description' => 'Jalan berlubang RT 01',
            'severity'    => 'berat',
            'latitude'    => -6.4850,
            'longitude'   => 110.7050,
            'photo_path'  => 'photos/road-reports/a1.jpg',
            'status'      => 'pending',
        ]);

        RoadReport::create([
            'device_id'   => 'DEV-WARGA-A',
            'ip_address'  => '10.0.0.1',
            'description' => 'Aspal retak RT 02',
            'severity'    => 'ringan',
            'latitude'    => -6.4860,
            'longitude'   => 110.7060,
            'photo_path'  => 'photos/road-reports/a2.jpg',
            'status'      => 'rejected',
            'admin_note'  => 'Foto kurang jelas',
        ]);

        RoadReport::create([
            'device_id'   => 'DEV-WARGA-B',
            'ip_address'  => '10.0.0.2',
            'description' => 'Laporan milik warga lain',
            'severity'    => 'sedang',
            'latitude'    => -6.4870,
            'longitude'   => 110.7070,
            'photo_path'  => 'photos/road-reports/b1.jpg',
            'status'      => 'verified',
        ]);

        $response = $this->withHeader('X-Device-ID', 'DEV-WARGA-A')
                         ->getJson('/api/v1/road-reports/my');

        $response->assertStatus(200)
                 ->assertJsonCount(2, 'data');

        $items = $response->json('data');
        foreach ($items as $item) {
            $this->assertArrayNotHasKey('ip_address', $item);
            $this->assertArrayHasKey('admin_note', $item);
            $this->assertArrayHasKey('updated_at', $item);
        }

        $rejected = collect($items)->firstWhere('status', 'rejected');
        $this->assertNotNull($rejected);
        $this->assertEquals('Foto kurang jelas', $rejected['admin_note']);
    }

    /**
     * 23. Admin Dashboard Statistics Endpoint
     */
    public function test_admin_can_fetch_dashboard_statistics(): void
    {
        $this->getJson('/api/v1/admin/stats')->assertStatus(401);

        $admin = User::where('email', 'admin@desabondo.id')->firstOrFail();
        $token = $admin->createToken('test-token')->plainTextToken;

        $category = FacilityCategory::firstOrFail();
        HealthFacility::create([
            'category_id'      => $category->id,
            'name'             => 'Faskes Nonaktif Test',
            'slug'             => 'faskes-nonaktif-test',
            'description'      => 'Tidak aktif sementara',
            'address'          => 'Desa Bondo',
            'latitude'         => -6.4850,
            'longitude'        => 110.7050,
            'operating_hours'  => '08.00 - 12.00',
            'is_open_24_hours' => false,
            'is_active'        => false,
        ]);

        RoadReport::create([
            'device_id'   => 'DEV-STAT-1',
            'ip_address'  => '127.0.0.1',
            'description' => 'Pending 1',
            'severity'    => 'ringan',
            'latitude'    => -6.4850,
            'longitude'   => 110.7050,
            'photo_path'  => 'photos/road-reports/s1.jpg',
            'status'      => 'pending',
        ]);
        RoadReport::create([
            'device_id'   => 'DEV-STAT-2',
            'ip_address'  => '127.0.0.1',
            'description' => 'Verified 1',
            'severity'    => 'sedang',
            'latitude'    => -6.4850,
            'longitude'   => 110.7050,
            'photo_path'  => 'photos/road-reports/s2.jpg',
            'status'      => 'verified',
        ]);
        RoadReport::create([
            'device_id'   => 'DEV-STAT-3',
            'ip_address'  => '127.0.0.1',
            'description' => 'Repaired 1',
            'severity'    => 'berat',
            'latitude'    => -6.4850,
            'longitude'   => 110.7050,
            'photo_path'  => 'photos/road-reports/s3.jpg',
            'status'      => 'repaired',
        ]);

        BlockedDevice::create([
            'device_id' => 'DEV-STAT-BLOCKED',
            'reason'    => 'Spam',
        ]);

        $response = $this->withToken($token)->getJson('/api/v1/admin/stats');

        $response->assertStatus(200)
                 ->assertJsonPath('data.facilities.total', 5)
                 ->assertJsonPath('data.facilities.active', 4)
                 ->assertJsonPath('data.facilities.inactive', 1)
                 ->assertJsonPath('data.categories.total', 4)
                 ->assertJsonPath('data.road_reports.total', 3)
                 ->assertJsonPath('data.road_reports.pending', 1)
                 ->assertJsonPath('data.road_reports.verified', 1)
                 ->assertJsonPath('data.road_reports.repaired', 1)
                 ->assertJsonPath('data.road_reports.rejected', 0)
                 ->assertJsonPath('data.blocked_devices.total', 1);
    }
}
