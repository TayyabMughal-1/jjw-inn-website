<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/** Asks the Google Search Console URL Inspection API whether Google has indexed a page. */
class GoogleIndexInspector
{
    private const TOKEN_URL = 'https://oauth2.googleapis.com/token';

    private const INSPECT_URL = 'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect';

    private const SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';

    public function isConfigured(): bool
    {
        return $this->property() !== '' && $this->key() !== null;
    }

    /** The address to add as a user in Search Console. */
    public function serviceAccountEmail(): ?string
    {
        return $this->key()['client_email'] ?? null;
    }

    public function property(): string
    {
        return (string) config('blog-admin.google_property');
    }

    /** @return array{status: string, coverage: ?string, last_crawl_at: ?string, google_canonical: ?string, link: ?string} */
    public function inspect(string $url): array
    {
        $response = Http::withToken($this->accessToken())->acceptJson()->timeout(30)
            ->post(self::INSPECT_URL, ['inspectionUrl' => $url, 'siteUrl' => $this->property(), 'languageCode' => 'en-US']);

        if ($response->status() === 403) throw new RuntimeException('Google refused access. In Search Console, add '.$this->serviceAccountEmail().' as a user of '.$this->property().'.');
        if ($response->status() === 429) throw new RuntimeException('The Google daily check limit is used up. Try again tomorrow.');
        if ($response->failed()) throw new RuntimeException('Google could not check this page (error '.$response->status().').');

        $result = $response->json('inspectionResult.indexStatusResult', []);

        return [
            'status' => match ($result['verdict'] ?? '') {
                'PASS', 'PARTIAL' => 'indexed',
                'FAIL', 'NEUTRAL' => 'not_indexed',
                default => 'unknown',
            },
            'coverage' => $result['coverageState'] ?? null,
            'last_crawl_at' => $result['lastCrawlTime'] ?? null,
            'google_canonical' => $result['googleCanonical'] ?? null,
            'link' => $response->json('inspectionResult.inspectionResultLink'),
        ];
    }

    private function accessToken(): string
    {
        $key = $this->key() ?? throw new RuntimeException('Google Search Console is not connected.');

        return Cache::remember('google-index-token:'.hash('sha256', $key['private_key']), now()->addMinutes(50), function () use ($key): string {
            $encode = fn (string $value): string => rtrim(strtr(base64_encode($value), '+/', '-_'), '=');
            $unsigned = $encode(json_encode(['alg' => 'RS256', 'typ' => 'JWT'])).'.'.$encode(json_encode([
                'iss' => $key['client_email'], 'scope' => self::SCOPE, 'aud' => self::TOKEN_URL, 'iat' => time(), 'exp' => time() + 3600,
            ]));
            if (!@openssl_sign($unsigned, $signature, $key['private_key'], OPENSSL_ALGO_SHA256)) {
                throw new RuntimeException('The Google key file is not valid. Download a new JSON key.');
            }

            $response = Http::asForm()->timeout(20)->post(self::TOKEN_URL, [
                'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
                'assertion' => $unsigned.'.'.$encode($signature),
            ]);

            return $response->json('access_token') ?? throw new RuntimeException('Google did not accept the key file. Download a new JSON key.');
        });
    }

    private function key(): ?array
    {
        $file = (string) config('blog-admin.google_key_file');
        if ($file === '' || !is_file($file)) return null;
        $key = json_decode((string) file_get_contents($file), true);

        return is_array($key) && !empty($key['client_email']) && !empty($key['private_key']) ? $key : null;
    }
}
