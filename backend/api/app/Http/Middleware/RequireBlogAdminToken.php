<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RequireBlogAdminToken
{
    public function handle(Request $request, Closure $next): Response
    {
        $expected = (string) config('blog-admin.token');
        $provided = (string) $request->bearerToken();

        if ($expected === '') {
            return response()->json(['message' => 'Blog admin access is not configured. Set BLOG_ADMIN_TOKEN in backend/api/.env.'], 503);
        }

        if ($provided === '' || !hash_equals($expected, $provided)) {
            return response()->json(['message' => 'Unauthenticated. Enter the blog admin access token.'], 401);
        }

        return $next($request);
    }
}
