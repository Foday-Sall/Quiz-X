<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Attempt;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AttemptController extends Controller
{
    /** The signed-in user's most recent quizzes, newest first. */
    public function index(Request $request): JsonResponse
    {
        $items = Attempt::where('user_id', $request->user()->id)
            ->orderByDesc('completed_at')
            ->limit(30)
            ->get()
            ->map(fn (Attempt $a) => $this->toJson($a))
            ->values();

        return response()->json($items);
    }

    /** Saves one finished quiz. A client-made id is kept so retries do not create duplicates. */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'id' => ['nullable', 'uuid'],
            'subject' => ['required', 'string', 'max:40'],
            'topicId' => ['nullable', 'string', 'max:80'],
            'title' => ['required', 'string', 'max:200'],
            'mode' => ['required', 'in:topic,past-paper,practice'],
            'score' => ['required', 'integer', 'min:0'],
            'totalQuestions' => ['required', 'integer', 'min:1', 'max:1000'],
            'completedAt' => ['required', 'date'],
        ]);

        $userId = $request->user()->id;
        $existing = isset($data['id']) ? Attempt::find($data['id']) : null;

        // A resent attempt returns the stored row. An id owned by another account gets a fresh one instead.
        if ($existing?->user_id === $userId) {
            return response()->json($this->toJson($existing));
        }

        $attempt = Attempt::create([
            'id' => $existing ? (string) Str::uuid() : ($data['id'] ?? (string) Str::uuid()),
            'user_id' => $userId,
            'subject' => $data['subject'],
            'topic_id' => $data['topicId'] ?? null,
            'title' => $data['title'],
            'mode' => $data['mode'],
            'score' => $data['score'],
            'total_questions' => $data['totalQuestions'],
            'completed_at' => $data['completedAt'],
        ]);

        return response()->json($this->toJson($attempt), 201);
    }

    private function toJson(Attempt $a): array
    {
        return [
            'id' => $a->id,
            'subject' => $a->subject,
            'topicId' => $a->topic_id ?: null,
            'title' => $a->title,
            'mode' => $a->mode,
            'score' => $a->score,
            'totalQuestions' => $a->total_questions,
            'completedAt' => $a->completed_at->toIso8601String(),
        ];
    }
}
