/** Accounts live in PocketBase (the built-in `users` collection). The SDK keeps the session in localStorage. */
import { toNetError } from '@/lib/net';
import { pb } from '@/lib/pb';

export interface DemoUser {
    name: string;
    email: string;
}

/** The signed-in user, or null. Synchronous, so pages can read it on render. */
export function currentUser(): DemoUser | null {
    if (!pb.authStore.isValid) return null;
    const record = pb.authStore.record as { name?: string; email?: string } | null;
    const { name, email } = record ?? {};
    return { name: name ?? '', email: email ?? '' };
}

/** Returns an error message, or null on success. */
export async function signIn(email: string, password: string): Promise<string | null> {
    try {
        await pb.collection('users').authWithPassword(email.trim(), password);
        return null;
    } catch (err) {
        // Only a real "wrong email or password" answer says so; offline, slow or server problems say what really happened.
        const { kind, message } = toNetError(err);
        if (kind === 'bad' || kind === 'auth' || kind === 'notfound') return 'These credentials do not match our records.';
        return message;
    }
}

/** Returns an error message, or null on success. */
export async function signUp(name: string, email: string, password: string): Promise<string | null> {
    try {
        await pb.collection('users').create({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password,
            passwordConfirm: password,
        });
    } catch (err) {
        const problem = toNetError(err);
        if (problem.kind !== 'bad') return problem.message;
        const data = (err as { response?: { data?: Record<string, { message?: string }> } }).response?.data ?? {};
        const first = Object.values(data)[0]?.message;
        return first ?? 'We could not create the account. The email may already be taken.';
    }
    return signIn(email, password);
}

export function signOut() {
    pb.authStore.clear();
}

/** Password reset by email is not set up yet. */
export async function requestPasswordReset(email: string): Promise<string | null> {
    void email;
    return 'Password reset by email is not set up yet. Ask the team to reset your password.';
}
