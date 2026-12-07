<?php

namespace Tests\Feature\Api;

use App\Models\Attempt;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProgressAndAttemptsTest extends TestCase
{
    use RefreshDatabase;

    private function signedIn(): array
    {
        $user = User::factory()->create();
        $token = $user->createToken('test')->plainTextToken;

        return [$user, ['Authorization' => 'Bearer '.$token]];
    }

    public function test_progress_requires_login(): void
    {
        $this->getJson('/api/progress')->assertUnauthorized();
        $this->putJson('/api/progress', [])->assertUnauthorized();
    }

    public function test_progress_starts_with_defaults_and_saves_changes(): void
    {
        [, $headers] = $this->signedIn();

        $this->getJson('/api/progress', $headers)->assertOk()
            ->assertJson(['hearts' => 5, 'xp' => 0, 'streak' => 0, 'examSystem' => null, 'completed' => []]);

        $this->putJson('/api/progress', [
            'hearts' => 3, 'heartsRefillFrom' => 1700000000000, 'xp' => 120, 'streak' => 4,
            'lastPlayed' => '2026-12-07', 'examSystem' => 'wassce', 'completed' => ['maths-algebra' => 80],
        ], $headers)->assertOk()->assertJsonPath('xp', 120);

        $this->getJson('/api/progress', $headers)->assertOk()
            ->assertJsonPath('hearts', 3)
            ->assertJsonPath('heartsRefillFrom', 1700000000000)
            ->assertJsonPath('examSystem', 'wassce')
            ->assertJsonPath('completed.maths-algebra', 80);
    }

    public function test_progress_rejects_invalid_values(): void
    {
        [, $headers] = $this->signedIn();

        $this->putJson('/api/progress', ['hearts' => 999, 'xp' => 0, 'streak' => 0, 'examSystem' => 'nope'], $headers)
            ->assertUnprocessable()->assertJsonValidationErrors(['hearts', 'examSystem']);
    }

    public function test_progress_is_private_to_each_account(): void
    {
        [, $a] = $this->signedIn();
        [, $b] = $this->signedIn();

        $this->putJson('/api/progress', ['hearts' => 1, 'xp' => 999, 'streak' => 1], $a)->assertOk();

        $this->app['auth']->forgetGuards(); // each request in production is a fresh login; reset the test's cached user
        $this->getJson('/api/progress', $b)->assertOk()->assertJsonPath('xp', 0);
    }

    public function test_attempts_are_saved_listed_newest_first_and_limited_to_30(): void
    {
        [$user, $headers] = $this->signedIn();

        $this->postJson('/api/attempts', [
            'subject' => 'maths', 'topicId' => 'algebra', 'title' => 'Algebra', 'mode' => 'topic',
            'score' => 7, 'totalQuestions' => 10, 'completedAt' => '2026-12-06T10:00:00Z',
        ], $headers)->assertCreated()->assertJsonPath('topicId', 'algebra');

        for ($i = 0; $i < 35; $i++) {
            $this->postJson('/api/attempts', [
                'subject' => 'maths', 'title' => "Round $i", 'mode' => 'practice',
                'score' => 1, 'totalQuestions' => 2, 'completedAt' => now()->addMinutes($i)->toIso8601String(),
            ], $headers)->assertCreated();
        }

        $list = $this->getJson('/api/attempts', $headers)->assertOk()->json();
        $this->assertCount(30, $list);
        $this->assertSame('Round 34', $list[0]['title']);
    }

    public function test_a_resent_attempt_id_is_not_duplicated_and_other_users_ids_are_not_reused(): void
    {
        [$owner, $ownerHeaders] = $this->signedIn();
        [, $otherHeaders] = $this->signedIn();
        $id = '11111111-2222-4333-8444-555555555555';
        $payload = [
            'id' => $id, 'subject' => 'maths', 'title' => 'T', 'mode' => 'topic',
            'score' => 1, 'totalQuestions' => 2, 'completedAt' => '2026-12-06T10:00:00Z',
        ];

        $this->postJson('/api/attempts', $payload, $ownerHeaders)->assertCreated();
        $this->postJson('/api/attempts', $payload, $ownerHeaders)->assertOk()->assertJsonPath('id', $id);
        $this->assertSame(1, Attempt::count());

        $this->app['auth']->forgetGuards();
        $this->postJson('/api/attempts', $payload, $otherHeaders)->assertCreated()->assertJsonMissing(['id' => $id]);
        $this->assertSame(2, Attempt::count());
        $this->assertSame(1, Attempt::where('user_id', $owner->id)->count());
    }

    public function test_attempts_are_private_and_require_login(): void
    {
        $this->getJson('/api/attempts')->assertUnauthorized();
        [, $headers] = $this->signedIn();
        $this->getJson('/api/attempts', $headers)->assertOk()->assertExactJson([]);
    }
}
