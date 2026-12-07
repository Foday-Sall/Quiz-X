<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_creates_user_hashes_password_and_returns_token(): void
    {
        $res = $this->postJson('/api/auth/register', [
            'name' => '  Aminata ', 'email' => 'Aminata@Example.com', 'password' => 'secret-pass',
        ]);

        $res->assertCreated()
            ->assertJsonPath('user.name', 'Aminata')
            ->assertJsonPath('user.email', 'aminata@example.com')
            ->assertJsonStructure(['token']);

        $user = User::where('email', 'aminata@example.com')->firstOrFail();
        $this->assertNotSame('secret-pass', $user->password);
        $this->assertTrue(Hash::check('secret-pass', $user->password));
    }

    public function test_register_rejects_duplicate_email_and_short_password(): void
    {
        User::factory()->create(['email' => 'dup@example.com']);

        $this->postJson('/api/auth/register', ['name' => 'A', 'email' => 'dup@example.com', 'password' => 'long-enough'])
            ->assertUnprocessable()->assertJsonValidationErrors('email');

        $this->postJson('/api/auth/register', ['name' => 'B', 'email' => 'new@example.com', 'password' => 'short'])
            ->assertUnprocessable()->assertJsonValidationErrors('password');
    }

    public function test_login_returns_token_and_wrong_password_gets_the_same_message_as_before(): void
    {
        User::factory()->create(['email' => 'user@example.com', 'password' => 'correct-pass']);

        $this->postJson('/api/auth/login', ['email' => 'user@example.com', 'password' => 'correct-pass'])
            ->assertOk()->assertJsonStructure(['user', 'token']);

        $this->postJson('/api/auth/login', ['email' => 'user@example.com', 'password' => 'wrong-pass'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'These credentials do not match our records.');

        $this->postJson('/api/auth/login', ['email' => 'nobody@example.com', 'password' => 'x'])
            ->assertUnprocessable();
    }

    public function test_me_requires_a_token_and_logout_revokes_it(): void
    {
        $this->getJson('/api/auth/me')->assertUnauthorized();

        $token = $this->postJson('/api/auth/register', ['name' => 'C', 'email' => 'c@example.com', 'password' => 'password-1'])
            ->json('token');

        $this->withToken($token)->getJson('/api/auth/me')->assertOk()->assertJsonPath('user.email', 'c@example.com');
        $this->withToken($token)->postJson('/api/auth/logout')->assertOk();

        app('auth')->forgetGuards();
        $this->withToken($token)->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_forgot_password_answers_the_same_for_unknown_emails(): void
    {
        User::factory()->create(['email' => 'known@example.com']);

        $known = $this->postJson('/api/auth/forgot-password', ['email' => 'known@example.com']);
        $unknown = $this->postJson('/api/auth/forgot-password', ['email' => 'unknown@example.com']);

        $known->assertOk();
        $unknown->assertOk();
        $this->assertSame($known->json('message'), $unknown->json('message'));
    }

    public function test_reset_password_with_a_valid_broker_token_changes_the_password(): void
    {
        $user = User::factory()->create(['email' => 'reset@example.com', 'password' => 'old-password']);
        $token = Password::broker()->createToken($user);

        $this->postJson('/api/auth/reset-password', [
            'token' => $token, 'email' => 'reset@example.com', 'password' => 'brand-new-pass',
        ])->assertOk();

        $this->assertTrue(Hash::check('brand-new-pass', $user->fresh()->password));
    }

    public function test_reset_password_rejects_a_bad_token(): void
    {
        User::factory()->create(['email' => 'bad@example.com']);

        $this->postJson('/api/auth/reset-password', [
            'token' => 'not-a-real-token', 'email' => 'bad@example.com', 'password' => 'brand-new-pass',
        ])->assertUnprocessable()->assertJsonValidationErrors('token');
    }
}
