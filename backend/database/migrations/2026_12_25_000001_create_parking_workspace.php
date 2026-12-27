<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->string('role', 20)->default('user')->index();
        });
        Schema::create('workspace_tokens', function (Blueprint $t) {
            $t->id(); $t->foreignId('user_id')->constrained(); $t->string('token_hash', 64)->unique();
            $t->timestamp('expires_at'); $t->timestamps();
        });
        Schema::create('devices', function (Blueprint $t) {
            $t->id(); $t->string('name'); $t->string('token_hash', 64)->unique();
            $t->boolean('enabled')->default(true); $t->timestamp('last_seen_at')->nullable(); $t->timestamps();
        });
        Schema::create('vehicles', function (Blueprint $t) {
            $t->id(); $t->foreignId('user_id')->constrained('users'); $t->string('plate', 32)->unique();
            $t->string('make')->nullable(); $t->timestamps();
        });
        Schema::create('parking_slots', function (Blueprint $t) {
            $t->id(); $t->string('number', 32)->unique(); $t->string('status', 20)->default('Available');
            $t->foreignId('vehicle_id')->nullable()->constrained('vehicles');
            $t->foreignId('device_id')->nullable()->constrained('devices');
            $t->unsignedSmallInteger('sensor_channel')->nullable();
            $t->timestamp('last_updated')->useCurrent(); $t->timestamp('sensor_seen_at')->nullable();
            $t->boolean('sensor_confirmed')->default(false); $t->timestamps();
            $t->unique(['device_id', 'sensor_channel']);
        });
        Schema::create('parking_sessions', function (Blueprint $t) {
            $t->id(); $t->foreignId('slot_id')->constrained('parking_slots');
            $t->foreignId('vehicle_id')->nullable()->constrained('vehicles');
            $t->timestamp('entered_at'); $t->timestamp('exited_at')->nullable()->index(); $t->timestamps();
        });
        Schema::create('parking_events', function (Blueprint $t) {
            $t->id(); $t->foreignId('slot_id')->constrained('parking_slots');
            $t->foreignId('vehicle_id')->nullable()->constrained('vehicles');
            $t->string('type', 20); $t->string('description'); $t->timestamps();
            $t->index(['type', 'created_at']);
        });
        Schema::create('sensor_readings', function (Blueprint $t) {
            $t->id(); $t->foreignId('device_id')->constrained('devices');
            $t->foreignId('slot_id')->constrained('parking_slots'); $t->string('reading_id', 80);
            $t->unsignedInteger('distance_mm'); $t->boolean('occupied'); $t->timestamps();
            $t->unique(['device_id', 'reading_id']); $t->index(['slot_id', 'id']);
        });
        Schema::create('facility_settings', function (Blueprint $t) {
            $t->id(); $t->string('facility_name')->default('North Garage'); $t->timestamps();
        });
    }
    public function down(): void
    {
        throw new \RuntimeException('This migration preserves operational data. Restore from a verified backup for schema removal.');
    }
};
