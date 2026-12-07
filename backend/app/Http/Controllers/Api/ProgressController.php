<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LearnState;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** One progress summary per account (hearts, XP, streak, exam choice, best scores per topic). */
class ProgressController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $state = LearnState::firstOrCreate(['user_id' => $request->user()->id])->refresh();

        return response()->json($this->toJson($state));
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'hearts' => ['required', 'integer', 'between:0,99'],
            'heartsRefillFrom' => ['nullable', 'integer', 'min:0'],
            'xp' => ['required', 'integer', 'min:0'],
            'streak' => ['required', 'integer', 'min:0'],
            'lastPlayed' => ['nullable', 'string', 'max:10'],
            'examSystem' => ['nullable', 'in:gabece,wassce'],
            'completed' => ['nullable', 'array', 'max:500'],
            'completed.*' => ['numeric', 'between:0,100'],
        ]);

        $state = LearnState::updateOrCreate(['user_id' => $request->user()->id], [
            'hearts' => $data['hearts'],
            'hearts_refill_from' => $data['heartsRefillFrom'] ?? null,
            'xp' => $data['xp'],
            'streak' => $data['streak'],
            'last_played' => $data['lastPlayed'] ?? null,
            'exam_system' => $data['examSystem'] ?? null,
            'completed' => $data['completed'] ?? [],
        ]);

        return response()->json($this->toJson($state));
    }

    private function toJson(LearnState $state): array
    {
        return [
            'hearts' => $state->hearts,
            'heartsRefillFrom' => $state->hearts_refill_from,
            'xp' => $state->xp,
            'streak' => $state->streak,
            'lastPlayed' => $state->last_played,
            'examSystem' => $state->exam_system,
            'completed' => (object) ($state->completed ?? []),
        ];
    }
}
