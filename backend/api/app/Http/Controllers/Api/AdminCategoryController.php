<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BlogCategory;
use App\Models\BlogPost;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AdminCategoryController extends Controller
{
    public function index(): JsonResponse
    {
        $categories = BlogCategory::query()
            ->withCount([
                'posts',
                'posts as published_posts_count' => fn ($query) => $query->where('status', 'published'),
                'posts as draft_posts_count' => fn ($query) => $query->where('status', 'draft'),
            ])
            ->orderBy('name')
            ->get()
            ->map(fn (BlogCategory $category): array => $this->toApiArray($category));

        return response()->json(['data' => $categories]);
    }

    public function store(Request $request): JsonResponse
    {
        $request->merge(['name' => trim((string) $request->input('name', ''))]);
        $data = $request->validate(['name' => ['required', 'string', 'max:80', Rule::unique('blog_categories', 'name')]]);
        $category = BlogCategory::create($data);
        return response()->json(['data' => $this->toApiArray($category)], 201);
    }

    public function update(Request $request, BlogCategory $category): JsonResponse
    {
        $request->merge(['name' => trim((string) $request->input('name', ''))]);
        $data = $request->validate(['name' => ['required', 'string', 'max:80', Rule::unique('blog_categories', 'name')->ignore($category->id)]]);

        DB::transaction(function () use ($category, $data): void {
            BlogPost::where('category', $category->name)->update(['category' => $data['name']]);
            $category->update($data);
        });

        return response()->json(['data' => $this->toApiArray($category->fresh())]);
    }

    public function destroy(BlogCategory $category): JsonResponse
    {
        if ($category->posts()->exists()) {
            return response()->json(['message' => 'This category still has posts. Move or remove those posts before deleting it.'], 409);
        }
        $category->delete();
        return response()->json(['message' => 'Category deleted.']);
    }

    private function toApiArray(BlogCategory $category): array
    {
        return [
            'id' => $category->id,
            'name' => $category->name,
            'posts_count' => (int) ($category->posts_count ?? 0),
            'published_posts_count' => (int) ($category->published_posts_count ?? 0),
            'draft_posts_count' => (int) ($category->draft_posts_count ?? 0),
        ];
    }
}
