<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BlogPost;
use App\Services\GoogleIndexInspector;
use App\Services\PublicPageChecker;
use Illuminate\Http\JsonResponse;
use RuntimeException;
use Throwable;

class IndexCheckController extends Controller
{
    public function store(BlogPost $post, GoogleIndexInspector $google, PublicPageChecker $pages): JsonResponse
    {
        if (!$post->isPublic()) return response()->json(['message' => 'Publish this post first. Google cannot index a draft or a scheduled post.'], 422);

        $url = $post->publicUrl();
        $report = ['url' => $url, 'google_connected' => $google->isConfigured(), 'google_error' => null, 'google' => null];
        if ($report['google_connected']) {
            try {
                $report['google'] = $google->inspect($url);
            } catch (RuntimeException $exception) {
                // Laravel's connection errors are not RuntimeExceptions we wrote, so do not show their raw text.
                $report['google_error'] = get_class($exception) === RuntimeException::class ? $exception->getMessage() : 'Google could not be reached.';
            } catch (Throwable $exception) {
                report($exception);
                $report['google_error'] = 'Google could not be reached.';
            }
        }
        $report['checks'] = $pages->check((string) config('blog-admin.site_url'), '/blog/'.$post->slug);

        // Keep updated_at as it is: checking a post is not an edit.
        BlogPost::withoutTimestamps(fn () => $post->forceFill([
            'index_status' => $report['google']['status'] ?? 'unknown',
            'index_report' => $report,
            'index_checked_at' => now(),
        ])->save());

        return response()->json(['data' => $post->toApiArray()]);
    }

    public function googleStatus(GoogleIndexInspector $google): JsonResponse
    {
        return response()->json(['data' => [
            'connected' => $google->isConfigured(),
            'service_account' => $google->serviceAccountEmail(),
            'property' => $google->property(),
            'site_url' => config('blog-admin.site_url'),
        ]]);
    }
}
