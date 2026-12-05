import { useState } from 'react';
import { DEMO_FLASHCARDS } from '@/data/flashcards';
import { subjectInfo } from '@/data/subjects';
import styles from './flashcards-section.module.css';

/** Card colour theme for a subject (subjects without a theme use the default look). */
const themeClass = (subject: string) => styles[`theme${subject.charAt(0).toUpperCase()}${subject.slice(1)}`] ?? '';

/** Saved flashcards: tap to flip, × to delete. */
export function FlashcardsSection() {
    const [flipped, setFlipped] = useState<Set<string>>(new Set());
    const [cards, setCards] = useState(DEMO_FLASHCARDS);
    return (
        <div className={`${styles.root} contents`}>
            <section id="flashcards" className={styles.flashcardsSection} aria-labelledby="flashcards-title">
                <div className={styles.flashcardsHeader}>
                    <div className={styles.flashcardsHeading}>
                        <div className={styles.flashcardsKicker}>Flashcards</div>
                        <h2 id="flashcards-title">Saved cards</h2>
                        <p>
                            Turn Zine’s explanations into quick-recall practice. Tap a card to reveal its explanation, and search when your
                            deck grows.
                        </p>
                    </div>
                    <div className={styles.flashcardsStats}>
                        <div className={styles.flashcardsCount}>
                            <strong>{cards.length}</strong>
                            <span>{cards.length === 1 ? 'card' : 'cards'} saved</span>
                        </div>
                        {cards.length > 0 && (
                            <>
                                <button type="button" className={styles.clearDeck} onClick={() => setCards([])}>
                                    Clear all cards
                                </button>
                                <span className={styles.clearDeckHint}>Removes every saved card</span>
                            </>
                        )}
                    </div>
                </div>
                {cards.length > 0 ? (
                    <div className={styles.flashcardsGrid} role="region" aria-label="Horizontally scrollable flashcards" tabIndex={0}>
                        {cards.map((card) => {
                            const isFlipped = flipped.has(card.id);
                            const label = subjectInfo(card.subject).name;
                            return (
                                <div key={card.id} className={styles.flashcardItem}>
                                    <button
                                        type="button"
                                        className={`${styles.flashcardTile} ${themeClass(card.subject)} ${isFlipped ? styles.flipped : ''}`}
                                        aria-pressed={isFlipped}
                                        onClick={() =>
                                            setFlipped((s) => {
                                                const n = new Set(s);
                                                if (n.has(card.id)) n.delete(card.id);
                                                else n.add(card.id);
                                                return n;
                                            })
                                        }
                                    >
                                        <span className={`${styles.flashcardFace} ${styles.flashcardFront}`}>
                                            <span className={styles.flashcardFaceLabel}>{label}</span>
                                            <strong>{card.term}</strong>
                                            <span className={styles.flashcardHint}>
                                                Tap to reveal <span aria-hidden="true">↗</span>
                                            </span>
                                        </span>
                                        <span className={`${styles.flashcardFace} ${styles.flashcardBack}`}>
                                            <span className={styles.flashcardFaceLabel}>{label} · Exam-ready explanation</span>
                                            <span>{card.explanation}</span>
                                            <span className={styles.flashcardMeta}>
                                                {card.topic} ·{' '}
                                                {new Date(card.createdAt).toLocaleDateString('en-GB', {
                                                    day: 'numeric',
                                                    month: 'short',
                                                })}
                                            </span>
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        className={styles.flashcardDelete}
                                        onClick={() => setCards((c) => c.filter((x) => x.id !== card.id))}
                                        aria-label={`Delete ${card.term}`}
                                    >
                                        ×
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className={styles.flashcardsEmpty}>
                        <div className={styles.flashcardsEmptyArt} aria-hidden="true">
                            <svg viewBox="0 0 64 64" fill="none">
                                <rect
                                    x="13"
                                    y="10"
                                    width="31"
                                    height="39"
                                    rx="5"
                                    transform="rotate(-8 13 10)"
                                    fill="#FFF1E5"
                                    stroke="#E6A066"
                                    strokeWidth="2"
                                />
                                <rect
                                    x="22"
                                    y="14"
                                    width="31"
                                    height="39"
                                    rx="5"
                                    transform="rotate(8 22 14)"
                                    fill="#FFF9F1"
                                    stroke="#E6A066"
                                    strokeWidth="2"
                                />
                                <path d="M30 28h13M29 33h9" stroke="#C6732B" strokeWidth="2" strokeLinecap="round" />
                            </svg>
                        </div>
                        <div>
                            <strong>Your memory deck is empty</strong>
                            <p>Ask Zine, “Make flashcards about photosynthesis,” and your cards will appear here for review.</p>
                        </div>
                    </div>
                )}
            </section>
        </div>
    );
}
