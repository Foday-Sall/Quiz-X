<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Profile\UpdateAvatarRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** The signed-in user's profile photo. Files are stored on the private disk, never in the database. */
class ProfileController extends Controller
{
    private const AVATAR_DIRECTORY = 'avatars';

    public function updateAvatar(UpdateAvatarRequest $request): JsonResponse
    {
        $user = $request->user();
        $path = $request->file('avatar')->store(self::AVATAR_DIRECTORY, 'local');

        $this->deleteAvatarFile($user);
        $user->update(['avatar_path' => $path]);

        return response()->json(['user' => new UserResource($user)]);
    }

    public function destroyAvatar(Request $request): JsonResponse
    {
        $user = $request->user();
        $this->deleteAvatarFile($user);
        $user->update(['avatar_path' => null]);

        return response()->json(['user' => new UserResource($user)]);
    }

    /** Served through a signed link (see UserResource), so an <img> tag can load it without a token. */
    public function avatar(User $user): StreamedResponse
    {
        abort_unless($user->avatar_path && Storage::disk('local')->exists($user->avatar_path), 404);

        return Storage::disk('local')->response($user->avatar_path, null, [
            'Cache-Control' => 'private, max-age=86400',
        ]);
    }

    private function deleteAvatarFile(User $user): void
    {
        if ($user->avatar_path) {
            Storage::disk('local')->delete($user->avatar_path);
        }
    }
}
