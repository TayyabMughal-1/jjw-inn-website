<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\GuestReview;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class GuestReviewController extends Controller
{
    /** Public list used by the homepage. */
    public function index(): JsonResponse
    {
        $reviews = GuestReview::where('status', 'published')->orderBy('sort_order')->orderByDesc('id')->limit(30)->get();

        return response()->json(['data' => $reviews->map(fn (GuestReview $review) => $review->only(['id', 'guest_name', 'label', 'rating', 'body']))]);
    }

    public function adminIndex(): JsonResponse
    {
        $reviews = GuestReview::orderBy('sort_order')->orderByDesc('id')->get();

        return response()->json(['data' => $reviews->map(fn (GuestReview $review) => $review->toApiArray())]);
    }

    public function store(Request $request): JsonResponse
    {
        $review = GuestReview::create($this->validated($request));

        return response()->json(['data' => $review->fresh()->toApiArray()], 201);
    }

    public function update(Request $request, GuestReview $review): JsonResponse
    {
        $review->update($this->validated($request));

        return response()->json(['data' => $review->fresh()->toApiArray()]);
    }

    public function destroy(GuestReview $review): JsonResponse
    {
        $review->delete();

        return response()->json(['message' => 'Review deleted.']);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'guest_name' => ['required', 'string', 'max:120'],
            'label' => ['nullable', 'string', 'max:120'],
            'rating' => ['required', 'integer', 'between:1,5'],
            'body' => ['required', 'string', 'max:2000'],
            'status' => ['required', Rule::in(['published', 'hidden'])],
            'sort_order' => ['sometimes', 'integer', 'between:0,9999'],
        ]);
    }
}
