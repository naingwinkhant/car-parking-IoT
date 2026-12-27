<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\{FacilitySetting, ParkingEvent, ParkingSession, ParkingSlot, User, Vehicle};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ManagementController extends Controller
{
    public function markPaid(ParkingSession $parkingSession)
    {
        return DB::transaction(function () use ($parkingSession) {
            $session = ParkingSession::lockForUpdate()->findOrFail($parkingSession->id);
            if (!$session->exited_at || $session->fee_kyats === null) {
                abort(422, 'Only completed parking sessions can be marked paid.');
            }
            if (!$session->paid_at) $session->update(['paid_at' => now()]);
            return response()->json($session);
        });
    }

    public function slot(Request $request, ?ParkingSlot $parkingSlot = null)
    {
        $slot = $parkingSlot ?? new ParkingSlot;
        $input = $request->validate([
            'number'=>['required','string','max:32',Rule::unique('parking_slots')->ignore($slot->id)],
            'status'=>['sometimes',Rule::in(['Available','Reserved'])],
            'vehicle_id'=>['nullable','integer','exists:vehicles,id'],
            'device_id'=>['nullable','integer','exists:devices,id','required_with:sensor_channel'],
            'sensor_channel'=>['nullable','integer','min:0','max:255','required_with:device_id'],
        ]);
        return DB::transaction(function () use ($slot, $input) {
            if ($slot->exists) $slot = ParkingSlot::lockForUpdate()->findOrFail($slot->id);
            if ($slot->status === 'Occupied' && isset($input['status']) && $input['status'] !== 'Occupied') {
                abort(422, 'An occupied slot can only be cleared by its sensor.');
            }
            $device = array_key_exists('device_id', $input) ? $input['device_id'] : $slot->device_id;
            $channel = array_key_exists('sensor_channel', $input) ? $input['sensor_channel'] : $slot->sensor_channel;
            $mappingChanged = (string)$device !== (string)$slot->device_id || (string)$channel !== (string)$slot->sensor_channel;
            if ($slot->status === 'Occupied' && $mappingChanged) abort(422, 'Clear the occupied slot with its sensor before changing its mapping.');
            if (($device === null) !== ($channel === null)) abort(422, 'Device and sensor channel must be set together.');
            if ($device !== null && ParkingSlot::where('device_id', $device)->where('sensor_channel', $channel)->where('id', '!=', $slot->id ?? 0)->exists()) {
                abort(422, 'This device channel is already assigned.');
            }
            $previous = $slot->status;
            $slot->fill($input);
            if ($mappingChanged) { $slot->sensor_seen_at = null; $slot->sensor_confirmed = false; }
            if (!$slot->exists) $slot->status = $input['status'] ?? 'Available';
            if ($slot->status === 'Available') $slot->vehicle_id = null;
            $slot->last_updated = now();
            $slot->save();
            if ($slot->status === 'Occupied' && array_key_exists('vehicle_id', $input)) {
                ParkingSession::where('slot_id', $slot->id)->whereNull('exited_at')->update(['vehicle_id'=>$slot->vehicle_id]);
            }
            if ($slot->status === 'Reserved' && $previous !== 'Reserved') {
                ParkingEvent::create(['slot_id'=>$slot->id,'vehicle_id'=>$slot->vehicle_id,'type'=>'reserve','description'=>"Slot {$slot->number} reserved"]);
            }
            return response()->json($slot);
        });
    }
    public function vehicle(Request $request, ?Vehicle $vehicle = null)
    {
        $vehicle ??= new Vehicle;
        $input = $request->validate([
            'plate'=>['required','string','max:32',Rule::unique('vehicles')->ignore($vehicle->id)],
            'make'=>'nullable|string|max:255','user_id'=>'required|integer|exists:users,id',
        ]);
        $vehicle->fill($input)->save();
        return response()->json($vehicle);
    }
    public function user(Request $request, ?User $user = null)
    {
        $user ??= new User;
        $input = $request->validate([
            'name'=>'required|string|max:255',
            'email'=>['required','email','max:255',Rule::unique('users')->ignore($user->id)],
            'role'=>['required',Rule::in(['admin','user'])],
            'password'=>($user->exists ? 'sometimes' : 'required').'|string|min:12|max:255',
        ]);
        if ($request->user()->id === $user->id && $input['role'] !== 'admin') abort(422, 'You cannot remove your own administrator role.');
        $user->fill($input);
        $user->role = $input['role'];
        $user->save();
        return response()->json($user);
    }
    public function settings(Request $request)
    {
        $input = $request->validate(['facility_name'=>'required|string|max:255']);
        $setting = FacilitySetting::firstOrCreate(['id'=>1]);
        $setting->update($input);
        return response()->json($setting);
    }
}
