<?php

use App\Http\Controllers\Api\{AuthController, DashboardController, ManagementController, ReadController, SensorController};
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
Route::post('/sensor-readings', [SensorController::class, 'store'])->middleware('throttle:240,1');

Route::middleware('workspace.token')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::patch('/profile', [AuthController::class, 'profile']);
    Route::get('/dashboard', [DashboardController::class, 'show']);
    $resources = ['parking-slots','vehicles','users','parking-sessions','parking-events','devices','sensor-readings'];
    Route::get('/{resource}', [ReadController::class, 'index'])->whereIn('resource', $resources);
    Route::get('/{resource}/{id}', [ReadController::class, 'show'])->whereIn('resource', $resources)->whereNumber('id');
    Route::middleware('admin')->group(function () {
        Route::patch('/parking-sessions/{parkingSession}/paid', [ManagementController::class, 'markPaid']);
        Route::post('/parking-slots', [ManagementController::class, 'slot']);
        Route::patch('/parking-slots/{parkingSlot}', [ManagementController::class, 'slot']);
        Route::post('/vehicles', [ManagementController::class, 'vehicle']);
        Route::patch('/vehicles/{vehicle}', [ManagementController::class, 'vehicle']);
        Route::post('/users', [ManagementController::class, 'user']);
        Route::patch('/users/{user}', [ManagementController::class, 'user']);
        Route::patch('/settings', [ManagementController::class, 'settings']);
    });
});
