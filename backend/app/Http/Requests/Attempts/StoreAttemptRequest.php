<?php

namespace App\Http\Requests\Attempts;

use Illuminate\Foundation\Http\FormRequest;

class StoreAttemptRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'id' => ['nullable', 'uuid'],
            'subject' => ['required', 'string', 'max:40'],
            'topicId' => ['nullable', 'string', 'max:80'],
            'title' => ['required', 'string', 'max:200'],
            'mode' => ['required', 'in:topic,past-paper,practice'],
            'score' => ['required', 'integer', 'min:0'],
            'totalQuestions' => ['required', 'integer', 'min:1', 'max:1000'],
            'completedAt' => ['required', 'date'],
        ];
    }

    /** The columns to store, named as in the database. */
    public function toModelAttributes(): array
    {
        return [
            'subject' => $this->input('subject'),
            'topic_id' => $this->input('topicId'),
            'title' => $this->input('title'),
            'mode' => $this->input('mode'),
            'score' => $this->integer('score'),
            'total_questions' => $this->integer('totalQuestions'),
            'completed_at' => $this->date('completedAt'),
        ];
    }
}
