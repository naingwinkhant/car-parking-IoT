<?php

namespace App\Services;

class ParkingFee
{
    public static function calculate(int $seconds): int
    {
        $halfHours = max(1, intdiv(max(0, $seconds) + 900, 1800));
        return $halfHours * 500;
    }
}
