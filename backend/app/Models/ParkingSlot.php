<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ParkingSlot extends Model
{
    protected $guarded = [];
    protected $casts = ['last_updated'=>'datetime','sensor_seen_at'=>'datetime','sensor_confirmed'=>'boolean'];
    protected $hidden = ['device'];
    public function device() { return $this->belongsTo(Device::class); }
    public function sensorState(): string
    {
        if (!$this->device_id) return 'unassigned';
        if (!$this->device?->enabled) return 'disabled';
        if (!$this->sensor_seen_at || !$this->sensor_confirmed) return 'awaiting';
        return $this->sensor_seen_at->diffInSeconds(now()) > config('parking.sensor_stale_seconds') ? 'stale' : 'live';
    }
    public function vehicle() { return $this->belongsTo(Vehicle::class); }
}
