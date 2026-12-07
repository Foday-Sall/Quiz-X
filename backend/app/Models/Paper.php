<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Paper extends Model
{
    public $timestamps = false;

    protected $fillable = ['subject', 'year', 'title', 'doc_id', 'question_count'];

    public function questions(): HasMany
    {
        return $this->hasMany(PaperQuestion::class);
    }
}
