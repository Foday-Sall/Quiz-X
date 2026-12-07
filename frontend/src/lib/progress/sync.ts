import { api, getToken } from '@/lib/api';
import type { LearnState } from './types';

const SYNC_DELAY_MS = 800;

/** True when someone is signed in, so progress should be saved to the server. */
export const hasSession = (): boolean => Boolean(getToken());

let syncTimer: ReturnType<typeof setTimeout> | undefined;
let pending: LearnState | null = null;

/** Saves the progress summary to the server. Offline, the local copy stays and the next change retries. */
async function upsert(s: LearnState) {
    if (!hasSession()) return;
    const data = {
        hearts: s.hearts,
        heartsRefillFrom: s.heartsRefillFrom ?? null,
        xp: s.xp,
        streak: s.streak,
        lastPlayed: s.lastPlayed ?? null,
        examSystem: s.examSystem,
        completed: s.completed,
    };
    try {
        await api('/progress', { method: 'PUT', body: data });
    } catch {
        // Offline or rejected: the local copy stays and the next change retries.
    }
}

/** Batches rapid changes into one request. */
export function queueSync(s: LearnState) {
    if (!hasSession()) return;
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
