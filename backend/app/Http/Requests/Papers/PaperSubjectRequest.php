<?php

namespace App\Http\Requests\Papers;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Base for every papers request: the subject must be a known one. */
class PaperSubjectRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'subject' => ['required', 'string', 'regex:/^[a-z0-9]{2,40}$/', Rule::exists('papers', 'subject')],
        ];
    }
}
