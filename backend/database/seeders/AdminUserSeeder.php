<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@desabondo.id'],
            [
                'name'     => 'Admin Desa Bondo',
                'email'    => 'admin@desabondo.id',
                'password' => Hash::make('admin@bondo2026'),
            ]
        );

        $this->command->info('Admin user seeded: admin@desabondo.id (Password: Admin@Bondo2026)');
    }
}
