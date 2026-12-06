import PocketBase from 'pocketbase';

/** PocketBase backend. Same origin: nginx forwards /api/ to PocketBase. The SDK stores the session in localStorage. */
export const pb = new PocketBase(window.location.origin);
