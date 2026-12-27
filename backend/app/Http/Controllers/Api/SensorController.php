<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\{Device, ParkingEvent, ParkingSession, ParkingSlot, SensorReading};
use App\Services\ParkingFee;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SensorController extends Controller
{
    public function store(Request $request)
    {
        $bearer = $request->bearerToken();
        if (!$bearer) return response()->json(['message'=>'Device authentication required.'], 401);
        $input = $request->validate([
            'channel'=>'required|integer|min:0|max:255',
            'reading_id'=>'required|string|max:80|regex:/^[a-zA-Z0-9_-]+$/',
            'distance_mm'=>'required|integer|min:20|max:4000',
        ]);
        return DB::transaction(function () use ($bearer, $input) {
            $device = Device::where('token_hash', hash('sha256', $bearer))->where('enabled', true)->lockForUpdate()->first();
            if (!$device) return response()->json(['message'=>'Invalid device credentials.'], 401);
            $slot = ParkingSlot::where('device_id', $device->id)->where('sensor_channel', $input['channel'])->lockForUpdate()->first();
            if (!$slot) return response()->json(['message'=>'Sensor channel is not assigned to a slot.'], 422);
            $existing = SensorReading::where('device_id', $device->id)->where('reading_id', $input['reading_id'])->first();
            if ($existing) {
                if ($existing->slot_id !== $slot->id || (int)$existing->distance_mm !== (int)$input['distance_mm']) {
                    return response()->json(['message'=>'Reading ID already used for different data.'], 409);
                }
                return response()->json(['message'=>'Reading already received.', 'status'=>$slot->status]);
            }
            $occupied = $input['distance_mm'] <= config('parking.occupied_threshold_mm');
            $previous = SensorReading::where('slot_id', $slot->id)->where('device_id', $device->id)->latest('id')->first();
            SensorReading::create(['device_id'=>$device->id,'slot_id'=>$slot->id,'reading_id'=>$input['reading_id'],
                'distance_mm'=>$input['distance_mm'],'occupied'=>$occupied]);
            $slot->update(['sensor_seen_at'=>now()]);
            $device->update(['last_seen_at'=>now()]);
            // Two consecutive matching readings suppress single-sample noise.
            if ($previous && $previous->occupied === $occupied) {
                if (!$slot->sensor_confirmed) $slot->update(['sensor_confirmed'=>true]);
                $wasOccupied = $slot->status === 'Occupied';
                if ($occupied && !$wasOccupied) {
                    $slot->update(['status'=>'Occupied','last_updated'=>now()]);
                    ParkingSession::create(['slot_id'=>$slot->id,'vehicle_id'=>$slot->vehicle_id,'entered_at'=>now()]);
                    ParkingEvent::create(['slot_id'=>$slot->id,'vehicle_id'=>$slot->vehicle_id,'type'=>'entry','description'=>"Vehicle entered slot {$slot->number}"]);
                } elseif (!$occupied && $wasOccupied) {
                    $exit = now();
                    $session = ParkingSession::where('slot_id', $slot->id)->whereNull('exited_at')->first();
                    if ($session) {
                        $session->update([
                            'exited_at' => $exit,
                            'fee_kyats' => ParkingFee::calculate($exit->timestamp - $session->entered_at->timestamp),
                        ]);
                    }
                    ParkingEvent::create(['slot_id'=>$slot->id,'vehicle_id'=>$slot->vehicle_id,'type'=>'exit','description'=>"Vehicle exited slot {$slot->number}"]);
                    $slot->update(['status'=>'Available','vehicle_id'=>null,'last_updated'=>now()]);
                }
            }
            return response()->json(['message'=>'Reading accepted.', 'status'=>$slot->status]);
        });
    }
}
