import type { Question } from '@/data/questions';
import { NetworkError, requestWithRetry } from '@/lib/network';
import { pb } from '@/lib/pb';
import { writePaperCache } from './cache';
import { paperOption, paperText } from './text';
import type { CachedPaper, PaperSummary } from './types';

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

async function api<T>(path: string): Promise<T> {
    try {
        const res = await requestWithRetry(`/api/papers${path}`, { headers: { Authorization: pb.authStore.token } });
        return (await res.json()) as T;
    } catch (error) {
        if (error instanceof NetworkError && error.kind === 'auth') location.assign('/login');
        throw error;
    }
}

const toQuestion = (row: ApiQuestion): Question => ({
    q: paperText(row.question),
    options: row.options.map(paperOption),
    answer: row.answer,
    explanation: paperText(row.explanation),
    questionNumber: row.number === null ? undefined : String(row.number),
    instructionText: paperText(row.instruction) || undefined,
    passageText: paperText(row.passage?.text) || undefined,
    imageUrl: row.image || undefined,
});

export function fetchPapers(subject: string): Promise<PaperSummary[]> {
    return api<PaperSummary[]>(`/paper-list?subject=${encodeURIComponent(subject)}`);
}

/** Loads every question of one paper, in paper order, and caches it for the quiz page. */
export async function loadPaper(subject: string, paper: PaperSummary): Promise<CachedPaper> {
    const rows = await api<ApiQuestion[]>(`/paper-questions?subject=${encodeURIComponent(subject)}&paper=${paper.id}`);
    if (rows.length === 0) throw new Error('This paper has no questions');
    const cached: CachedPaper = { year: paper.year, title: paper.title, questions: rows.map(toQuestion) };
    writePaperCache(String(paper.id), cached);
    return cached;
}
