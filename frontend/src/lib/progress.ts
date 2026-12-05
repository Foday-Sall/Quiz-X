import { ExamSystem, topicsFor } from '@/data/subjects';
import { currentUser } from '@/lib/auth';
import { pctOf } from '@/lib/format';

export interface Attempt {
    id: string;
    subject: string;
    topicId?: string;
    title: string;
    mode: 'topic' | 'past-paper' | 'practice';
    score: number;
    totalQuestions: number;
    completedAt: string;
}

export interface LearnState {
    hearts: number;
    /** When the next heart started refilling (ms), or null when hearts are full. */
    heartsRefillFrom: number | null;
    xp: number;
    streak: number;
    lastPlayed: string | null; // yyyy-mm-dd
    examSystem: ExamSystem;
    username: string;
    attempts: Attempt[];
    completed: Record<string, number>; // topicId -> best score %
}

export const MAX_HEARTS = 5;
/** One heart comes back every 30 minutes. */
export const HEART_REFILL_MS = 30 * 60 * 1000;

export const key = () => `qx-learn:${currentUser()?.email ?? 'guest'}`;

export function seed(): LearnState {
    const now = Date.now();
    const ago = (h: number) => new Date(now - h * 3600_000).toISOString();
    return {
        hearts: MAX_HEARTS,
        heartsRefillFrom: null,
        xp: 240,
        streak: 3,
        lastPlayed: new Date(Date.now() - 86400_000).toISOString().slice(0, 10),
        examSystem: 'gabece',
        username: '',
        completed: { 'english-parts-of-speech': 80, [topicsFor('maths')[0]?.id ?? 'x']: 70 },
        attempts: [
            { id: 'a1', subject: 'english', title: 'Parts of Speech', mode: 'topic', score: 8, totalQuestions: 10, completedAt: ago(3) },
            {
                id: 'a2',
                subject: 'maths',
                title: topicsFor('maths')[0]?.title ?? 'Maths',
                mode: 'topic',
                score: 7,
                totalQuestions: 10,
                completedAt: ago(26),
            },
            {
                id: 'a3',
                subject: 'science',
                title: 'Past paper 2016',
                mode: 'past-paper',
                score: 4,
                totalQuestions: 10,
                completedAt: ago(50),
            },
            {
                id: 'a4',
                subject: 'english',
                title: 'Past paper 2018',
                mode: 'past-paper',
                score: 31,
                totalQuestions: 50,
                completedAt: ago(75),
            },
            {
                id: 'a5',
                subject: 'maths',
                title: 'Past paper 2015',
                mode: 'past-paper',
                score: 22,
                totalQuestions: 40,
                completedAt: ago(100),
            },
        ],
    };
}

export function loadState(): LearnState {
    try {
        const raw = localStorage.getItem(key());
        if (raw) return applyRefill({ ...seed(), ...(JSON.parse(raw) as Partial<LearnState>) });
    } catch {
        /* fall through */
    }
    const s = seed();
    saveState(s);
    return s;
}

export function saveState(s: LearnState) {
    localStorage.setItem(key(), JSON.stringify(s));
}

export function subjectProgress(s: LearnState, slug: string): number {
    const list = topicsFor(slug);
    if (!list.length) return 0;
    const done = list.filter((t) => (s.completed[t.id] ?? 0) >= 60).length;
    return Math.round((done / list.length) * 100);
}

/** Records a finished quiz: XP, daily streak and topic completion. Hearts are spent while playing (see spendHeart). */
export function recordAttempt(a: Omit<Attempt, 'id' | 'completedAt'>): { state: LearnState; streakIncreased: boolean } {
    const s = loadState();
    const pct = pctOf(a.score, a.totalQuestions);
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400_000).toISOString().slice(0, 10);
    s.xp += a.score * 10;
    const streakIncreased = s.lastPlayed !== today;
    if (streakIncreased) s.streak = s.lastPlayed === yesterday ? s.streak + 1 : 1;
    s.lastPlayed = today;
    if (a.topicId) s.completed[a.topicId] = Math.max(s.completed[a.topicId] ?? 0, pct);
    s.attempts = [{ ...a, id: crypto.randomUUID(), completedAt: new Date().toISOString() }, ...s.attempts].slice(0, 30);
    saveState(s);
    return { state: s, streakIncreased };
}

/** Adds the hearts that refilled since they were spent (1 per 30 minutes, up to MAX_HEARTS). */
function applyRefill(s: LearnState): LearnState {
    if (s.hearts >= MAX_HEARTS) return { ...s, heartsRefillFrom: null };
    if (s.heartsRefillFrom == null) return { ...s, heartsRefillFrom: Date.now() };
    const gained = Math.floor((Date.now() - s.heartsRefillFrom) / HEART_REFILL_MS);
    if (gained <= 0) return s;
    const hearts = Math.min(MAX_HEARTS, s.hearts + gained);
    const next = { ...s, hearts, heartsRefillFrom: hearts >= MAX_HEARTS ? null : s.heartsRefillFrom + gained * HEART_REFILL_MS };
    saveState(next);
    return next;
}

/** Seconds until the next heart refills (0 when hearts are full). */
export function nextHeartInSeconds(s: LearnState): number {
    if (s.hearts >= MAX_HEARTS || s.heartsRefillFrom == null) return 0;
    return Math.max(0, Math.ceil((s.heartsRefillFrom + HEART_REFILL_MS - Date.now()) / 1000));
}

/** Uses one heart (starting a quiz, or a wrong answer). Returns the hearts left. */
export function spendHeart(): number {
    const s = loadState();
    if (s.hearts <= 0) return 0;
    s.hearts -= 1;
    if (s.heartsRefillFrom == null) s.heartsRefillFrom = Date.now();
    saveState(s);
    return s.hearts;
}

export function refillHearts() {
    const s = loadState();
    s.hearts = MAX_HEARTS;
    s.heartsRefillFrom = null;
    saveState(s);
    return s;
}
