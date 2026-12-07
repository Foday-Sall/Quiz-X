<?php

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\URL;

/** @mixin User */
class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'name' => $this->name,
            'email' => $this->email,
            'avatarUrl' => $this->avatar_path ? $this->avatarUrl() : null,
        ];
    }

    /**
     * A signed link to the photo. The version changes with the file, so a replaced photo is never served from cache.
     */
    private function avatarUrl(): string
    {
        return URL::signedRoute('profile.avatar', [
            'user' => $this->id,
            'v' => substr(md5($this->avatar_path), 0, 8),
        ]);
    }
}
