<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Paper;
use App\Models\PaperQuestion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Past-paper questions, read from the database (imported with `php artisan papers:import`). */
class PapersController extends Controller
{
    private const IMAGE_TYPES = ['jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'];

    /** Only questions that have text and an answer are shown. */
    private function answerable()
    {
        return PaperQuestion::query()
            ->whereRaw("trim(coalesce(question, '')) <> ''")
            ->whereRaw("coalesce(answer, '') <> ''");
    }

    public function subjects(): JsonResponse
    {
        $out = [];
        foreach (Paper::query()->select('subject')->distinct()->orderBy('subject')->pluck('subject') as $subject) {
            $out[] = [
                'slug' => $subject,
                'questions' => $this->answerable()->where('subject', $subject)->count(),
                'papers' => Paper::where('subject', $subject)->count(),
                'yearFrom' => Paper::where('subject', $subject)->min('year'),
                'yearTo' => Paper::where('subject', $subject)->max('year'),
            ];
        }

        return response()->json($out);
    }

    public function years(Request $request): JsonResponse
    {
        $subject = $this->subjectParam($request);
        $rows = $this->answerable()->where('subject', $subject)
            ->select('year', DB::raw('COUNT(*) as n'))
            ->groupBy('year')->orderBy('year')->get();

        return response()->json($rows->map(fn ($r) => ['year' => (int) $r->year, 'questions' => (int) $r->n])->values());
    }

    /** Random sample of questions for a practice round (answers are not included). */
    public function questions(Request $request): JsonResponse
    {
        $subject = $this->subjectParam($request);
        $count = min(max((int) $request->query('count', 10), 1), 100);

        $query = $this->answerable()->where('subject', $subject)->with('passage');
        if ($request->filled('year')) {
            $query->where('year', (int) $request->query('year'));
        }
        $rows = $query->inRandomOrder()->limit($count)->get();

        return response()->json($rows->map(fn (PaperQuestion $q) => $this->questionJson($q, false))->shuffle()->values());
    }

    public function paperList(Request $request): JsonResponse
    {
        $subject = $this->subjectParam($request);
        $papers = Paper::where('subject', $subject)->orderByDesc('year')->orderBy('id')->get()
            ->map(function (Paper $p) {
                $n = $this->answerable()->where('paper_id', $p->id)->count();

                return ['id' => $p->id, 'year' => $p->year, 'title' => $p->title ?? '', 'docId' => $p->doc_id, 'questions' => $n];
            })
            ->filter(fn ($p) => $p['questions'] > 0)
            ->values();

        return response()->json($papers);
    }

    /** Every question of one paper, in order, with answers (used once a paper is opened). */
    public function paperQuestions(Request $request): JsonResponse
    {
        $subject = $this->subjectParam($request);
        $paperId = $request->query('paper');
        if (! is_numeric($paperId)) {
            return response()->json(['error' => 'bad paper id'], 400);
        }

        $rows = $this->answerable()->where('subject', $subject)->where('paper_id', (int) $paperId)
            ->with('passage')->orderBy('number')->orderBy('id')->get();

        $out = [];
        foreach ($rows as $q) {
            $letters = array_column($this->options($q), 'letter');
            $answer = strtoupper(trim((string) $q->answer));
            if (! in_array($answer, $letters, true)) {
                continue;
            }
            $item = $this->questionJson($q, true);
            $item['answer'] = array_search($answer, $letters, true);
            $out[] = $item;
        }

        return response()->json($out);
    }

    /** Checks one answer and returns the correct letter and explanation. */
    public function grade(Request $request): JsonResponse
    {
        $data = $request->validate([
            'subject' => ['required', 'string', 'max:40'],
            'id' => ['required', 'integer'],
            'choice' => ['required', 'string', 'max:2'],
        ]);

        $q = PaperQuestion::where('subject', $data['subject'])->find($data['id']);
        if (! $q) {
            return response()->json(['error' => 'unknown question'], 404);
        }

        $correct = strtoupper(trim((string) $q->answer));
        $choice = strtoupper(trim($data['choice']));

        return response()->json([
            'correct' => $correct,
            'isCorrect' => $choice === $correct,
            'explanation' => (string) $q->explanation,
        ]);
    }

    public function image(string $subject, string $file): StreamedResponse|JsonResponse
    {
        if (! preg_match('/^[a-z0-9]{2,40}$/', $subject) || ! preg_match('/^[A-Za-z0-9._-]+$/', $file)) {
            return response()->json(['error' => 'not found'], 404);
        }
        $path = "papers/files/{$subject}/{$file}";
        if (! Storage::disk('local')->exists($path)) {
            return response()->json(['error' => 'not found'], 404);
        }
        $type = self::IMAGE_TYPES[strtolower(pathinfo($file, PATHINFO_EXTENSION))] ?? 'application/octet-stream';

        return Storage::disk('local')->response($path, null, [
            'Content-Type' => $type,
            'Cache-Control' => 'public, max-age=86400',
        ]);
    }

    private function subjectParam(Request $request): string
    {
        $subject = (string) $request->query('subject', '');
        abort_unless(preg_match('/^[a-z0-9]{2,40}$/', $subject) && Paper::where('subject', $subject)->exists(), 404, 'unknown subject');

        return $subject;
    }

    /** @return array<int, array{letter: string, text: string}> */
    private function options(PaperQuestion $q): array
    {
        $obj = json_decode((string) $q->options, true);
        if (! is_array($obj)) {
            return [];
        }
        $out = [];
        foreach (['A', 'B', 'C', 'D', 'E'] as $letter) {
            $text = trim((string) ($obj[$letter] ?? ''));
            if ($text !== '') {
                $out[] = ['letter' => $letter, 'text' => $text];
            }
        }

        return $out;
    }

    private function questionJson(PaperQuestion $q, bool $withAnswers): array
    {
        $options = $this->options($q);
        $item = [
            'id' => $q->id,
            'subject' => $q->subject,
            'year' => $q->year,
            'number' => $q->number,
            'section' => $q->section ?? '',
            'instruction' => $q->instruction ?? '',
            'question' => $q->question ?? '',
            'options' => $withAnswers ? array_column($options, 'text') : $options,
            'topic' => $q->topic ?? '',
            'subtopic' => $q->subtopic ?? '',
        ];
        if ($withAnswers) {
            $item['explanation'] = (string) $q->explanation;
        }

        // Diagrams: inline data URIs in the question, else a diagram file saved for it (sent as a data URI).
        if (preg_match('/<img[^>]*src="(data:image\/[^"]+)"/', (string) $q->question, $m)) {
            $item['image'] = $m[1];
        } elseif ($q->local_diagram) {
            $image = $this->diagramDataUri($q->local_diagram);
            if ($image) {
                $item['image'] = $image;
            }
        }

        if ($q->passage) {
            $item['passage'] = ['id' => $q->passage->id, 'section' => $q->passage->section ?? '', 'text' => $q->passage->text ?? ''];
        }

        return $item;
    }

    private function diagramDataUri(string $file): ?string
    {
        $path = 'papers/diagrams/'.basename($file);
        $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
        if (! isset(self::IMAGE_TYPES[$ext]) || ! Storage::disk('local')->exists($path)) {
            return null;
        }

        return 'data:'.self::IMAGE_TYPES[$ext].';base64,'.base64_encode(Storage::disk('local')->get($path));
    }
}
