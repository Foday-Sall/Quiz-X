<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ProfileTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private function photo(string $name = 'me.jpg'): UploadedFile
    {
        $type = str_ends_with($name, '.png') ? 'image/png' : 'image/jpeg';

        return new UploadedFile(base_path('tests/Fixtures/'.($type === 'image/png' ? 'avatar.png' : 'avatar.jpg')), $name, $type, null, true);
    }

    /** @var array<string, string> */
    private array $headers;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');

        $this->user = User::factory()->create();
        $this->headers = ['Authorization' => 'Bearer '.$this->user->createToken('test')->plainTextToken];
    }

    public function test_uploading_a_photo_stores_it_privately_and_returns_a_signed_url(): void
    {
        $res = $this->postJson('/api/profile/avatar', ['avatar' => $this->photo('me.jpg')], $this->headers)
            ->assertOk()
            ->assertJsonStructure(['user' => ['avatarUrl']]);

        $path = $this->user->fresh()->avatar_path;
        $this->assertNotNull($path);
        Storage::disk('local')->assertExists($path);
        $this->assertStringContainsString('signature=', $res->json('user.avatarUrl'));
    }

    public function test_the_signed_url_serves_the_photo_without_a_token(): void
    {
        $this->postJson('/api/profile/avatar', ['avatar' => $this->photo('me.png')], $this->headers)->assertOk();
        $url = $this->user->fresh()->avatar_path ? $this->getJson('/api/auth/me', $this->headers)->json('user.avatarUrl') : null;

        $this->assertNotNull($url);
        $this->app['auth']->forgetGuards();
        $this->get($url)->assertOk()->assertHeader('Content-Type', 'image/png');
    }

    public function test_an_unsigned_avatar_link_is_refused(): void
    {
        $this->postJson('/api/profile/avatar', ['avatar' => $this->photo('me.png')], $this->headers)->assertOk();

        $this->get("/api/profile/avatar/{$this->user->id}")->assertForbidden();
    }

    public function test_only_images_of_allowed_types_and_size_are_accepted(): void
    {
        $this->postJson('/api/profile/avatar', ['avatar' => UploadedFile::fake()->create('notes.pdf', 10, 'application/pdf')], $this->headers)
            ->assertUnprocessable()->assertJsonValidationErrors('avatar');

        $this->postJson('/api/profile/avatar', ['avatar' => UploadedFile::fake()->create('huge.jpg', 3000, 'image/jpeg')], $this->headers)
            ->assertUnprocessable()->assertJsonValidationErrors('avatar');
    }

    public function test_replacing_a_photo_removes_the_old_file(): void
    {
        $this->postJson('/api/profile/avatar', ['avatar' => $this->photo('a.jpg')], $this->headers)->assertOk();
        $first = $this->user->fresh()->avatar_path;

        $this->app['auth']->forgetGuards();
        $this->postJson('/api/profile/avatar', ['avatar' => $this->photo('b.png')], $this->headers)->assertOk();

        Storage::disk('local')->assertMissing($first);
        Storage::disk('local')->assertExists($this->user->fresh()->avatar_path);
    }

    public function test_removing_a_photo_deletes_the_file_and_clears_the_url(): void
    {
        $this->postJson('/api/profile/avatar', ['avatar' => $this->photo('a.jpg')], $this->headers)->assertOk();
        $path = $this->user->fresh()->avatar_path;

        $this->app['auth']->forgetGuards();
        $this->deleteJson('/api/profile/avatar', [], $this->headers)
            ->assertOk()->assertJsonPath('user.avatarUrl', null);

        Storage::disk('local')->assertMissing($path);
        $this->assertNull($this->user->fresh()->avatar_path);
    }

    public function test_profile_photo_endpoints_require_login(): void
    {
        $this->postJson('/api/profile/avatar', [])->assertUnauthorized();
        $this->deleteJson('/api/profile/avatar')->assertUnauthorized();
    }
}
