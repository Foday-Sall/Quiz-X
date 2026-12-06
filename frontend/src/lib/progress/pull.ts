import type { ExamSystem } from '@/data/subjects';
import { pb } from '@/lib/pb';
import { MAX_SAVED_ATTEMPTS } from './constants';
import { deviceExam } from './exam';
import { loadState, saveState } from './store';
import { mine, ownerId } from './sync';
import type { Attempt, LearnState } from './types';

const toAttempt = (r: Attempt): Attempt => ({
    id: r.id,
    subject: r.subject,
    topicId: r.topicId || undefined,
    title: r.title,
    mode: r.mode,
    score: r.score,
    totalQuestions: r.totalQuestions,
    completedAt: r.completedAt,
});

/** Loads this account's progress from the server into the local copy, then returns it. */
export async function pullState(): Promise<LearnState> {
    const local = loadState();
    const uid = ownerId();
    if (!uid) return local;
    try {
        const [row, list] = await Promise.all([
            pb
                .collection('learn_state')
                .getFirstListItem(mine(uid))
                .catch(() => null),
            pb.collection('attempts').getList<Attempt>(1, MAX_SAVED_ATTEMPTS, { filter: mine(uid), sort: '-completedAt' }),
        ]);
        const next: LearnState = {
            ...local,
            attempts: list.items.map(toAttempt),
            ...(row && {
                hearts: row.hearts ?? local.hearts,
                heartsRefillFrom: row.heartsRefillFrom ?? null,
                xp: row.xp ?? local.xp,
                streak: row.streak ?? local.streak,
                lastPlayed: row.lastPlayed || null,
                // The choice made on this device wins, so signing out and back in never loses it.
                examSystem: deviceExam() ?? ((row.examSystem as ExamSystem) || local.examSystem),
                completed: row.completed ?? local.completed,
            }),
        };
        saveState(next);
        return next;
    } catch {
        return local;
    }
}
