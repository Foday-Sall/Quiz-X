<?php

namespace Tests\Feature\Api;

use App\Models\Paper;
use App\Models\PaperPassage;
use App\Models\PaperQuestion;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PapersTest extends TestCase
{
    use RefreshDatabase;

    private array $headers;

    private Paper $paper;

    private PaperQuestion $question;

    protected function setUp(): void
    {
        parent::setUp();
        $this->headers = ['Authorization' => 'Bearer '.User::factory()->create()->createToken('t')->plainTextToken];

        $this->paper = Paper::create(['subject' => 'maths', 'year' => 2020, 'title' => 'Maths 2020', 'doc_id' => 'm2020#maths', 'question_count' => 2]);
        $passage = PaperPassage::create(['subject' => 'maths', 'paper_id' => $this->paper->id, 'section' => 'A', 'text' => 'Read this.']);
        $this->question = PaperQuestion::create([
            'subject' => 'maths', 'paper_id' => $this->paper->id, 'passage_id' => $passage->id, 'year' => 2020, 'number' => 1,
            'question' => 'What is 2 + 2?', 'options' => json_encode(['A' => '3', 'B' => '4', 'C' => '5']),
            'answer' => 'B', 'explanation' => 'Two and two make four.', 'topic' => 'Arithmetic',
        ]);
        PaperQuestion::create([
            'subject' => 'maths', 'paper_id' => $this->paper->id, 'year' => 2020, 'number' => 2,
            'question' => 'Pick C.', 'options' => json_encode(['A' => 'x', 'B' => 'y', 'C' => 'z']), 'answer' => 'C',
        ]);
        // Not answerable: no answer, must never be shown.
        PaperQuestion::create(['subject' => 'maths', 'paper_id' => $this->paper->id, 'year' => 2020, 'number' => 3, 'question' => 'Hidden', 'options' => '{}', 'answer' => '']);
    }

    public function test_an_unauthenticated_request_gets_json_401_even_without_an_accept_header(): void
    {
        $this->get('/api/papers/subjects')->assertUnauthorized()->assertHeader('Content-Type', 'application/json');
    }

    public function test_every_papers_endpoint_requires_login(): void
    {
        $this->getJson('/api/papers/subjects')->assertUnauthorized();
        $this->getJson('/api/papers/questions?subject=maths')->assertUnauthorized();
        $this->postJson('/api/papers/grade', [])->assertUnauthorized();
    }

    public function test_subjects_years_and_paper_list_count_only_answerable_questions(): void
    {
        $this->getJson('/api/papers/subjects', $this->headers)->assertOk()
            ->assertJsonPath('0.slug', 'maths')->assertJsonPath('0.questions', 2)->assertJsonPath('0.papers', 1);

        $this->getJson('/api/papers/years?subject=maths', $this->headers)->assertOk()
            ->assertExactJson([['year' => 2020, 'questions' => 2]]);

        $this->getJson('/api/papers/paper-list?subject=maths', $this->headers)->assertOk()
            ->assertJsonPath('0.id', $this->paper->id)->assertJsonPath('0.questions', 2);
    }

    public function test_questions_never_include_answers_and_respect_count_and_year(): void
    {
        $res = $this->getJson('/api/papers/questions?subject=maths&count=10&year=2020', $this->headers)->assertOk();

        $this->assertCount(2, $res->json());
        foreach ($res->json() as $item) {
            $this->assertArrayNotHasKey('answer', $item);
            $this->assertArrayNotHasKey('explanation', $item);
        }

        $this->getJson('/api/papers/questions?subject=maths&count=1', $this->headers)
            ->assertOk()->assertJsonCount(1);
        $this->getJson('/api/papers/questions?subject=maths&year=1999', $this->headers)
            ->assertOk()->assertExactJson([]);
    }

    public function test_paper_questions_return_answers_index_explanations_and_passage(): void
    {
        $res = $this->getJson("/api/papers/paper-questions?subject=maths&paper={$this->paper->id}", $this->headers)->assertOk();

        $first = $res->json(0);
        $this->assertSame(1, $first['number']);
        $this->assertSame(1, $first['answer'], 'B is index 1');
        $this->assertSame('Two and two make four.', $first['explanation']);
        $this->assertSame(['3', '4', '5'], $first['options']);
        $this->assertSame('Read this.', $first['passage']['text']);
        $this->assertCount(2, $res->json());
    }

    public function test_grade_reports_correct_letter_and_whether_choice_was_right(): void
    {
        $this->postJson('/api/papers/grade', ['subject' => 'maths', 'id' => $this->question->id, 'choice' => 'b'], $this->headers)
            ->assertOk()->assertExactJson([
                'correct' => 'B', 'isCorrect' => true, 'explanation' => 'Two and two make four.',
            ]);

        $this->postJson('/api/papers/grade', ['subject' => 'maths', 'id' => $this->question->id, 'choice' => 'A'], $this->headers)
            ->assertOk()->assertJsonPath('isCorrect', false);

        $this->postJson('/api/papers/grade', ['subject' => 'maths', 'id' => 999999, 'choice' => 'A'], $this->headers)
            ->assertNotFound();
    }

    public function test_unknown_subject_and_bad_paper_id_are_rejected(): void
    {
        $this->getJson('/api/papers/years?subject=nope', $this->headers)
            ->assertUnprocessable()->assertJsonValidationErrors('subject');
        $this->getJson('/api/papers/questions?subject=../etc', $this->headers)
            ->assertUnprocessable()->assertJsonValidationErrors('subject');
        $this->getJson('/api/papers/paper-questions?subject=maths&paper=abc', $this->headers)
            ->assertUnprocessable()->assertJsonValidationErrors('paper');
    }

    public function test_images_are_served_from_disk_and_bad_names_are_refused(): void
    {
        Storage::fake('local');
        Storage::disk('local')->put('papers/files/maths/chart.png', 'PNGDATA');

        $this->get('/api/papers/image/maths/chart.png', $this->headers)->assertOk()->assertHeader('Content-Type', 'image/png');
        $this->get('/api/papers/image/maths/missing.png', $this->headers)->assertNotFound();
        $this->get('/api/papers/image/maths/..%2Fsecret.png', $this->headers)->assertNotFound();
    }
}
