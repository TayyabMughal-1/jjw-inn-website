<?php

namespace App\Services;

use App\Http\Controllers\Api\AdminAuthController;
use App\Models\User;
use Illuminate\Http\Request;

/**
 * A signed mark for a browser that has signed in before. It gives no access: it only gives that
 * browser its own sign-in limit, so wrong passwords sent by someone else cannot block the owner.
 */
class KnownDevice
{
    public static function issue(User $user): string
    {
        $id = bin2hex(random_bytes(16));

        return $id.'.'.self::sign($id, $user->email);
    }

    /** Returns the device id when the mark is genuine and belongs to the email in this request. */
    public static function id(Request $request): ?string
    {
        [$id, $signature] = array_pad(explode('.', (string) $request->header('X-JJW-Device'), 2), 2, '');
        $email = AdminAuthController::normalizeEmail($request->input('email'));

        return $id !== '' && $email !== '' && hash_equals(self::sign($id, $email), $signature) ? $id : null;
    }

    private static function sign(string $id, string $email): string
    {
        return hash_hmac('sha256', 'known-device|'.$id.'|'.$email, (string) config('app.key'));
    }
}
