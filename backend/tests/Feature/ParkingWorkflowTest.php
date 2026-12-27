<?php
namespace Tests\Feature;

use App\Models\{Device, ParkingSlot, User, Vehicle};
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ParkingWorkflowTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        // All migrations and fixtures run on a private in-memory database.
        config(['database.default'=>'sqlite', 'database.connections.sqlite.database'=>':memory:', 'cache.default'=>'array']);
        Artisan::call('migrate', ['--force'=>true]);
    }

    private function account(string $role, string $email): User
    {
        $user = User::create(['name'=>ucfirst($role),'email'=>$email,'password'=>Hash::make('test-password-123')]);
        $user->role = $role;
        $user->save();
        return $user;
    }

    private function token(string $email): string
    {
        return $this->postJson('/api/login', ['email'=>$email,'password'=>'test-password-123'])
            ->assertOk()->json('token');
    }

    public function test_role_protection_and_management(): void
    {
        $this->account('admin', 'admin@example.com');
        $this->account('user', 'user@example.com');
        $userToken = $this->token('user@example.com');
        $this->withToken($userToken)->getJson('/api/dashboard')->assertOk()->assertJsonPath('user.role', 'user');
        $this->withToken($userToken)->postJson('/api/parking-slots', ['number'=>'A01'])->assertForbidden();
        $adminToken = $this->token('admin@example.com');
        $this->withToken($adminToken)->postJson('/api/parking-slots', ['number'=>'A01'])->assertOk();
        $slot = ParkingSlot::firstOrFail();
        $this->withToken($adminToken)->patchJson("/api/parking-slots/{$slot->id}", ['number'=>'A01','status'=>'Reserved'])->assertOk();
        $this->withToken($adminToken)->postJson('/api/logout')->assertOk();
        $this->withToken($adminToken)->getJson('/api/dashboard')->assertUnauthorized();
    }

    public function test_sensor_readings_are_authenticated_deduplicated_and_debounced(): void
    {
        $device = Device::create(['name'=>'Gateway','token_hash'=>hash('sha256','device-test-token'),'enabled'=>true]);
        $slot = ParkingSlot::create(['number'=>'A01','status'=>'Available','device_id'=>$device->id,'sensor_channel'=>0,'last_updated'=>now()]);
        $reading = ['channel'=>0,'distance_mm'=>800,'reading_id'=>'boot-1'];
        $this->withToken('wrong')->postJson('/api/sensor-readings', $reading)->assertUnauthorized();
        $this->withToken('device-test-token')->postJson('/api/sensor-readings', $reading)->assertOk()->assertJsonPath('status','Available');
        $this->postJson('/api/sensor-readings', $reading)->assertOk();
        $this->assertDatabaseCount('sensor_readings', 1);
        $reading['reading_id'] = 'boot-2';
        $this->postJson('/api/sensor-readings', $reading)->assertOk()->assertJsonPath('status','Occupied');
        $this->assertDatabaseHas('parking_sessions', ['slot_id'=>$slot->id,'exited_at'=>null]);
        $reading['distance_mm'] = 2500;
        $reading['reading_id'] = 'boot-3';
        $this->postJson('/api/sensor-readings', $reading)->assertOk()->assertJsonPath('status','Occupied');
        $reading['reading_id'] = 'boot-4';
        $this->postJson('/api/sensor-readings', $reading)->assertOk()->assertJsonPath('status','Available');
        $this->assertDatabaseHas('parking_events', ['slot_id'=>$slot->id,'type'=>'exit']);
    }
}
