import type { Question } from '@/data/questions';
import { pb } from '@/lib/pb';
import { NetworkError, requestWithRetry } from '@/lib/network';
import { paperOption, paperText } from '@/lib/paper-text-utils';
import { readJson } from '@/lib/storage';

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

export interface YearRow {
    year: number;
    questions: number;
    papers: PaperSummary[];
}

export interface CachedPaper {
    year: number;
    title: string;
    questions: Question[];
}

const cacheKey = (paperId: string) => `qx-paper:${paperId}`;

async function api<T>(path: string): Promise<T> {
    try {
        const res = await requestWithRetry(`/api/papers${path}`, { headers: { Authorization: pb.authStore.token } });
        return (await res.json()) as T;
    } catch (error) {
        if (error instanceof NetworkError && error.kind === 'auth') location.assign('/login');
        throw error;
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
    if (questions.length === 0) throw new Error('This paper has no questions');
    const cached: CachedPaper = { year: paper.year, title: paper.title, questions };
    localStorage.setItem(cacheKey(String(paper.id)), JSON.stringify(cached));
    return cached;
}

export const readPaperCache = (paperId: string) => readJson<CachedPaper>(cacheKey(paperId));

export function groupByYear(papers: PaperSummary[]): YearRow[] {
    const byYear = new Map<number, YearRow>();
    for (const paper of papers) {
        const row = byYear.get(paper.year) ?? { year: paper.year, questions: 0, papers: [] };
        row.questions += paper.questions;
        row.papers.push(paper);
        byYear.set(paper.year, row);
    }
    return [...byYear.values()].sort((a, b) => b.year - a.year);
}

export function paperLabel(paper: PaperSummary, index: number): string {
    return paper.title ? paper.title.replace(/^WASSCE\s+\d{4}\s+/i, '') : `Paper ${index + 1}`;
}
