<?php
return [
    'occupied_threshold_mm' => (int) env('PARKING_OCCUPIED_THRESHOLD_MM', 1500),
    'sensor_stale_seconds' => (int) env('PARKING_SENSOR_STALE_SECONDS', 60),
];
