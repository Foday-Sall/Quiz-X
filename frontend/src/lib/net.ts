import { useSyncExternalStore } from 'react';

/*
 * Network helpers for the whole app:
 * - a small store that knows if the device is online, offline or on a slow connection,
 * - friendly error messages for every kind of failure (offline, timeout, server down, ...),
 * - requestJson(): fetch with a timeout, retries with backoff, and those friendly errors.
 */

export type NetQuality = 'online' | 'slow' | 'offline';

export interface NetSnapshot {
    quality: NetQuality;
    /** True for a few seconds after the connection comes back, so the UI can say "Back online". */
    recovered: boolean;
}

interface NetworkInformationLike {
    effectiveType?: string;
    saveData?: boolean;
    addEventListener?: (type: string, cb: () => void) => void;
}

const SLOW_MS = 4000;
const RECOVERED_MS = 2500;
const listeners = new Set<() => void>();
let slowHits = 0;
let slowReset: ReturnType<typeof setTimeout> | undefined;
let recoveredTimer: ReturnType<typeof setTimeout> | undefined;
let snapshot: NetSnapshot = { quality: 'online', recovered: false };

const connection = (): NetworkInformationLike | undefined => (navigator as Navigator & { connection?: NetworkInformationLike }).connection;

function computeQuality(): NetQuality {
    if (!navigator.onLine) return 'offline';
    const type = connection()?.effectiveType;
    if (slowHits >= 2 || type === 'slow-2g' || type === '2g') return 'slow';
    return 'online';
}

function update(recovered = snapshot.recovered) {
    const quality = computeQuality();
    if (quality === snapshot.quality && recovered === snapshot.recovered) return;
    snapshot = { quality, recovered };
    listeners.forEach((listener) => listener());
}

if (typeof window !== 'undefined') {
    snapshot = { quality: computeQuality(), recovered: false };
    window.addEventListener('offline', () => {
        clearTimeout(recoveredTimer);
        update(false);
    });
    window.addEventListener('online', () => {
        slowHits = 0;
        update(true);
        clearTimeout(recoveredTimer);
        recoveredTimer = setTimeout(() => update(false), RECOVERED_MS);
    });
    connection()?.addEventListener?.('change', () => update());
}

/** Tell the store how long a request took. Two slow requests in a row switch the app to "slow connection" mode. */
export function reportTiming(ms: number) {
    if (ms > SLOW_MS) slowHits = Math.min(slowHits + 1, 5);
    else if (slowHits > 0) slowHits -= 1;
    update();
    clearTimeout(slowReset);
    slowReset = setTimeout(() => {
        slowHits = 0;
        update();
    }, 60_000);
}

