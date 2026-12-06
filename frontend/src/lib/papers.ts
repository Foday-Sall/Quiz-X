import type { Question } from '@/data/questions';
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

async function api<T>(path: string): Promise<T> {
    const res = await fetch(`/api/papers${path}`, { headers: { Authorization: pb.authStore.token } });
    if (res.status === 401) {
        location.assign('/login');
        throw new Error('login required');
    }
    if (!res.ok) throw new Error(`Papers ${res.status}`);
    return res.json() as Promise<T>;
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
    if (questions.length === 0) throw new Error('This paper has no questions');
    const cached: CachedPaper = { year: paper.year, title: paper.title, questions };
    localStorage.setItem(cacheKey(String(paper.id)), JSON.stringify(cached));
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
