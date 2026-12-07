/**
 * Client for the Quiz GM API. Same origin: nginx sends /api/ to the WordPress plugin (Quiz GM Core).
 * Sign-in returns a Sanctum token, kept in localStorage and sent as a Bearer header.
 */
import { NetworkError, requestWithRetry } from '@/lib/network';

const TOKEN_KEY = 'qx-auth-token';
const USER_KEY = 'qx-auth-user';

export interface SessionUser {
    name: string;
    email: string;
    /** Signed link to the profile photo, or null when none is set. */
    avatarUrl?: string | null;
}

/** An HTTP error the server explained, e.g. a validation message. */
export class ApiError extends Error {
    constructor(
        message: string,
        readonly status: number,
    ) {
        super(message);
        this.name = 'ApiError';
    }
}

export const getToken = (): string | null => localStorage.getItem(TOKEN_KEY);

export function sessionUser(): SessionUser | null {
    if (!getToken()) return null;
    try {
        return JSON.parse(localStorage.getItem(USER_KEY) ?? 'null') as SessionUser | null;
    } catch {
        return null;
    }
}

export function saveSession(token: string, user: SessionUser) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
}

function requestHeaders(hasBody: boolean): Record<string, string> {
    const token = getToken();
    return {
        Accept: 'application/json',
        ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
}

interface ApiOptions {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    /** A JSON value, or a FormData upload (sent as multipart, so the browser sets the Content-Type). */
    body?: unknown;
}

/** Calls the API with timeouts and retries. Throws NetworkError for connection and server problems. */
export async function api<T>(path: string, { method = 'GET', body }: ApiOptions = {}): Promise<T> {
    const isUpload = body instanceof FormData;
    const res = await requestWithRetry(`/api${path}`, {
        method,
        headers: requestHeaders(body !== undefined && !isUpload),
        body: body === undefined ? undefined : isUpload ? body : JSON.stringify(body),
        retries: method === 'GET' ? 2 : 0,
    }).catch((error: unknown) => {
        if (error instanceof NetworkError && error.kind === 'auth') clearSession();
        throw error;
    });
    return (await res.json()) as T;
}

/**
 * Sends a form (sign in, sign up, reset). Unlike api(), it keeps the server's own message
 * (for example "The email has already been taken.") and throws ApiError with it.
 */
export async function submitForm<T>(path: string, body?: unknown): Promise<T> {
    const res = await fetch(`/api${path}`, {
        method: 'POST',
        headers: requestHeaders(body !== undefined),
        body: body === undefined ? undefined : JSON.stringify(body),
    }).catch(() => {
        throw new NetworkError('offline');
    });
    const data = (await res.json().catch(() => ({}))) as { message?: string; errors?: Record<string, string[]> };
    if (!res.ok) {
        const firstError = data.errors ? Object.values(data.errors)[0]?.[0] : undefined;
        throw new ApiError(firstError ?? data.message ?? 'Something went wrong. Please try again.', res.status);
    }
    return data as T;
}
