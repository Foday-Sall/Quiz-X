<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PaperQuestion extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'subject', 'paper_id', 'passage_id', 'year', 'number', 'section', 'instruction', 'question',
        'options', 'answer', 'explanation', 'topic', 'subtopic', 'local_diagram', 'legacy_id',
    ];

    /** Questions that have text and an answer. Only these are shown to players. */
    public function scopeAnswerable(Builder $query): Builder
    {
        return $query
            ->whereRaw("trim(coalesce(question, '')) <> ''")
            ->whereRaw("coalesce(answer, '') <> ''");
    }

    public function scopeForSubject(Builder $query, string $subject): Builder
    {
        return $query->where('subject', $subject);
    }

    /** The options that have text, keyed by letter (A to E). */
    public function optionList(): array
    {
        $raw = json_decode((string) $this->options, true);
        if (! is_array($raw)) {
            return [];
        }

        $options = [];
        foreach (['A', 'B', 'C', 'D', 'E'] as $letter) {
            $text = trim((string) ($raw[$letter] ?? ''));
            if ($text !== '') {
                $options[$letter] = $text;
            }
        }

        return $options;
    }

    /** Position (0-based) of the correct option, or null if the answer letter is not one of the options. */
    public function answerIndex(): ?int
    {
        $index = array_search(strtoupper(trim((string) $this->answer)), array_keys($this->optionList()), true);

        return $index === false ? null : $index;
    }

    public function paper(): BelongsTo
    {
        return $this->belongsTo(Paper::class);
    }

    public function passage(): BelongsTo
    {
        return $this->belongsTo(PaperPassage::class, 'passage_id');
    }
}
