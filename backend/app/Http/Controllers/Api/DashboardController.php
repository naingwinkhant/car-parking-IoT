<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\{Device, FacilitySetting, ParkingEvent, ParkingSession, ParkingSlot, User, Vehicle};
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function show(Request $request)
    {
        $user = $request->user();
        $admin = $user->role === 'admin';
        $slots = ParkingSlot::with('device')->orderBy('number')->get();
        $slots->each(function ($slot) {
            $slot->setAttribute('sensor_state', $slot->sensorState());
        });
        $vehicles = Vehicle::when(!$admin, fn($q) => $q->where('user_id', $user->id))->get();
        $ownIds = $vehicles->pluck('id');
        if (!$admin) {
            $slots->each(function ($slot) use ($ownIds) {
                if (!$ownIds->contains($slot->vehicle_id)) $slot->vehicle_id = null;
            });
        }
        $sessions = ParkingSession::when(!$admin, fn($q) => $q->whereIn('vehicle_id', $ownIds))->latest('entered_at')->limit(1000)->get();
        $events = ParkingEvent::when(!$admin, fn($q) => $q->whereIn('vehicle_id', $ownIds))
            ->where('created_at', '>=', now()->subDays(14))->latest()->limit(5000)->get();
        return response()->json([
            'user'=>$user, 'slots'=>$slots, 'vehicles'=>$vehicles, 'sessions'=>$sessions,
            'active_session_count'=>ParkingSession::whereNull('exited_at')->count(),
            'events'=>$events, 'users'=>$admin ? User::orderBy('name')->get() : [],
            'devices'=>$admin ? Device::select('id', 'name', 'enabled', 'last_seen_at')->get() : [],
            'settings'=>FacilitySetting::first() ?? ['facility_name'=>'North Garage'],
        ]);
    }
}
