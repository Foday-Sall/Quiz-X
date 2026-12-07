<?php

namespace App\Http\Requests\Papers;

class PaperQuestionsRequest extends PaperSubjectRequest
{
    public function rules(): array
    {
        return parent::rules() + [
            'paper' => ['required', 'integer'],
        ];
    }
}
