<?php

namespace App\Http\Requests\Progress;

use Illuminate\Foundation\Http\FormRequest;

class UpdateProgressRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'hearts' => ['required', 'integer', 'between:0,99'],
            'heartsRefillFrom' => ['nullable', 'integer', 'min:0'],
            'xp' => ['required', 'integer', 'min:0'],
            'streak' => ['required', 'integer', 'min:0'],
            'lastPlayed' => ['nullable', 'string', 'max:10'],
            'examSystem' => ['nullable', 'in:gabece,wassce'],
            'completed' => ['nullable', 'array', 'max:500'],
            'completed.*' => ['numeric', 'between:0,100'],
        ];
    }

    /** The columns to store, named as in the database. */
    public function toModelAttributes(): array
    {
        return [
            'hearts' => $this->integer('hearts'),
            'hearts_refill_from' => $this->input('heartsRefillFrom'),
            'xp' => $this->integer('xp'),
            'streak' => $this->integer('streak'),
            'last_played' => $this->input('lastPlayed'),
            'exam_system' => $this->input('examSystem'),
            'completed' => $this->input('completed', []),
        ];
    }
}