export function subscribeNetwork(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export const getNetSnapshot = () => snapshot;
const serverSnapshot: NetSnapshot = { quality: 'online', recovered: false };

/** Live network state for components. */
export function useNetwork(): NetSnapshot {
    return useSyncExternalStore(subscribeNetwork, getNetSnapshot, () => serverSnapshot);
}

/* ---------- errors ---------- */

export type ErrorKind = 'offline' | 'network' | 'timeout' | 'auth' | 'notfound' | 'rate' | 'server' | 'bad' | 'cancelled' | 'unknown';

const MESSAGES: Record<ErrorKind, string> = {
    offline: "You're offline. Check your mobile data or Wi-Fi, then try again.",
    network: "We couldn't reach Quiz GM. Check your internet connection and try again.",
    timeout: 'Your connection is slow and this took too long. Try again in a moment.',
    auth: 'Your session has ended. Please sign in again.',
    notfound: "We couldn't find that. It may have been moved or removed.",
    rate: 'Too many tries in a short time. Wait a minute, then try again.',
    server: 'Our server is having a problem right now. Please try again shortly.',
    bad: 'Something in that request was not right. Please check and try again.',
    cancelled: 'The request was cancelled.',
    unknown: 'Something went wrong. Please try again.',
};

export function friendlyMessage(kind: ErrorKind) {
    return MESSAGES[kind];
}

export class NetError extends Error {
    kind: ErrorKind;
    status: number;
    constructor(kind: ErrorKind, message = MESSAGES[kind], status = 0) {
        super(message);
        this.name = 'NetError';
        this.kind = kind;
        this.status = status;
    }
}

export function kindForStatus(status: number): ErrorKind {
    if (status === 0) return navigator.onLine ? 'network' : 'offline';
    if (status === 401 || status === 403) return 'auth';
    if (status === 404) return 'notfound';
    if (status === 408) return 'timeout';
    if (status === 429) return 'rate';
    if (status >= 500) return 'server';
    if (status >= 400) return 'bad';
    return 'unknown';
}

/** Turns anything thrown (fetch errors, PocketBase errors, timeouts) into a NetError with a friendly message. */
export function toNetError(err: unknown): NetError {
    if (err instanceof NetError) return err;
    const e = err as { name?: string; status?: number; isAbort?: boolean; originalError?: { name?: string } } | null;
    const name = e?.name ?? '';
    if (name === 'TimeoutError' || e?.originalError?.name === 'TimeoutError') return new NetError('timeout');
    if (e?.isAbort || name === 'AbortError') return new NetError('cancelled');
    // PocketBase ClientResponseError carries the HTTP status (0 when the request never reached the server).
    if (name === 'ClientResponseError' || typeof e?.status === 'number') {
        const kind = kindForStatus(e?.status ?? 0);
        return new NetError(kind, MESSAGES[kind], e?.status ?? 0);
    }
    // fetch() rejects with a TypeError when the network is down or the server can't be reached.
    if (err instanceof TypeError) return new NetError(navigator.onLine ? 'network' : 'offline');
    return new NetError('unknown');
}

/** A friendly message for anything thrown. */
export function errorMessage(err: unknown) {
    return toNetError(err).message;
}

/** Network-ish failures worth telling the user about (not cancelled requests or programming errors). */
export function isConnectionProblem(err: unknown) {
    const { kind } = toNetError(err);
    return kind === 'offline' || kind === 'network' || kind === 'timeout' || kind === 'server' || kind === 'rate';
}

/* ---------- requests ---------- */

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Waits for the given time, and also until the device is back online. */
async function backoff(attempt: number, retryAfter?: string | null) {
    const fromHeader = retryAfter ? Number(retryAfter) * 1000 : NaN;
    const delay = Number.isFinite(fromHeader) ? Math.min(fromHeader, 10_000) : 700 * 2 ** attempt + Math.random() * 300;
    await sleep(delay);
    if (!navigator.onLine) {
        await new Promise<void>((resolve) => window.addEventListener('online', () => resolve(), { once: true }));
    }
}

export interface RequestOptions {
    init?: RequestInit;
    /** Milliseconds before giving up on one try. Each retry gets 5 seconds more. */
    timeoutMs?: number;
    /** Extra tries after a timeout, a dropped connection or a 5xx/429 answer. */
    retries?: number;
}

/** fetch() + JSON with a timeout, automatic retries and friendly NetError failures. */
export async function requestJson<T>(url: string, { init, timeoutMs = 15_000, retries = 2 }: RequestOptions = {}): Promise<T> {
    for (let attempt = 0; ; attempt++) {
        if (!navigator.onLine) throw new NetError('offline');
        const started = performance.now();
        const controller = new AbortController();
        const limit = timeoutMs + attempt * 5000;
        const timer = setTimeout(() => controller.abort(new DOMException('Request timed out', 'TimeoutError')), limit);
        let res: Response;
        try {
            res = await fetch(url, { ...init, signal: controller.signal });
        } catch (err) {
            const error = controller.signal.aborted ? new NetError('timeout') : toNetError(err);
            reportTiming(error.kind === 'timeout' ? limit : performance.now() - started);
            if ((error.kind === 'timeout' || error.kind === 'network') && attempt < retries) {
                await backoff(attempt);
                continue;
            }
            throw error;
        } finally {
            clearTimeout(timer);
        }
        reportTiming(performance.now() - started);
        if (!res.ok) {
            const retryable = res.status === 408 || res.status === 429 || res.status >= 500;
            if (retryable && attempt < retries) {
                await backoff(attempt, res.headers.get('Retry-After'));
                continue;
            }
            const kind = kindForStatus(res.status);
            throw new NetError(kind, MESSAGES[kind], res.status);
        }
        try {
            return (await res.json()) as T;
        } catch {
            throw new NetError('server', 'The server sent an answer we could not read. Please try again.', res.status);
        }
    }
}
