import { type Question, questionsFor } from '@/data/questions';
import { currentUser } from '@/lib/auth';
import { loadState, spendHeart } from '@/lib/progress';
import { readJson, writeStored } from '@/lib/storage';
import type { SoundId } from '@/lib/sounds';

export const QUESTION_COUNT = 8;
export const PASS_PERCENT = 60;

export type Answers = (number | undefined)[];

export interface Lifelines {
    skip: number;
    half: number;
}

export const freshLifelines = (): Lifelines => ({ skip: 2, half: 2 });

export interface Draft {
    questions: Question[];
    index: number;
    selected: Answers;
    hearts: number;
    wild: Lifelines;
    savedAt: number;
}

export interface Mistake {
    index: number;
    question: Question;
    chosen: number;
}

export type QuizStart = { status: 'started' | 'resumed'; draft: Draft } | { status: 'out-of-hearts' | 'empty' };

interface Milestone {
    sound: SoundId;
    volume: number;
    titles: string[];
}

export const STREAK_MILESTONES: Record<number, Milestone> = {
    3: { sound: 'streak3', volume: 0.28, titles: ['Master streak!', 'Nice run!', 'Three in a row!'] },
    6: { sound: 'streak6', volume: 0.28, titles: ['On fire!', 'Brilliant run!', 'Six straight!'] },
    10: { sound: 'streak10', volume: 0.34, titles: ['Legendary run!', 'Quiz champion!', 'Ten straight!'] },
};

const BADGES_KEY = 'quizgm-earned-badges';

export const draftKey = (subject: string, quizId: string) => `qx-quiz-draft:${currentUser()?.email ?? 'guest'}:${subject}:${quizId}`;

export const saveDraft = (key: string, draft: Draft) => writeStored(key, JSON.stringify(draft));

export function awardBadge(badge: string) {
    const earned = readJson<string[]>(BADGES_KEY) ?? [];
    if (!earned.includes(badge)) writeStored(BADGES_KEY, JSON.stringify([...earned, badge]));
}

/** One round of a paper: `size` questions from question number `start` (1-based). A size of 0 runs to the end. */
export function paperRound(questions: Question[], start: number, size: number): Question[] {
    const from = Math.min(Math.max(start, 1) - 1, questions.length);
    return questions.slice(from, size > 0 ? from + size : undefined);
}

export function findMistakes(questions: Question[], answers: Answers): Mistake[] {
    return questions.flatMap((question, index) => {
        const chosen = answers[index];
        return chosen !== undefined && chosen !== question.answer ? [{ index, question, chosen }] : [];
    });
}

// React StrictMode runs state initialisers twice in development. Remembering the first
// result keeps the second run from spending another heart.
const startedThisLoad = new Map<string, QuizStart>();

export function startOrResume(key: string, subject: string, source: Question[] | null): QuizStart {
    const existing = startedThisLoad.get(key);
    if (existing) return existing;
    const start = begin(key, subject, source);
    startedThisLoad.set(key, start);
    return start;
}

function begin(key: string, subject: string, source: Question[] | null): QuizStart {
    const { hearts } = loadState();
    const saved = readJson<Draft>(key);
    // Hearts are shared across quizzes, so a resumed quiz takes the current pool.
    if (saved?.questions.length) return { status: 'resumed', draft: { ...saved, hearts } };
    if (hearts <= 0) return { status: 'out-of-hearts' };

    // Questions come first so a subject with none costs no heart.
    const questions = source ?? questionsFor(subject, QUESTION_COUNT);
    if (!questions.length) return { status: 'empty' };

    const draft: Draft = { questions, index: 0, selected: [], hearts: spendHeart(), wild: freshLifelines(), savedAt: Date.now() };
    saveDraft(key, draft);
    return { status: 'started', draft };
}
