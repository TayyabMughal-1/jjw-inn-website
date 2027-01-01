<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BlogAuthor;
use App\Models\BlogPost;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AdminAuthorController extends Controller
{
    public function index(): JsonResponse
    {
        $authors = BlogAuthor::withCount('posts')->orderBy('name')->get()
            ->map(fn (BlogAuthor $author) => $author->toApiArray() + ['posts_count' => $author->posts_count]);

        return response()->json(['data' => $authors]);
    }

    public function store(Request $request): JsonResponse
    {
        return $this->save($request, new BlogAuthor, 201);
    }

    public function update(Request $request, BlogAuthor $author): JsonResponse
    {
        return $this->save($request, $author, 200);
    }

    /** Posts keep the author's name as plain text after the profile is deleted. */
    public function destroy(BlogAuthor $author): JsonResponse
    {
        DB::transaction(function () use ($author): void {
            BlogPost::where('author_id', $author->id)->update(['author_id' => null]);
            $author->delete();
        });

        return response()->json(['message' => 'Author deleted.']);
    }

    private function save(Request $request, BlogAuthor $author, int $status): JsonResponse
    {
        $link = ['nullable', 'url:http,https', 'max:500'];
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120', Rule::unique('blog_authors', 'name')->ignore($author->id)],
            'job_title' => ['nullable', 'string', 'max:120'],
            'bio' => ['nullable', 'string', 'max:1000'],
            'photo' => ['nullable', 'string', 'max:2048', 'regex:~^(https?://|/(?!/))~i'],
            'website_url' => $link,
            'instagram_url' => $link,
            'linkedin_url' => $link,
            'is_default' => ['sometimes', 'boolean'],
        ]);

        DB::transaction(function () use ($author, $data): void {
            $author->fill($data)->save();
            if ($author->is_default) BlogAuthor::whereKeyNot($author->id)->update(['is_default' => false]);
            if ($author->wasChanged('name')) BlogPost::where('author_id', $author->id)->update(['author' => $author->name]);
        });

        return response()->json(['data' => $author->fresh()->toApiArray() + ['posts_count' => $author->posts()->count()]], $status);
    }
}
