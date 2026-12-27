<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ParkingSession extends Model
{
    protected $guarded = [];
    protected $casts = ['entered_at'=>'datetime','exited_at'=>'datetime','paid_at'=>'datetime','fee_kyats'=>'integer'];
}
