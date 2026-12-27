<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Vehicle extends Model
{
    protected $guarded = [];
    public function owner() { return $this->belongsTo(User::class, 'user_id'); }
}
