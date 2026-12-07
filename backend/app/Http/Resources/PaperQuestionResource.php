<?php

namespace App\Http\Resources;

use App\Models\PaperQuestion;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/**
 * A past-paper question. Answers and explanations are only included after `withAnswers()`,
 * so practice rounds never send the correct answer to the device.
 *
 * @mixin PaperQuestion
 */
class PaperQuestionResource extends JsonResource
{
    private const IMAGE_TYPES = ['jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'];

    private bool $includeAnswers = false;

    public function withAnswers(): static
    {
        $this->includeAnswers = true;

        return $this;
    }

    public function toArray(Request $request): array
    {
        $options = $this->optionList();

        return [
            'id' => $this->id,
            'subject' => $this->subject,
            'year' => $this->year,
            'number' => $this->number,
            'section' => $this->section ?? '',
            'instruction' => $this->instruction ?? '',
            'question' => $this->question ?? '',
            'topic' => $this->topic ?? '',
            'subtopic' => $this->subtopic ?? '',
            ...($this->includeAnswers
                ? [
                    'options' => array_values($options),
                    'answer' => $this->answerIndex(),
                    'explanation' => (string) $this->explanation,
                ]
                : [
                    'options' => collect($options)->map(fn (string $text, string $letter) => ['letter' => $letter, 'text' => $text])->values(),
                ]),
            ...(($image = $this->diagramDataUri()) ? ['image' => $image] : []),
            ...($this->passage
                ? ['passage' => ['id' => $this->passage->id, 'section' => $this->passage->section ?? '', 'text' => $this->passage->text ?? '']]
                : []),
        ];
    }

    /** A diagram saved for the question, sent as a data URI (the stored file is never read from the database). */
    private function diagramDataUri(): ?string
    {
        if (! $this->local_diagram) {
            return null;
        }
        $type = self::IMAGE_TYPES[strtolower(pathinfo($this->local_diagram, PATHINFO_EXTENSION))] ?? null;
        $path = 'papers/diagrams/'.basename($this->local_diagram);
        if (! $type || ! Storage::disk('local')->exists($path)) {
            return null;
        }

        return 'data:'.$type.';base64,'.base64_encode(Storage::disk('local')->get($path));
    }
}
