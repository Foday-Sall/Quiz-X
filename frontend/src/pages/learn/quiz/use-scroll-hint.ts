import { useRef, useState } from 'react';

const SCROLL_DISMISS_PX = 18;

/** Hides the "Scroll for more" hint once the player has scrolled on the current question. */
export function useScrollHint(index: number) {
    const ref = useRef<HTMLDivElement>(null);
    const [dismissedFor, setDismissedFor] = useState<number | null>(null);

    const onScroll = () => {
        if (dismissedFor !== index && (ref.current?.scrollTop ?? 0) > SCROLL_DISMISS_PX) setDismissedFor(index);
    };

    return { ref, onScroll, dismissed: dismissedFor === index };
}
