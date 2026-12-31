<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Storage;

class BlogPost extends Model
{
    protected $fillable = [
        'title', 'slug', 'excerpt', 'body', 'read_minutes', 'category', 'cover_image',
        'cover_image_alt', 'author', 'status', 'published_at', 'featured',
        'tags', 'meta_title', 'meta_description', 'canonical_url',
    ];

    protected function casts(): array
    {
        return ['published_at' => 'datetime', 'featured' => 'boolean', 'tags' => 'array'];
    }

    protected static function booted(): void
    {
        static::saving(function (BlogPost $post): void {
            if ($post->status === 'published' && !$post->published_at) {
                $post->published_at = now();
            }
        });
    }

    public function toApiArray(): array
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
