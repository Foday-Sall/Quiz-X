<?php

namespace App\Console\Commands;

use App\Models\Paper;
use App\Models\PaperPassage;
use App\Models\PaperQuestion;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use PDO;

/**
 * Imports the past-paper SQLite files (one per subject, in <source>/questions) and their image folders
 * (<source>/files and <source>/diagrams) into the database and storage. Re-running replaces a subject's data.
 */
class ImportPapers extends Command
{
    protected $signature = 'papers:import {source : Folder that holds questions/, files/ and diagrams/}';

    protected $description = 'Import past-paper questions, passages and images from the old SQLite files';

    public function handle(): int
    {
        $source = rtrim((string) $this->argument('source'), '/');
        $dbs = glob($source.'/questions/*.db') ?: [];
        if (! $dbs) {
            $this->error("No .db files found in {$source}/questions");

            return self::FAILURE;
        }

        foreach ($dbs as $file) {
            $subject = pathinfo($file, PATHINFO_FILENAME);
            if (! preg_match('/^[a-z0-9]{2,40}$/', $subject)) {
                $this->warn("Skipping {$subject}: name not allowed");

                continue;
            }
            $this->importSubject($subject, $file);
        }

        $this->copyFolder($source.'/files', 'papers/files');
        $this->copyFolder($source.'/diagrams', 'papers/diagrams');
        $this->info('Papers import finished.');

        return self::SUCCESS;
    }

    private function importSubject(string $subject, string $file): void
    {
        $src = new PDO('sqlite:'.$file, options: [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
        $this->info("Importing {$subject}…");

        DB::transaction(function () use ($subject, $src) {
            PaperQuestion::where('subject', $subject)->delete();
            PaperPassage::where('subject', $subject)->delete();
            Paper::where('subject', $subject)->delete();

            $paperIds = [];
            foreach ($src->query('SELECT id, year, title, doc_id FROM papers') as $row) {
                $paper = Paper::create([
                    'subject' => $subject,
                    'year' => (int) $row['year'],
                    'title' => $row['title'],
                    'doc_id' => $row['doc_id'].'#'.$subject,
                    'question_count' => 0,
                ]);
                $paperIds[(int) $row['id']] = $paper->id;
            }

            $passageIds = [];
            foreach ($src->query('SELECT id, paper_id, section, text FROM passages') as $row) {
                $passage = PaperPassage::create([
                    'subject' => $subject,
                    'paper_id' => $paperIds[(int) $row['paper_id']] ?? null,
                    'section' => $row['section'],
                    'text' => (string) $row['text'],
                ]);
                $passageIds[(int) $row['id']] = $passage->id;
            }

            $batch = [];
            $counts = [];
            $inlineCount = 0;
            $stmt = $src->query('SELECT id, paper_id, passage_id, year, number, section, instruction, question, options, answer, explanation, topic, subtopic FROM questions');
            foreach ($stmt as $row) {
                $paperId = $paperIds[(int) $row['paper_id']] ?? null;
                $counts[$paperId] = ($counts[$paperId] ?? 0) + 1;
                // Base64 images inside the question text go to the VPS disk, not the database.
                $question = (string) $row['question'];
                $diagram = $this->diagramFor($subject, (int) $row['id']);
                if (str_contains($question, 'data:image/')) {
                    preg_match('/data:image\/([a-z]+);base64,([^"]+)/i', $question, $matches);
                    $saved = isset($matches[2]) ? $this->saveInlineImage($subject, (int) $row['id'], $matches[1], $matches[2]) : null;
                    $diagram = $diagram ?? $saved;
                    $question = preg_replace('/<img[^>]*src="data:image\/[^"]+"[^>]*>/i', '', $question);
                    // Source text cut off mid-image (no closing quote): drop the broken tag too.
                    $question = preg_replace('/<img[^>]*src="data:image\/[^"]*$/i', '', $question);
                    $inlineCount++;
                }
                $batch[] = [
                    'subject' => $subject,
                    'paper_id' => $paperId,
                    'passage_id' => $passageIds[(int) ($row['passage_id'] ?? 0)] ?? null,
                    'year' => (int) $row['year'],
                    'number' => $row['number'] === null ? null : (int) $row['number'],
                    'section' => $row['section'],
                    'instruction' => $row['instruction'],
                    'question' => $question,
                    'options' => $row['options'],
                    'answer' => $row['answer'],
                    'explanation' => $row['explanation'],
                    'topic' => $row['topic'],
                    'subtopic' => $row['subtopic'],
                    'local_diagram' => $diagram,
                    'legacy_id' => (int) $row['id'],
                ];
                if (count($batch) >= 500) {
                    DB::table('paper_questions')->insert($batch);
                    $batch = [];
                }
            }
            if ($batch) {
                DB::table('paper_questions')->insert($batch);
            }

            if ($inlineCount) {
                $this->line("  {$inlineCount} inline image(s) moved to disk");
            }

            foreach ($counts as $paperId => $n) {
                if ($paperId) {
                    Paper::whereKey($paperId)->update(['question_count' => $n]);
                }
            }
        });
    }

    /** Writes a base64 image from a question to the diagrams folder and returns its file name. */
    private function saveInlineImage(string $subject, int $legacyId, string $type, string $base64): ?string
    {
        $ext = ['jpeg' => 'jpg', 'jpg' => 'jpg', 'png' => 'png', 'webp' => 'webp'][strtolower($type)] ?? null;
        $data = base64_decode($base64, true);
        if (! $ext || $data === false) {
            return null;
        }
        $name = "inline-{$subject}-{$legacyId}.{$ext}";
        Storage::disk('local')->put('papers/diagrams/'.$name, $data);

        return $name;
    }

    /** Diagram file saved for a question with no inline image (matches the old `<subject>-<id>.<ext>` naming). */
    private function diagramFor(string $subject, int $legacyId): ?string
    {
        foreach (glob($this->sourceDiagrams()."/{$subject}-{$legacyId}.*") ?: [] as $path) {
            if (in_array(strtolower(pathinfo($path, PATHINFO_EXTENSION)), ['jpg', 'jpeg', 'png', 'webp'], true)) {
                return basename($path);
            }
        }

        return null;
    }

    private function sourceDiagrams(): string
    {
        return rtrim((string) $this->argument('source'), '/').'/diagrams';
    }

    private function copyFolder(string $from, string $to): void
    {
        if (! is_dir($from)) {
            return;
        }
        $disk = Storage::disk('local');
        $count = 0;
        $it = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($from, \FilesystemIterator::SKIP_DOTS));
        foreach ($it as $path) {
            if (! $path->isFile()) {
                continue;
            }
            $relative = substr($path->getPathname(), strlen($from) + 1);
            $disk->put($to.'/'.$relative, file_get_contents($path->getPathname()));
            $count++;
        }
        $this->info("Copied {$count} files to storage/app/private/{$to}");
    }
}
