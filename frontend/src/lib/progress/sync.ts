import { pb } from '@/lib/pb';
import type { LearnState } from './types';

const SYNC_DELAY_MS = 800;

export const ownerId = (): string | undefined => pb.authStore.record?.id;

/** PocketBase filter for the signed-in user's rows; the SDK escapes the value. */
export const mine = (uid: string) => pb.filter('user = {:uid}', { uid });

let syncTimer: ReturnType<typeof setTimeout> | undefined;
let pending: LearnState | null = null;

/** Saves the progress summary to PocketBase. Offline, the local copy stays and the next change retries. */
async function upsert(s: LearnState) {
    const uid = ownerId();
    if (!uid) return;
    const data = {
        user: uid,
        hearts: s.hearts,
        heartsRefillFrom: s.heartsRefillFrom ?? null,
        xp: s.xp,
        streak: s.streak,
        lastPlayed: s.lastPlayed ?? '',
        examSystem: s.examSystem,
        completed: s.completed,
    };
    try {
        const row = await pb
            .collection('learn_state')
            .getFirstListItem(mine(uid))
            .catch(() => null);
        if (row) await pb.collection('learn_state').update(row.id, data);
        else await pb.collection('learn_state').create(data);
    } catch {
        // Offline or rejected: the local copy stays and the next change retries.
    }
}

/** Batches rapid changes into one request. */
export function queueSync(s: LearnState) {
    if (!ownerId()) return;
    pending = s;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
        if (pending) void upsert(pending);
        pending = null;
    }, SYNC_DELAY_MS);
}

/** Sends any waiting change right away. Call before signing out so nothing is lost. */
export async function flushSync() {
    clearTimeout(syncTimer);
    const s = pending;
    pending = null;
    if (s) await upsert(s);
}
