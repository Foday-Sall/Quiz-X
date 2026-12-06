import { pctOf } from '@/lib/format';
import { pb } from '@/lib/pb';
import { MAX_SAVED_ATTEMPTS, XP_PER_CORRECT } from './constants';
import { loadState, saveState } from './store';
import { ownerId } from './sync';
import type { Attempt, LearnState } from './types';

const DAY_MS = 86_400_000;
const dayKey = (daysAgo = 0) => new Date(Date.now() - daysAgo * DAY_MS).toISOString().slice(0, 10);

/** Records a finished quiz: XP, daily streak and topic best score. Hearts are spent while playing. */
export function recordAttempt(a: Omit<Attempt, 'id' | 'completedAt'>): { state: LearnState; streakIncreased: boolean } {
    const s = loadState();
    const today = dayKey();
    const streakIncreased = s.lastPlayed !== today;
    if (streakIncreased) s.streak = s.lastPlayed === dayKey(1) ? s.streak + 1 : 1;
    s.lastPlayed = today;
    s.xp += a.score * XP_PER_CORRECT;
    if (a.topicId) s.completed[a.topicId] = Math.max(s.completed[a.topicId] ?? 0, pctOf(a.score, a.totalQuestions));

    const attempt: Attempt = { ...a, id: crypto.randomUUID(), completedAt: new Date().toISOString() };
    s.attempts = [attempt, ...s.attempts].slice(0, MAX_SAVED_ATTEMPTS);
    saveState(s);
    upload(attempt);
    return { state: s, streakIncreased };
}

function upload(attempt: Attempt) {
    const uid = ownerId();
    if (!uid) return;
    void pb
        .collection('attempts')
        .create({
            user: uid,
            subject: attempt.subject,
            topicId: attempt.topicId ?? '',
            title: attempt.title,
            mode: attempt.mode,
            score: attempt.score,
            totalQuestions: attempt.totalQuestions,
            completedAt: attempt.completedAt,
        })
        .catch(() => undefined);
}
