<?php

namespace App\Http\Resources;

use App\Models\Attempt;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Attempt */
class AttemptResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'subject' => $this->subject,
            'topicId' => $this->topic_id ?: null,
            'title' => $this->title,
            'mode' => $this->mode,
            'score' => $this->score,
            'totalQuestions' => $this->total_questions,
            'completedAt' => $this->completed_at->toIso8601String(),
        ];
    }
}
