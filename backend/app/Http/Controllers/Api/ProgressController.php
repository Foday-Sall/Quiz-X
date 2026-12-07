<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Progress\UpdateProgressRequest;
use App\Http\Resources\LearnStateResource;
use App\Models\LearnState;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** One progress summary per account: hearts, XP, streak, exam choice and best score per topic. */
class ProgressController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $state = LearnState::firstOrCreate(['user_id' => $request->user()->id])->refresh();

        return response()->json(new LearnStateResource($state));
    }

    public function update(UpdateProgressRequest $request): JsonResponse
    {
        $state = LearnState::updateOrCreate(
            ['user_id' => $request->user()->id],
            $request->toModelAttributes(),
        );

        return response()->json(new LearnStateResource($state));
    }
}
