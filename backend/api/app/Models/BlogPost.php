<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Storage;

class BlogPost extends Model
{
    protected $fillable = [
        'title', 'slug', 'excerpt', 'body', 'read_minutes', 'category', 'cover_image',
        'cover_image_alt', 'author', 'author_id', 'status', 'published_at', 'featured',
        'tags', 'meta_title', 'meta_description', 'canonical_url',
    ];

    protected function casts(): array
    {
        return ['published_at' => 'datetime', 'featured' => 'boolean', 'tags' => 'array', 'index_report' => 'array', 'index_checked_at' => 'datetime'];
    }

    protected static function booted(): void
    {
        static::saving(function (BlogPost $post): void {
            if ($post->status === 'published' && !$post->published_at) {
                $post->published_at = now();
            }
            // An old index result says nothing about a new address.
            if ($post->exists && $post->isDirty('slug')) {
                $post->forceFill(['index_status' => null, 'index_report' => null, 'index_checked_at' => null]);
            }
        });
    }

    public function authorProfile(): BelongsTo
    {
        return $this->belongsTo(BlogAuthor::class, 'author_id');
    }

    public function isPublic(): bool
    {
        return $this->status === 'published' && $this->published_at !== null && $this->published_at->lte(now());
    }

    public function publicUrl(): string
    {
        return config('blog-admin.site_url').'/blog/'.$this->slug;
    }

    /** Admin version: also holds the index check result. */
    public function toApiArray(): array
    {
        return $this->toPublicArray() + [
            'author_id' => $this->author_id,
            'index_status' => $this->index_status,
            'index_report' => $this->index_report,
            'index_checked_at' => $this->index_checked_at?->toISOString(),
        ];
    }

    public function toPublicArray(): array
    {
        $cover = $this->cover_image;
        if ($cover && !Str::startsWith($cover, ['http://', 'https://', '/'])) {
            $cover = url(Storage::disk('public')->url($cover));
        }

        $wordCount = str_word_count(strip_tags($this->body ?? ''));
        $readMinutes = $this->read_minutes ?: max(1, (int) ceil($wordCount / 200));

        return [
            'id' => $this->id,
            'title' => $this->title,
            'slug' => $this->slug,
            'excerpt' => $this->excerpt,
            'body' => $this->body,
            'content' => $this->body,
            'category' => $this->category,
            'cover_image' => $cover,
            'cover_image_alt' => $this->cover_image_alt,
            'author' => $this->author,
            'author_profile' => $this->authorProfile?->toApiArray(),
            'status' => $this->status,
            'featured' => $this->featured,
            'read_minutes' => $readMinutes,
            'featured_read_minutes' => $this->featured ? max(1, $readMinutes - 1) : null,
            'tags' => $this->tags ?? [],
            'meta_title' => $this->meta_title,
            'meta_description' => $this->meta_description,
            'canonical_url' => $this->canonical_url,
            'published_at' => $this->published_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
