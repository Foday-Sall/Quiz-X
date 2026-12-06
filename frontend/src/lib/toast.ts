import { useSyncExternalStore } from 'react';
import { errorMessage } from '@/lib/net';

/* A tiny toast (snackbar) store. Call toast.success('Saved') from anywhere; <Toaster /> shows them. */

export type ToastTone = 'info' | 'success' | 'warning' | 'error' | 'loading';

export interface ToastAction {
    label: string;
    onClick: () => void;
}

export interface ToastItem {
    id: string;
    tone: ToastTone;
    title: string;
    description?: string;
    action?: ToastAction;
}

export interface ToastOptions {
    /** Reuse an id to replace a toast instead of stacking a new one. */
    id?: string;
    description?: string;
    action?: ToastAction;
    /** Milliseconds on screen. Loading toasts stay until dismissed. */
    duration?: number;
}

const MAX_VISIBLE = 3;
const listeners = new Set<() => void>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
let items: ToastItem[] = [];
let counter = 0;

function emit() {
    listeners.forEach((listener) => listener());
}

function defaultDuration(tone: ToastTone, hasAction: boolean) {
    if (tone === 'loading') return Infinity;
    if (tone === 'error' || hasAction) return 7000;
    return 4000;
}

function show(tone: ToastTone, title: string, options: ToastOptions = {}): string {
    const id = options.id ?? `t${++counter}`;
    const item: ToastItem = { id, tone, title, description: options.description, action: options.action };
    items = [...items.filter((t) => t.id !== id), item].slice(-MAX_VISIBLE);
    clearTimeout(timers.get(id));
    const duration = options.duration ?? defaultDuration(tone, Boolean(options.action));
    if (Number.isFinite(duration))
        timers.set(
            id,
            setTimeout(() => dismiss(id), duration),
        );
    emit();
    return id;
}

function dismiss(id?: string) {
    if (id === undefined) {
        timers.forEach((timer) => clearTimeout(timer));
        timers.clear();
        items = [];
    } else {
        clearTimeout(timers.get(id));
        timers.delete(id);
        items = items.filter((t) => t.id !== id);
    }
    emit();
}

interface PromiseMessages<T> {
    loading: string;
    success: string | ((value: T) => string);
    /** Defaults to a friendly message for the error (offline, timeout, ...). */
    error?: string | ((err: unknown) => string);
}

async function promise<T>(work: Promise<T>, messages: PromiseMessages<T>, options: ToastOptions = {}): Promise<T> {
    const id = show('loading', messages.loading, options);
    try {
        const value = await work;
        show('success', typeof messages.success === 'function' ? messages.success(value) : messages.success, { ...options, id });
        return value;
    } catch (err) {
        const text =
            messages.error === undefined ? errorMessage(err) : typeof messages.error === 'function' ? messages.error(err) : messages.error;
        show('error', text, { ...options, id });
        throw err;
    }
}

export const toast = {
    info: (title: string, options?: ToastOptions) => show('info', title, options),
    success: (title: string, options?: ToastOptions) => show('success', title, options),
    warning: (title: string, options?: ToastOptions) => show('warning', title, options),
    error: (title: string, options?: ToastOptions) => show('error', title, options),
    loading: (title: string, options?: ToastOptions) => show('loading', title, options),
    dismiss,
    promise,
};

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};
const getItems = () => items;
const EMPTY: ToastItem[] = [];

export function useToasts(): ToastItem[] {
    return useSyncExternalStore(subscribe, getItems, () => EMPTY);
}
