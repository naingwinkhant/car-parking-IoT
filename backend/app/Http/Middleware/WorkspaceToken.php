<?php
namespace App\Http\Middleware;

use App\Models\WorkspaceToken as Token;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class WorkspaceToken
{
    public function handle(Request $request, Closure $next)
    {
        $bearer = $request->bearerToken();
        if (!$bearer) return response()->json(['message' => 'Unauthenticated.'], 401);
        $token = Token::where('token_hash', hash('sha256', $bearer))->where('expires_at', '>', now())->first();
        if (!$token || !$token->user) return response()->json(['message' => 'Session expired. Please sign in again.'], 401);
        Auth::setUser($token->user);
        $request->attributes->set('workspace_token', $token);
        return $next($request);
    }
}
