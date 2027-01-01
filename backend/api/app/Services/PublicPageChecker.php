<?php

namespace App\Services;

use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Throwable;

/** Checks from the outside whether search engines are able to index a page of the live website. */
class PublicPageChecker
{
    /** @return list<array{label: string, ok: bool, detail: string}> */
    public function check(string $siteUrl, string $path): array
    {
        $url = $siteUrl.$path;
        $page = $this->fetch($url);
        if (!$page) return [$this->result('Page opens on the live site', false, 'The live website could not be reached.')];
        if (!$page->ok()) return [$this->result('Page opens on the live site', false, 'The live website answered with error '.$page->status().'.')];

        $html = $page->body();
        $noindex = stripos($page->header('X-Robots-Tag'), 'noindex') !== false || $this->metaRobotsBlocks($html);
        $canonical = $this->canonical($html);
        $robots = $this->fetch($siteUrl.'/robots.txt');
        $sitemap = $this->fetch($siteUrl.'/sitemap.xml');
        $blocked = $robots?->ok() && $this->robotsBlocks($robots->body(), $path);
        $listed = $sitemap?->ok() && str_contains($sitemap->body(), '<loc>'.htmlspecialchars($url, ENT_XML1).'</loc>');

        return [
            $this->result('Page opens on the live site', true, 'The page answered normally.'),
            $this->result('Search engines are allowed to index it', !$noindex, $noindex ? 'The page has a noindex tag.' : 'No noindex tag was found.'),
            $this->result('Not blocked by robots.txt', !$blocked, $blocked ? 'robots.txt blocks this page.' : 'robots.txt does not block this page.'),
            $this->result('Listed in the sitemap', $listed, $listed ? 'The page is in sitemap.xml.' : 'The page was not found in sitemap.xml.'),
            $this->result('Canonical link points to this page', $canonical === null || $canonical === $url, $canonical === null ? 'No canonical link is set.' : 'Canonical: '.$canonical),
        ];
    }

    private function fetch(string $url): ?Response
    {
        try {
            return Http::timeout(10)->withUserAgent('JJWInnIndexCheck/1.0')->get($url);
        } catch (Throwable) {
            return null;
        }
    }

    private function metaRobotsBlocks(string $html): bool
    {
        preg_match_all('/<meta\b[^>]*>/i', $html, $tags);
        foreach ($tags[0] as $tag) {
            if (preg_match('/name=["\'](robots|googlebot)["\']/i', $tag) && preg_match('/content=["\'][^"\']*\b(noindex|none)\b/i', $tag)) return true;
        }

        return false;
    }

    private function canonical(string $html): ?string
    {
        preg_match_all('/<link\b[^>]*>/i', $html, $tags);
        foreach ($tags[0] as $tag) {
            if (preg_match('/rel=["\']canonical["\']/i', $tag) && preg_match('/href=["\']([^"\']+)["\']/i', $tag, $href)) return html_entity_decode($href[1]);
        }

        return null;
    }

    /** Simple check: Disallow rules for all crawlers or Googlebot that are a prefix of the path. */
    private function robotsBlocks(string $robots, string $path): bool
    {
        $applies = false;
        $lastWasAgent = false;
        foreach (preg_split('/\R/', $robots) as $line) {
            if (!preg_match('/^\s*(user-agent|disallow)\s*:\s*([^#]*)/i', $line, $match)) continue;
            $value = trim($match[2]);
            if (strtolower($match[1]) === 'user-agent') {
                $matches = in_array(strtolower($value), ['*', 'googlebot'], true);
                $applies = $lastWasAgent ? $applies || $matches : $matches;
                $lastWasAgent = true;
                continue;
            }
            $lastWasAgent = false;
            if ($applies && $value !== '' && str_starts_with($path, rtrim($value, '*'))) return true;
        }

        return false;
    }

    private function result(string $label, bool $ok, string $detail): array
    {
        return compact('label', 'ok', 'detail');
    }
}
