/** Quiz sound effects (files in public/quiz/sounds). Muting is remembered per browser. */

const SOUNDS = {
    pop: '/quiz/sounds/pop.mp3',
    correct: '/quiz/sounds/correct_answer.mp3',
    wrong: '/quiz/sounds/wrong_answer.mp3',
    win: '/quiz/sounds/win.mp3',
    streak3: '/quiz/sounds/external/streak-3.mp3',
    streak6: '/quiz/sounds/external/streak-6.mp3',
    streak10: '/quiz/sounds/external/streak-10.mp3',
} as const;

export type SoundId = keyof typeof SOUNDS;

const MUTED_KEY = 'quizMuted';
const cache = new Map<SoundId, HTMLAudioElement>();

/** Loads every sound up front so the first play has no delay. */
export function preloadSounds() {
    for (const id of Object.keys(SOUNDS) as SoundId[]) {
        if (cache.has(id)) continue;
        const audio = new Audio(SOUNDS[id]);
        audio.preload = 'auto';
        cache.set(id, audio);
    }
}

export const isMuted = () => localStorage.getItem(MUTED_KEY) === '1';
export const setMuted = (muted: boolean) => localStorage.setItem(MUTED_KEY, muted ? '1' : '0');

export function playSound(id: SoundId, volume = 0.3, playbackRate = 1) {
    if (isMuted()) return;
    preloadSounds();
    const audio = cache.get(id)!;
    try {
        audio.currentTime = 0;
        audio.volume = volume;
        audio.playbackRate = playbackRate;
        void audio.play().catch(() => {});
    } catch {
        /* autoplay blocked or unsupported: ignore */
    }
}
