<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LearnState extends Model
{
    protected $fillable = [
        'user_id', 'hearts', 'hearts_refill_from', 'xp', 'streak', 'last_played', 'exam_system', 'completed',
    ];

    protected function casts(): array
    {
        return ['completed' => 'array'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
