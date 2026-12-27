<?php

use App\Services\ParkingFee;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('parking_sessions', function (Blueprint $table) {
            $table->unsignedBigInteger('fee_kyats')->nullable();
            $table->timestamp('paid_at')->nullable();
        });

        DB::table('parking_sessions')->whereNotNull('exited_at')->orderBy('id')->chunkById(200, function ($sessions) {
            foreach ($sessions as $session) {
                $seconds = Carbon::parse($session->exited_at)->timestamp - Carbon::parse($session->entered_at)->timestamp;
                DB::table('parking_sessions')->where('id', $session->id)->update([
                    'fee_kyats' => ParkingFee::calculate($seconds),
                ]);
            }
        });
    }

    public function down(): void
    {
        Schema::table('parking_sessions', function (Blueprint $table) {
            $table->dropColumn(['fee_kyats', 'paid_at']);
        });
    }
};
