import type { Question } from '@/data/questions';
import { NetError, requestJson } from '@/lib/net';
import { pb } from '@/lib/pb';
import { paperOption, paperText } from '@/lib/paper-text-utils';

/* Real past papers from the papers service. Each loaded paper is cached in localStorage so the quiz page can start it. */

export interface PaperSummary {
    id: number;
    year: number;
    title: string;
    questions: number;
}

interface ApiQuestion {
    id: number;
    year: number;
    number: number | null;
    section: string;
    instruction: string;
    question: string;
    options: string[];
    answer: number;
    explanation: string;
    passage?: { id: number; section: string; text: string };
    image?: string;
}

export interface CachedPaper {
    year: number;
    title: string;
    questions: Question[];
}

const cacheKey = (paperId: string) => `qx-paper:${paperId}`;

/** GET from the papers service with a timeout and retries. Throws a NetError with a friendly message. */
async function api<T>(path: string): Promise<T> {
    try {
        return await requestJson<T>(`/api/papers${path}`, { init: { headers: { Authorization: pb.authStore.token } } });
    } catch (err) {
        if (err instanceof NetError && err.kind === 'auth') {
            location.assign(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
        }
        throw err;
    }
}

export function fetchPapers(subject: string): Promise<PaperSummary[]> {
    return api<PaperSummary[]>(`/paper-list?subject=${encodeURIComponent(subject)}`);
}

/** Loads every question of one paper, in paper order, and caches it for the quiz page. */
export async function loadPaper(subject: string, paper: PaperSummary): Promise<CachedPaper> {
    const rows = await api<ApiQuestion[]>(`/paper-questions?subject=${encodeURIComponent(subject)}&paper=${paper.id}`);
    const questions: Question[] = rows.map((row) => ({
        q: paperText(row.question),
        options: row.options.map((option) => paperOption(option)),
        answer: row.answer,
        explanation: paperText(row.explanation),
        questionNumber: row.number === null ? undefined : String(row.number),
        instructionText: paperText(row.instruction) || undefined,
        passageText: paperText(row.passage?.text) || undefined,
        imageUrl: row.image || undefined,
    }));
    if (questions.length === 0) throw new NetError('notfound', 'This paper has no questions yet. Try another year.');
    const cached: CachedPaper = { year: paper.year, title: paper.title, questions };
    try {
        localStorage.setItem(cacheKey(String(paper.id)), JSON.stringify(cached));
    } catch {
        // Storage full (old papers pile up): drop the cached papers and try once more.
        Object.keys(localStorage)
            .filter((k) => k.startsWith('qx-paper:'))
            .forEach((k) => localStorage.removeItem(k));
        localStorage.setItem(cacheKey(String(paper.id)), JSON.stringify(cached));
    }
    return cached;
}

/** The cached questions for a paper the player picked, or null if it has not been loaded on this device. */
export function readPaperCache(paperId: string): CachedPaper | null {
    try {
        const raw = localStorage.getItem(cacheKey(paperId));
        return raw ? (JSON.parse(raw) as CachedPaper) : null;
    } catch {
        return null;
    }
}
