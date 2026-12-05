/**
 * Demo accounts, stored only in this browser (localStorage). No server, no real passwords.
 * A ready-made account always exists: demo@quiz.gm / Demo1234
 */
export interface DemoUser {
    name: string;
    email: string;
}

const USERS_KEY = 'qx-demo-users';
const SESSION_KEY = 'qx-demo-session';
const DEMO_ACCOUNT = { name: 'Demo Student', email: 'demo@quiz.gm', password: 'Demo1234' };

type StoredUser = DemoUser & { password: string };

function readUsers(): StoredUser[] {
    try {
        const list = JSON.parse(localStorage.getItem(USERS_KEY) ?? '[]') as StoredUser[];
        return list.some((u) => u.email === DEMO_ACCOUNT.email) ? list : [DEMO_ACCOUNT, ...list];
    } catch {
        return [DEMO_ACCOUNT];
    }
}

export function currentUser(): DemoUser | null {
    try {
        return JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null') as DemoUser | null;
    } catch {
        return null;
    }
}

function startSession(user: StoredUser) {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ name: user.name, email: user.email }));
}

/** Returns an error message, or null on success. */
export function signIn(email: string, password: string): string | null {
    const user = readUsers().find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || user.password !== password) return 'These credentials do not match our records.';
    startSession(user);
    return null;
}

export function emailTaken(email: string): boolean {
    const clean = email.trim().toLowerCase();
    return readUsers().some((u) => u.email.toLowerCase() === clean);
}

/** Returns an error message, or null on success. */
export function signUp(name: string, email: string, password: string): string | null {
    const users = readUsers();
    const clean = email.trim().toLowerCase();
    if (users.some((u) => u.email.toLowerCase() === clean)) return 'The email has already been taken.';
    const user = { name: name.trim(), email: clean, password };
    localStorage.setItem(USERS_KEY, JSON.stringify([...users, user]));
    startSession(user);
    return null;
}

export function signOut() {
    localStorage.removeItem(SESSION_KEY);
}

export function resetPassword(email: string, password: string) {
    const clean = email.trim().toLowerCase();
    const users = readUsers().map((u) => (u.email.toLowerCase() === clean ? { ...u, password } : u));
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
}
