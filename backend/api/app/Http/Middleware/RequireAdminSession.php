<?php

namespace App\Http\Middleware;

use App\Models\AdminSession;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RequireAdminSession
{
    public function handle(Request $request, Closure $next): Response
    {
        $session = AdminSession::findActive((string) $request->bearerToken());
        if (!$session) return response()->json(['message' => 'Your session has ended. Sign in again.'], 401);

        $request->setUserResolver(fn () => $session->user);
        $request->attributes->set('admin_session', $session);

        return $next($request);
    }
}
