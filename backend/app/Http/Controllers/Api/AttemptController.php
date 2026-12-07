<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Attempts\StoreAttemptRequest;
use App\Http\Resources\AttemptResource;
use App\Models\Attempt;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;

class AttemptController extends Controller
{
    /** The signed-in user's most recent quizzes, newest first. */
    public function index(Request $request): AnonymousResourceCollection
    {
        $attempts = Attempt::where('user_id', $request->user()->id)
            ->latest('completed_at')
            ->limit(30)
            ->get();

        return AttemptResource::collection($attempts);
    }

    /**
     * Saves one finished quiz. A client-made id is kept so retries do not create duplicates.
     * An id that belongs to another account is never reused: a new one is issued instead.
     */
    public function store(StoreAttemptRequest $request): JsonResponse
    {
        $userId = $request->user()->id;
        $clientId = $request->input('id');
        $existing = $clientId ? Attempt::find($clientId) : null;

        if ($existing?->user_id === $userId) {
            return (new AttemptResource($existing))->response();
        }

        $id = ($existing || $clientId === null) ? (string) Str::uuid() : $clientId;
        $attempt = Attempt::create(['id' => $id, 'user_id' => $userId] + $request->toModelAttributes());

        return (new AttemptResource($attempt))->response()->setStatusCode(201);
    }
}
