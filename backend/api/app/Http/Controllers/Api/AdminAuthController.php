<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdminSession;
use App\Models\User;
use App\Services\KnownDevice;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AdminAuthController extends Controller
{
    public function status(): JsonResponse
    {
        return response()->json(['data' => ['setup_required' => !User::adminExists()]]);
    }

    /** Creates the first admin account. Works only while no admin exists, and needs BLOG_ADMIN_TOKEN. */
    public function setup(Request $request): JsonResponse
    {
        $request->merge(['email' => self::normalizeEmail($request->input('email'))]);
        $data = $request->validate([
            'setup_key' => ['required', 'string', 'max:512'],
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:190', Rule::unique('users', 'email')],
            'password' => ['required', 'string', 'max:200', 'confirmed', self::passwordRule()],
        ]);

        if (User::adminExists()) return response()->json(['message' => 'An admin account already exists. Sign in instead.'], 409);
        $expected = (string) config('blog-admin.token');
        if ($expected === '') return response()->json(['message' => 'Set BLOG_ADMIN_TOKEN in backend/api/.env first.'], 503);
        if (!hash_equals($expected, $data['setup_key'])) return response()->json(['message' => 'That setup key is not valid.'], 401);

        $user = DB::transaction(function () use ($data): User {
            $user = new User(['name' => $data['name'], 'email' => $data['email'], 'password' => $data['password']]);
            $user->forceFill(['role' => User::ROLE_ADMIN, 'is_active' => true, 'last_login_at' => now()])->save();

            return $user;
        });

        return $this->signedIn($user, 201);
    }

    public function login(Request $request): JsonResponse
    {
        $request->merge(['email' => self::normalizeEmail($request->input('email'))]);
        $data = $request->validate(['email' => ['required', 'string', 'max:190'], 'password' => ['required', 'string', 'max:200']]);

        $user = User::where('email', $data['email'])->first();
        // Hash even when the email is unknown, so response time does not reveal which emails exist.
        $valid = Hash::check($data['password'], $user?->password ?? self::dummyHash());
        if (!$user || !$valid || !$user->is_active) return response()->json(['message' => 'Email or password is not correct.'], 401);

        $user->forceFill(['last_login_at' => now()])->save();

        return $this->signedIn($user);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->attributes->get('admin_session')->delete();

        return response()->json(['message' => 'Signed out.']);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['data' => $request->user()->toApiArray()]);
    }

    public function updateMe(Request $request): JsonResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:120']]);
        $request->user()->update($data);

        return response()->json(['data' => $request->user()->toApiArray()]);
    }

    public function updatePassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'string', 'max:200'],
            'password' => ['required', 'string', 'max:200', 'confirmed', self::passwordRule()],
        ]);
        $user = $request->user();
        if (!Hash::check($data['current_password'], $user->password)) {
            throw ValidationException::withMessages(['current_password' => 'The current password is not correct.']);
        }

        $user->update(['password' => $data['password']]);
        $this->endOtherSessions($request);

        return response()->json(['message' => 'Password changed. Other devices were signed out.']);
    }

    public function logoutOthers(Request $request): JsonResponse
    {
        return response()->json(['data' => ['signed_out' => $this->endOtherSessions($request)]]);
    }

    public static function passwordRule(): Password
    {
        return Password::min(10)->letters()->numbers();
    }

    public static function normalizeEmail(mixed $email): string
    {
        return is_string($email) ? mb_strtolower(trim($email)) : '';
    }

    private function endOtherSessions(Request $request): int
    {
        return $request->user()->adminSessions()->whereKeyNot($request->attributes->get('admin_session')->id)->delete();
    }

    private function signedIn(User $user, int $status = 200): JsonResponse
    {
        return response()->json(['data' => ['token' => AdminSession::issue($user), 'device' => KnownDevice::issue($user), 'user' => $user->toApiArray()]], $status);
    }

    private static function dummyHash(): string
    {
        static $hash = null;

        return $hash ??= Hash::make('not-a-real-password');
    }
}
