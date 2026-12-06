import { useState } from 'react';
import styles from './exit-quiz-dialog.module.css';

const CLOSE_MS = 160;

/** Confirmation shown when a player leaves a quiz mid-round. */
export function ExitQuizDialog({ onStay, onExit }: { onStay: () => void; onExit: () => void }) {
    const [closing, setClosing] = useState<'stay' | 'exit' | null>(null);

    const close = (choice: 'stay' | 'exit') => {
        if (closing) return;
        setClosing(choice);
        window.setTimeout(choice === 'stay' ? onStay : onExit, CLOSE_MS);
    };

    return (
        <div className={`${styles.scrim} ${closing ? styles.scrimClosing : ''}`} role="presentation">
            <div
                className={`${styles.card} ${closing ? styles.cardClosing : ''}`}
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="exit-quiz-title"
                aria-describedby="exit-quiz-body"
            >
                <svg viewBox="0 0 132 104" className={styles.art} aria-hidden="true">
                    <rect x="12" y="14" width="62" height="78" rx="8" className={styles.door} />
                    <circle cx="62" cy="54" r="3.5" className={styles.knob} />
                    <g className={styles.arrow}>
                        <path d="M46 52 H92 M82 42 L93 52 L82 62" />
                    </g>
                    <path
                        className={styles.heart}
                        d="M110 18 C104 9 91 13 92 23 C93 31 103 37 110 43 C117 37 127 31 128 23 C129 13 116 9 110 18 Z"
                    />
                </svg>
                <h2 id="exit-quiz-title" className={styles.title}>
                    Leave this quiz?
                </h2>
                <p className={styles.body}>Your heart has already been used for this quiz.</p>
                <p id="exit-quiz-body" className={styles.body}>
                    If you exit now, the heart will not be returned. Wrong answers can also use additional hearts. Hearts refill one at a
                    time every 30 minutes.
                </p>
                <div className={styles.actions}>
                    <button type="button" className={styles.primary} onClick={() => close('stay')}>
                        Continue quiz
                    </button>
                    <button type="button" className={styles.secondary} onClick={() => close('exit')}>
                        Exit quiz
                    </button>
                </div>
            </div>
        </div>
    );
}
