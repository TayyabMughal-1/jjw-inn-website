<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AdminSession extends Model
{
    private const LIFETIME_DAYS = 30;

    private const IDLE_DAYS = 7;

    protected $fillable = ['user_id', 'token_hash', 'last_used_at', 'expires_at'];

    protected $hidden = ['token_hash'];

    protected function casts(): array
    {
        return ['last_used_at' => 'datetime', 'expires_at' => 'datetime'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** Creates a session and returns the plain token. The plain token is never stored. */
    public static function issue(User $user): string
    {
        self::where('expires_at', '<', now())->orWhere('last_used_at', '<', now()->subDays(self::IDLE_DAYS))->delete();

        $token = bin2hex(random_bytes(32));
        self::create([
            'user_id' => $user->id,
            'token_hash' => hash('sha256', $token),
            'last_used_at' => now(),
            'expires_at' => now()->addDays(self::LIFETIME_DAYS),
        ]);

        return $token;
    }

    public static function findActive(string $token): ?self
    {
        if ($token === '') return null;

        $session = self::with('user')->where('token_hash', hash('sha256', $token))->first();
        if (!$session || !$session->user?->is_active) return null;
        if ($session->expires_at->isPast() || $session->last_used_at->lt(now()->subDays(self::IDLE_DAYS))) return null;

        if ($session->last_used_at->lt(now()->subMinutes(5))) $session->update(['last_used_at' => now()]);

        return $session;
    }
}
