<?php
namespace App\Console\Commands;

use App\Models\Device;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

class RegisterParkingDevice extends Command
{
    protected $signature = 'parking:device {name}';
    protected $description = 'Register a sensor device and display its token once';

    public function handle(): int
    {
        $token = Str::random(64);
        $device = Device::create(['name'=>$this->argument('name'),'token_hash'=>hash('sha256', $token),'enabled'=>true]);
        $this->info("Device ID: {$device->id}");
        $this->warn('Copy this token to the ESP8266 securely. It cannot be retrieved later.');
        $this->line($token);
        return self::SUCCESS;
    }
}
