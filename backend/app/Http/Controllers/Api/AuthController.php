<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\WorkspaceToken;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $input = $request->validate(['email'=>'required|email|max:255','password'=>'required|string|max:255']);
        $user = User::where('email', $input['email'])->first();
        if (!$user || !Hash::check($input['password'], $user->password)) {
            return response()->json(['message'=>'Invalid email or password.'], 401);
        }
        $plain = Str::random(64);
        WorkspaceToken::create(['user_id'=>$user->id, 'token_hash'=>hash('sha256', $plain), 'expires_at'=>now()->addHours(8)]);
        return response()->json(['token'=>$plain, 'user'=>$user]);
    }
    public function logout(Request $request)
    {
        $request->attributes->get('workspace_token')->delete();
        return response()->json(['message'=>'Signed out.']);
    }
    public function profile(Request $request)
    {
        $user = $request->user();
        $input = $request->validate(['name'=>'required|string|max:255','email'=>['required','email','max:255',Rule::unique('users')->ignore($user->id)]]);
        $user->update($input);
        return response()->json($user);
    }
}
