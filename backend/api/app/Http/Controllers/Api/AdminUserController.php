<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminUserController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['data' => User::orderBy('name')->get()->map(fn (User $user) => $user->toApiArray())]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $user = new User(['name' => $data['name'], 'email' => $data['email'], 'password' => $data['password']]);
        $user->forceFill(['role' => $data['role'], 'is_active' => $data['is_active'] ?? true])->save();

        return response()->json(['data' => $user->toApiArray()], 201);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        $data = $this->validated($request, $user);
        $active = (bool) ($data['is_active'] ?? $user->is_active);
        // An admin can never lock themselves out, so at least one working admin always remains.
        if ($user->is($request->user()) && ($data['role'] !== User::ROLE_ADMIN || !$active)) {
            return response()->json(['message' => 'You cannot remove your own admin access.'], 409);
        }

        $user->fill(['name' => $data['name'], 'email' => $data['email']]);
        if (!empty($data['password'])) $user->password = $data['password'];
        $user->forceFill(['role' => $data['role'], 'is_active' => $active]);
        $endSessions = !$user->is($request->user()) && (!$active || $user->isDirty('password'));
        $user->save();
        if ($endSessions) $user->adminSessions()->delete();

        return response()->json(['data' => $user->toApiArray()]);
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        if ($user->is($request->user())) return response()->json(['message' => 'You cannot delete your own account.'], 409);
        $user->adminSessions()->delete();
        $user->delete();

        return response()->json(['message' => 'User deleted.']);
    }

    private function validated(Request $request, ?User $user = null): array
    {
        $request->merge(['email' => AdminAuthController::normalizeEmail($request->input('email'))]);

        return $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:190', Rule::unique('users', 'email')->ignore($user?->id)],
            'role' => ['required', Rule::in(array_keys(User::ROLES))],
            'is_active' => ['sometimes', 'boolean'],
            'password' => [$user ? 'nullable' : 'required', 'string', 'max:200', AdminAuthController::passwordRule()],
        ]);
    }
}
