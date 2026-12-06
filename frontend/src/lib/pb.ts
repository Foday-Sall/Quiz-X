import PocketBase from 'pocketbase';
import { reportTiming } from '@/lib/net';

/** PocketBase backend. Same origin: nginx forwards /api/ to PocketBase. The SDK stores the session in localStorage. */
export const pb = new PocketBase(window.location.origin);

/** A request that hangs longer than this fails with a friendly "slow connection" message instead of spinning forever. */
const PB_TIMEOUT_MS = 20_000;

pb.beforeSend = (url, options) => {
    if (typeof AbortSignal.timeout === 'function') {
        const timeout = AbortSignal.timeout(PB_TIMEOUT_MS);
        if (!options.signal) options.signal = timeout;
        else if (typeof AbortSignal.any === 'function') options.signal = AbortSignal.any([options.signal, timeout]);
    }
    // Time every request so the app can show the "slow connection" pill.
    const base = options.fetch ?? window.fetch.bind(window);
    options.fetch = async (input, init) => {
        const started = performance.now();
        try {
            return await base(input, init);
        } finally {
            reportTiming(performance.now() - started);
        }
    };
    return { url, options };
};
