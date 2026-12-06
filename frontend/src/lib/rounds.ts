import { readStored, writeStored } from '@/lib/storage';

export type RoundSize = number | 'all';

export interface Round {
    start: number;
    end: number;
}

const STORAGE_KEY = 'qx-paper-count';
const DEFAULT_SIZE = 10;

export function roundsOf(total: number, size: RoundSize): Round[] {
    const length = size === 'all' ? total : Math.min(size, total);
    if (length < 1) return [];
    return Array.from({ length: Math.ceil(total / length) }, (_, i) => ({
        start: i * length + 1,
        end: Math.min((i + 1) * length, total),
    }));
}

export function readRoundSize(): RoundSize {
    const saved = readStored(STORAGE_KEY);
    if (saved === 'all') return 'all';
    const size = Number(saved);
    return Number.isInteger(size) && size >= 1 ? size : DEFAULT_SIZE;
}

export const saveRoundSize = (size: RoundSize) => writeStored(STORAGE_KEY, String(size));
