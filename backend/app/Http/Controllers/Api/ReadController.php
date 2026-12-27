<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\{Device, ParkingEvent, ParkingSession, ParkingSlot, SensorReading, User, Vehicle};
use Illuminate\Http\Request;

class ReadController extends Controller
{
    private const MODELS = [
        'parking-slots'=>ParkingSlot::class, 'vehicles'=>Vehicle::class, 'users'=>User::class,
        'parking-sessions'=>ParkingSession::class, 'parking-events'=>ParkingEvent::class,
        'devices'=>Device::class, 'sensor-readings'=>SensorReading::class,
    ];

    private function query(Request $request, string $resource)
    {
        $model = self::MODELS[$resource] ?? abort(404);
        $admin = $request->user()->role === 'admin';
        if (!$admin && in_array($resource, ['users','devices','sensor-readings'], true)) abort(403);
        $query = $model::query();
        if ($resource === 'parking-slots') $query->with('device');
        if (!$admin) {
            $ownVehicles = Vehicle::where('user_id', $request->user()->id)->select('id');
            if ($resource === 'vehicles') $query->where('user_id', $request->user()->id);
            if (in_array($resource, ['parking-sessions','parking-events'], true)) $query->whereIn('vehicle_id', $ownVehicles);
        }
        return $query;
    }

    private function visible($record, Request $request, string $resource)
    {
        if ($resource === 'parking-slots') {
            $record->setAttribute('sensor_state', $record->sensorState());
            if ($request->user()->role !== 'admin' &&
                !Vehicle::where('id', $record->vehicle_id)->where('user_id', $request->user()->id)->exists()) {
                $record->vehicle_id = null;
            }
        }
        return $record;
    }

    public function index(Request $request, string $resource)
    {
        $input = $request->validate(['per_page'=>'sometimes|integer|min:1|max:100','page'=>'sometimes|integer|min:1',
            'status'=>'sometimes|in:Available,Occupied,Reserved']);
        $query = $this->query($request, $resource);
        if (isset($input['status']) && $resource === 'parking-slots') $query->where('status', $input['status']);
        $page = $query->orderByDesc('id')->paginate($input['per_page'] ?? 50);
        $page->getCollection()->transform(fn($record) => $this->visible($record, $request, $resource));
        return response()->json($page);
    }

    public function show(Request $request, string $resource, int $id)
    {
        $record = $this->query($request, $resource)->findOrFail($id);
        return response()->json($this->visible($record, $request, $resource));
    }
}
