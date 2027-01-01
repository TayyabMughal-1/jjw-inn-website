<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BlogAuthor;
use App\Models\BlogCategory;
use App\Models\BlogPost;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class BlogPostController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = BlogPost::with('authorProfile')->where('status', 'published')->whereNotNull('published_at')->where('published_at', '<=', now());

        if ($request->filled('category')) $query->where('category', $request->string('category')->toString());
        if ($request->filled('search')) {
            $search = '%'.$request->string('search')->toString().'%';
            $query->where(fn ($builder) => $builder->where('title', 'like', $search)->orWhere('slug', 'like', $search));
        }

        $query->orderByDesc('published_at')->orderByDesc('created_at');
        $page = $query->paginate(min(max((int) $request->query('per_page', 12), 1), 100));

        return response()->json([
            'data' => $page->getCollection()->map(fn (BlogPost $post) => $post->toPublicArray())->values(),
            'meta' => ['current_page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'per_page' => $page->perPage(), 'total' => $page->total()],
        ]);
    }

    public function show(string $slug): JsonResponse
    {
        $post = BlogPost::where('slug', $slug)->where('status', 'published')->whereNotNull('published_at')->where('published_at', '<=', now())->firstOrFail();
        return response()->json(['data' => $post->toPublicArray()]);
    }

    public function adminShow(BlogPost $post): JsonResponse
    {
        return response()->json(['data' => $post->toApiArray()]);
    }

    public function adminIndex(Request $request): JsonResponse
    {
        $query = BlogPost::with('authorProfile');
        if ($request->filled('status') && in_array($request->string('status')->toString(), ['draft', 'published'], true)) {
            $query->where('status', $request->string('status')->toString());
        }
        if ($request->filled('category')) $query->where('category', $request->string('category')->toString());
        if ($request->filled('search')) {
            $search = '%'.$request->string('search')->toString().'%';
            $query->where(fn ($builder) => $builder->where('title', 'like', $search)->orWhere('slug', 'like', $search));
        }

        $query->orderByDesc('updated_at');
        $page = $query->paginate(min(max((int) $request->query('per_page', 50), 1), 100));
        return response()->json([
            'data' => $page->getCollection()->map(fn (BlogPost $post) => $post->toApiArray())->values(),
            'meta' => ['current_page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'per_page' => $page->perPage(), 'total' => $page->total()],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $data['slug'] = $this->uniqueSlug(($data['slug'] ?? '') ?: $data['title']);
        $data['body'] = $this->cleanBody($data['body'] ?? '');
        $post = DB::transaction(function () use ($data): BlogPost {
            BlogCategory::firstOrCreate(['name' => $data['category']]);
            return BlogPost::create($data);
        });
        return response()->json(['data' => $post->fresh()->toApiArray()], 201);
    }

    public function update(Request $request, BlogPost $post): JsonResponse
    {
        $data = $this->validated($request, $post);
        $data['slug'] = $this->uniqueSlug(($data['slug'] ?? '') ?: $data['title'], $post->id);
        if (array_key_exists('body', $data)) {
            $data['body'] = $this->cleanBody($data['body'] ?? '');
            if (!array_key_exists('read_minutes', $data)) $data['read_minutes'] = null;
        }
        DB::transaction(function () use ($post, $data): void {
            BlogCategory::firstOrCreate(['name' => $data['category']]);
            $post->update($data);
        });
        return response()->json(['data' => $post->fresh()->toApiArray()]);
    }

    public function destroy(BlogPost $post): JsonResponse
    {
        if ($post->cover_image) {
            $path = parse_url($post->cover_image, PHP_URL_PATH) ?: $post->cover_image;
            $path = preg_replace('#^/storage/#', '', $path) ?? $path;
            $usedElsewhere = BlogPost::whereKeyNot($post->id)->where(fn ($query) => $query->where('cover_image', 'like', '%'.basename($path))->orWhere('body', 'like', '%'.basename($path).'%'))->exists();
            if (!$usedElsewhere && str_starts_with($path, 'blog-covers/') && !str_contains($path, '..')) Storage::disk('public')->delete($path);
        }
        $post->delete();
        return response()->json(['message' => 'Blog post deleted.']);
    }

    public function upload(Request $request): JsonResponse
    {
        $validated = $request->validate(['image' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:8192', 'dimensions:max_width=10000,max_height=10000']]);
        $path = $validated['image']->store('blog-covers', 'public');
        return response()->json(['data' => ['path' => $path, 'url' => url(Storage::disk('public')->url($path))]], 201);
    }

    public function categories(): JsonResponse
    {
        $categories = BlogCategory::orderBy('name')->pluck('name');
        return response()->json(['data' => $categories]);
    }

    private function validated(Request $request, ?BlogPost $post = null): array
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'slug' => ['nullable', 'string', 'max:190', Rule::unique('blog_posts', 'slug')->ignore($post?->id)],
            'excerpt' => ['nullable', 'string', 'max:500'],
            'body' => ['nullable', 'string', 'max:100000'],
            'content' => ['nullable', 'string', 'max:100000'],
            'read_minutes' => ['nullable', 'integer', 'min:1', 'max:90'],
            'category' => ['required', 'string', 'max:80'],
            'cover_image' => ['nullable', 'string', 'max:2048', 'regex:~^(https?://|/(?!/)|blog-covers/)~i'],
            'cover_image_alt' => ['nullable', 'string', 'max:200'],
            'author' => ['nullable', 'string', 'max:120'],
            'author_id' => ['nullable', 'integer', Rule::exists('blog_authors', 'id')],
            'status' => ['required', Rule::in(['draft', 'published'])],
            'featured' => ['sometimes', 'boolean'],
            'tags' => ['nullable', 'array', 'max:20'],
            'tags.*' => ['string', 'max:60'],
            'meta_title' => ['nullable', 'string', 'max:60'],
            'meta_description' => ['nullable', 'string', 'max:320'],
            'canonical_url' => ['nullable', 'url:http,https', 'max:2048'],
            'published_at' => ['nullable', 'date'],
        ]);
        // 'content' is another name for 'body'. When neither is sent, an update keeps the saved article text.
        if (!array_key_exists('body', $data) && array_key_exists('content', $data)) $data['body'] = $data['content'];
        unset($data['content']);

        if (!empty($data['author_id'])) $data['author'] = BlogAuthor::findOrFail($data['author_id'])->name;
        elseif (array_key_exists('author', $data) && blank($data['author'])) $data['author'] = 'JJW Inn';

        return $data;
    }

    private function uniqueSlug(string $value, ?int $ignoreId = null): string
    {
        $base = Str::slug($value) ?: 'blog-post';
        $slug = $base;
        $count = 2;
        while (BlogPost::where('slug', $slug)->when($ignoreId, fn ($query) => $query->whereKeyNot($ignoreId))->exists()) {
            $slug = $base.'-'.$count++;
        }
        return $slug;
    }

    private function cleanBody(string $html): string
    {
        $previousErrors = libxml_use_internal_errors(true);
        try {
            $document = new \DOMDocument('1.0', 'UTF-8');
            $document->loadHTML('<?xml encoding="UTF-8"><div id="blog-body-root">'.$html.'</div>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD);
            $root = $document->getElementsByTagName('div')->item(0);
            if (!$root) return '';
            $this->sanitizeBodyChildren($root);
            $clean = '';
            foreach ($root->childNodes as $child) $clean .= $document->saveHTML($child);
            return $clean;
        } finally {
            libxml_clear_errors();
            libxml_use_internal_errors($previousErrors);
        }
    }

    private function sanitizeBodyChildren(\DOMNode $parent): void
    {
        $allowed = ['p', 'br', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li', 'blockquote', 'footer', 'a', 'img', 'hr', 'div', 'section', 'article', 'span', 'figure', 'figcaption', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'sup', 'sub', 'code', 'pre', 'style'];
        $removeWithContents = ['script', 'iframe', 'object', 'embed', 'svg', 'math', 'template', 'form', 'input', 'button', 'video', 'audio', 'link', 'meta', 'base'];
        for ($node = $parent->firstChild; $node;) {
            $next = $node->nextSibling;
            if (!$node instanceof \DOMElement) {
                if ($node->nodeType === XML_COMMENT_NODE) $parent->removeChild($node);
                $node = $next;
                continue;
            }

            $tag = strtolower($node->tagName);
            if (in_array($tag, $removeWithContents, true)) {
                $parent->removeChild($node);
                $node = $next;
                continue;
            }
            if (!in_array($tag, $allowed, true)) {
                // Clean the children first: they move up into the parent and are not visited again.
                $this->sanitizeBodyChildren($node);
                while ($node->firstChild) $parent->insertBefore($node->firstChild, $node);
                $parent->removeChild($node);
                $node = $next;
                continue;
            }
            if ($tag === 'style') {
                $node->textContent = $this->sanitizeStylesheet($node->textContent);
                if (trim($node->textContent) === '') $parent->removeChild($node);
                $node = $next;
                continue;
            }

            $attributes = [];
            foreach ($node->attributes as $attribute) $attributes[] = $attribute->name;
            foreach ($attributes as $attributeName) {
                $attribute = strtolower($attributeName);
                $value = trim($node->getAttribute($attributeName));
                $keep = false;
                if (in_array($attribute, ['class', 'id', 'title'], true)) {
                    $keep = !preg_match('/[<>]/', $value);
                } elseif ($attribute === 'style') {
                    $cleanStyle = $this->sanitizeCssDeclarations($value);
                    if ($cleanStyle !== '') $node->setAttribute('style', $cleanStyle);
                    else $node->removeAttribute($attributeName);
                    continue;
                } elseif ($tag === 'a' && $attribute === 'href') {
                    $keep = preg_match('~^(https?://|mailto:|tel:|/(?!/)|#)~i', $value) === 1;
                } elseif ($tag === 'a' && $attribute === 'target') {
                    $keep = $value === '_blank';
                    if ($keep) $node->setAttribute('rel', 'noopener noreferrer');
                } elseif ($tag === 'img' && in_array($attribute, ['src', 'alt'], true)) {
                    $keep = $attribute === 'alt' || (preg_match('#^(https?://|/(?!/))#i', $value) === 1);
                } elseif (in_array($tag, ['img', 'th', 'td'], true) && in_array($attribute, ['width', 'height', 'colspan', 'rowspan'], true)) {
                    $keep = preg_match('/^\d{1,4}$/', $value) === 1;
                } elseif ($tag === 'th' && $attribute === 'scope') {
                    $keep = in_array($value, ['row', 'col', 'rowgroup', 'colgroup'], true);
                } elseif ($tag === 'a' && $attribute === 'rel' && $node->getAttribute('target') === '_blank') {
                    $keep = true;
                }
                if (!$keep) $node->removeAttribute($attributeName);
            }
            if ($tag === 'a' && $node->getAttribute('target') === '_blank') $node->setAttribute('rel', 'noopener noreferrer');
            $this->sanitizeBodyChildren($node);
            $node = $next;
        }
    }

    private function sanitizeCssDeclarations(string $css): string
    {
        $allowed = ['display', 'width', 'min-width', 'max-width', 'height', 'min-height', 'max-height', 'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'color', 'background', 'background-color', 'font', 'font-family', 'font-size', 'font-style', 'font-weight', 'line-height', 'letter-spacing', 'text-align', 'text-decoration', 'text-transform', 'white-space', 'border', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-color', 'border-width', 'border-style', 'border-radius', 'box-sizing', 'box-shadow', 'gap', 'row-gap', 'column-gap', 'flex', 'flex-direction', 'flex-wrap', 'align-items', 'align-self', 'justify-content', 'grid-template-columns', 'grid-template-rows', 'object-fit', 'overflow', 'list-style', 'list-style-type'];
        $clean = [];
        foreach (explode(';', $css) as $declaration) {
            $split = strpos($declaration, ':');
            if ($split === false) continue;
            $property = strtolower(trim(substr($declaration, 0, $split)));
            $value = trim(substr($declaration, $split + 1));
            if (!in_array($property, $allowed, true) || $value === '' || preg_match('/url\s*\(|expression\s*\(|javascript:|@import|behavior\s*:|-moz-binding|[<>]/i', $value) || str_contains($value, '\\')) continue;
            $clean[] = $property.':'.$value;
        }
        return implode(';', $clean);
    }

    private function sanitizeStylesheet(string $css): string
    {
        $css = preg_replace('#/\*[\s\S]*?\*/#', '', $css) ?? '';
        $clean = [];
        preg_match_all('/([^{}]+)\{([^{}]*)\}/', $css, $rules, PREG_SET_ORDER);
        foreach ($rules as $rule) {
            $selector = trim($rule[1]);
            if ($selector === '' || str_starts_with($selector, '@') || preg_match('/\b(html|body):?|[\\<>]/i', $selector)) continue;
            $declarations = $this->sanitizeCssDeclarations($rule[2]);
            if ($declarations !== '') $clean[] = $selector.'{'.$declarations.'}';
        }
        return implode("\n", $clean);
    }
}
