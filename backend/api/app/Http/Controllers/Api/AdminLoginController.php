<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminLoginController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate(['token' => ['required', 'string', 'max:512']]);
        $expected = (string) config('blog-admin.token');
        if ($expected === '') return response()->json(['message' => 'Blog admin access is not configured. Set BLOG_ADMIN_TOKEN in backend/api/.env.'], 503);
        if (!hash_equals($expected, $validated['token'])) return response()->json(['message' => 'That access token is not valid.'], 401);
        return response()->json(['data' => ['authenticated' => true]]);
    }
}
