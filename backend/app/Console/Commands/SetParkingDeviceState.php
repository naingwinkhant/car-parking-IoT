<?php
namespace App\Console\Commands;

use App\Models\Device;
use Illuminate\Console\Command;

class SetParkingDeviceState extends Command
{
    protected $signature = 'parking:device-state {id} {state : enabled or disabled}';
    protected $description = 'Enable or disable an existing parking gateway';

    public function handle(): int
    {
        $state = $this->argument('state');
        if (!in_array($state, ['enabled', 'disabled'], true)) {
            $this->error('State must be enabled or disabled.');
            return self::FAILURE;
        }
        $device = Device::find($this->argument('id'));
        if (!$device) {
            $this->error('Device not found.');
            return self::FAILURE;
        }
        $device->update(['enabled'=>$state === 'enabled']);
        $this->info('Device state updated.');
        return self::SUCCESS;
    }
}
