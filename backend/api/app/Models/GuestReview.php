<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GuestReview extends Model
{
    protected $fillable = ['guest_name', 'label', 'rating', 'body', 'status', 'sort_order'];

    protected function casts(): array
    {
        return ['rating' => 'integer', 'sort_order' => 'integer'];
    }

    public function toApiArray(): array
    {
        return $this->only(['id', 'guest_name', 'label', 'rating', 'body', 'status', 'sort_order'])
            + ['updated_at' => $this->updated_at?->toISOString()];
    }
}
