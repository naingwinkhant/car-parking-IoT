<?php
namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class CreateParkingAdmin extends Command
{
    protected $signature = 'parking:admin';
    protected $description = 'Create a new administrator account without modifying existing accounts';

    public function handle(): int
    {
        $name = $this->ask('Name');
        $email = $this->ask('Email');
        $password = $this->secret('Password (at least 12 characters)');
        $validator = Validator::make(compact('name','email','password'), [
            'name'=>'required|string|max:255','email'=>'required|email|max:255|unique:users,email','password'=>'required|string|min:12|max:255',
        ]);
        if ($validator->fails()) { $this->error($validator->errors()->first()); return self::FAILURE; }
        $user = new User(compact('name','email'));
        $user->password = Hash::make($password);
        $user->role = 'admin';
        $user->save();
        $this->info('Administrator created.');
        return self::SUCCESS;
    }
}
