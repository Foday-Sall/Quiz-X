<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PaperQuestion extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'subject', 'paper_id', 'passage_id', 'year', 'number', 'section', 'instruction', 'question',
        'options', 'answer', 'explanation', 'topic', 'subtopic', 'local_diagram', 'legacy_id',
    ];

    public function paper(): BelongsTo
    {
        return $this->belongsTo(Paper::class);
    }

    public function passage(): BelongsTo
    {
        return $this->belongsTo(PaperPassage::class, 'passage_id');
    }
}
