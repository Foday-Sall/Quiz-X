<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Papers\GradeRequest;
use App\Http\Requests\Papers\PaperQuestionsRequest;
use App\Http\Requests\Papers\PaperSubjectRequest;
use App\Http\Requests\Papers\QuestionsRequest;
use App\Http\Resources\PaperQuestionResource;
use App\Models\Paper;
use App\Models\PaperQuestion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Past-paper questions, read from the database (loaded with `php artisan papers:import`). */
class PapersController extends Controller
{
    public function subjects(): JsonResponse
    {
        $papers = Paper::query()
            ->selectRaw('subject, COUNT(*) AS papers, MIN(year) AS year_from, MAX(year) AS year_to')
            ->groupBy('subject')
            ->orderBy('subject')
            ->get();

        $questionCounts = PaperQuestion::query()
            ->answerable()
            ->selectRaw('subject, COUNT(*) AS total')
            ->groupBy('subject')
            ->pluck('total', 'subject');

        return response()->json($papers->map(fn (Paper $paper) => [
            'slug' => $paper->subject,
            'questions' => (int) ($questionCounts[$paper->subject] ?? 0),
            'papers' => (int) $paper->papers,
            'yearFrom' => (int) $paper->year_from,
            'yearTo' => (int) $paper->year_to,
        ])->values());
    }

    public function years(PaperSubjectRequest $request): JsonResponse
    {
        $years = PaperQuestion::query()
            ->answerable()
            ->forSubject($request->validated('subject'))
            ->selectRaw('year, COUNT(*) AS questions')
            ->groupBy('year')
            ->orderBy('year')
            ->get();

        return response()->json($years->map(fn ($row) => [
            'year' => (int) $row->year,
            'questions' => (int) $row->questions,
        ])->values());
    }

    /** A random sample for a practice round. Answers are not included. */
    public function questions(QuestionsRequest $request): AnonymousResourceCollection
    {
        $questions = PaperQuestion::query()
            ->answerable()
            ->forSubject($request->validated('subject'))
            ->when($request->filled('year'), fn ($query) => $query->where('year', $request->integer('year')))
            ->with('passage')
            ->inRandomOrder()
            ->limit($request->count())
            ->get()
            ->shuffle();

        return PaperQuestionResource::collection($questions);
    }

    /** Papers that have at least one answerable question, newest first. */
    public function paperList(PaperSubjectRequest $request): JsonResponse
    {
        $papers = Paper::query()
            ->where('subject', $request->validated('subject'))
            ->withCount(['questions as answerable_count' => fn ($query) => $query->answerable()])
            ->orderByDesc('year')
            ->orderBy('id')
            ->get()
            ->filter(fn (Paper $paper) => $paper->answerable_count > 0)
            ->map(fn (Paper $paper) => [
                'id' => $paper->id,
                'year' => $paper->year,
                'title' => $paper->title ?? '',
                'docId' => $paper->doc_id,
                'questions' => $paper->answerable_count,
            ])
            ->values();

        return response()->json($papers);
    }

    /** Every answerable question of one paper, in order, with answers (sent when a paper is opened). */
    public function paperQuestions(PaperQuestionsRequest $request): JsonResponse
    {
        $questions = PaperQuestion::query()
            ->answerable()
            ->forSubject($request->validated('subject'))
            ->where('paper_id', $request->integer('paper'))
            ->with('passage')
            ->orderBy('number')
            ->orderBy('id')
            ->get()
            ->filter(fn (PaperQuestion $question) => $question->answerIndex() !== null)
            ->map(fn (PaperQuestion $question) => (new PaperQuestionResource($question))->withAnswers())
            ->values();

        return response()->json($questions);
    }

    /** Checks one answer and returns the correct letter with the explanation. */
    public function grade(GradeRequest $request): JsonResponse
    {
        $question = PaperQuestion::query()
            ->forSubject($request->validated('subject'))
            ->findOrFail($request->integer('id'));

        $correct = strtoupper(trim((string) $question->answer));

        return response()->json([
            'correct' => $correct,
            'isCorrect' => strtoupper(trim($request->validated('choice'))) === $correct,
            'explanation' => (string) $question->explanation,
        ]);
    }

    /** A stored image. The route already limits the subject and file names to safe characters. */
    public function image(string $subject, string $file): StreamedResponse
    {
        $path = "papers/files/{$subject}/{$file}";
        abort_unless(Storage::disk('local')->exists($path), 404);

        return Storage::disk('local')->response($path, null, ['Cache-Control' => 'public, max-age=86400']);
    }
}
