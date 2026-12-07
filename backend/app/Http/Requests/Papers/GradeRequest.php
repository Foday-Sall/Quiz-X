<?php

namespace App\Http\Requests\Papers;

class GradeRequest extends PaperSubjectRequest
{
    public function rules(): array
    {
        return parent::rules() + [
            'id' => ['required', 'integer'],
            'choice' => ['required', 'string', 'max:2'],
        ];
    }
}
