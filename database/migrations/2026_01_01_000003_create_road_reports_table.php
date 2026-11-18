<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('road_reports', function (Blueprint $table) {
            $table->id();
            $table->string('device_id', 100)->index();
            $table->string('ip_address', 45);
            $table->string('reporter_name', 100)->nullable();
            $table->string('reporter_phone', 20)->nullable();
            $table->text('description');
            $table->enum('severity', ['ringan', 'sedang', 'berat']);
            $table->decimal('latitude', 10, 8);
            $table->decimal('longitude', 11, 8);
            $table->string('photo_path', 255);
            $table->enum('status', ['pending', 'verified', 'repaired', 'rejected'])->default('pending');
            $table->string('admin_note', 255)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('road_reports');
    }
};
