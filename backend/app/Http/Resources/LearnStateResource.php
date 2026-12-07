<?php

namespace App\Http\Resources;

use App\Models\LearnState;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin LearnState */
class LearnStateResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'hearts' => $this->hearts,
            'heartsRefillFrom' => $this->hearts_refill_from,
            'xp' => $this->xp,
            'streak' => $this->streak,
            'lastPlayed' => $this->last_played,
            'examSystem' => $this->exam_system,
            'completed' => (object) ($this->completed ?? []),
        ];
    }
}
