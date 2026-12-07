/** Accounts: sign in, sign up, sign out and password reset, against the Laravel API. */
import { ApiError, api, clearSession, saveSession, sessionUser, type SessionUser, submitForm } from '@/lib/api';
import { userMessage } from '@/lib/network';

interface AuthResponse {
    user: SessionUser;
    token: string;
}

/** The signed-in user, or null. Synchronous, so pages can read it on render. */
export const currentUser = (): SessionUser | null => sessionUser();

/** Turns a failed request into the sentence shown on the form. */
const errorText = (error: unknown): string => (error instanceof ApiError ? error.message : userMessage(error));

/** Returns an error message, or null on success. */
export async function signIn(email: string, password: string): Promise<string | null> {
    try {
        const { user, token } = await submitForm<AuthResponse>('/auth/login', { email: email.trim(), password });
        saveSession(token, user);
        return null;
    } catch (error) {
        return errorText(error);
    }
}

/** Emails a one-time code for sign-up. Returns an error message, or null when the request was accepted. */
export async function sendSignupCode(email: string): Promise<string | null> {
    try {
        await submitForm<{ message: string }>('/auth/otp/send', { email: email.trim().toLowerCase() });
        return null;
    } catch (error) {
        return errorText(error);
    }
}

/** Returns an error message, or null on success. */
export async function signUp(name: string, email: string, password: string, code: string): Promise<string | null> {
    try {
        const { user, token } = await submitForm<AuthResponse>('/auth/register', {
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password,
            code,
        });
        saveSession(token, user);
        return null;
    } catch (error) {
        return errorText(error);
    }
}

/** Ends the session on the server (best effort) and clears it on this device. */
export function signOut() {
    void api('/auth/logout', { method: 'POST' }).catch(() => undefined);
    clearSession();
}

/** Asks for a reset email. The answer is the same whether or not the email has an account. */
export async function requestPasswordReset(email: string): Promise<string | null> {
    try {
        await submitForm('/auth/forgot-password', { email: email.trim().toLowerCase() });
        return null;
    } catch (error) {
        return errorText(error);
    }
}

/** Our own Google sign-in (Quiz GM Core on the API). The student is sent to Google and comes back here. */
export const GOOGLE_SIGN_IN_URL = 'https://api.quiz.gm/?quizgm_google=start';

export function startGoogleSignIn() {
    window.location.assign(GOOGLE_SIGN_IN_URL);
}

/** Trades the one-time code from Google's sign-in for the login token. Returns an error message, or null. */
export async function completeGoogleSignIn(code: string): Promise<string | null> {
    try {
        const { user, token } = await submitForm<AuthResponse>('/auth/google/exchange', { code });
        saveSession(token, user);
        return null;
    } catch (error) {
        return errorText(error);
    }
}
