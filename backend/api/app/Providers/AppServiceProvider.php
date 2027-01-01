<?php

namespace App\Providers;

use App\Http\Controllers\Api\AdminAuthController;
use App\Services\KnownDevice;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // The admin panel calls this API from the Next.js server, so many people can share one IP address.
        RateLimiter::for('admin-login', function (Request $request) {
            // A browser that signed in before has its own limit, so attacks from elsewhere cannot lock its owner out.
            $device = KnownDevice::id($request);
            if ($device) return Limit::perMinute(5)->by('device:'.$device);

            return [
                Limit::perMinute(5)->by('email:'.AdminAuthController::normalizeEmail($request->input('email')).'|'.$request->ip()),
                Limit::perMinute(30)->by('ip:'.$request->ip()),
            ];
        });
        // The website's server sends these for every guest, so the limits are for the whole site.
        RateLimiter::for('contact', fn (Request $request) => [
            Limit::perMinute(6)->by('contact-minute'),
            Limit::perHour(60)->by('contact-hour'),
        ]);
        RateLimiter::for('admin-password', fn (Request $request) => Limit::perMinute(5)->by('user:'.$request->user()->id));
        RateLimiter::for('admin-api', fn (Request $request) => Limit::perMinute(300)->by('user:'.$request->user()->id));
    }
}
