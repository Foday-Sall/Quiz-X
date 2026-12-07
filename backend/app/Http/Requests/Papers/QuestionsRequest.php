<?php

namespace App\Http\Requests\Papers;

class QuestionsRequest extends PaperSubjectRequest
{
    public function rules(): array
    {
        return parent::rules() + [
            'count' => ['sometimes', 'integer', 'between:1,100'],
            'year' => ['sometimes', 'integer'],
        ];
    }

    public function count(): int
    {
        return $this->integer('count', 10);
    }
}
