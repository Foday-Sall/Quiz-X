import {
    Atom,
    BookOpenText,
    Calculator,
    Dna,
    FileText,
    FlaskConical,
    Globe2,
    Landmark,
    Microscope,
    Play,
    Search,
    Sparkles,
    Sprout,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Scope } from '@/components/learn/section-scope';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DEMO_FLASHCARDS } from '@/data/flashcards';
import { DEMO_PRACTICE } from '@/data/practice-quizzes';
import { EXAM_LABELS, PAPER_SUBJECTS, subjectInfo } from '@/data/subjects';
import { pctOf, relativeTime } from '@/lib/format';
import { type LearnState } from '@/lib/progress';

const PAPER_ICONS: Record<string, typeof Atom> = {
    english: BookOpenText,
    maths: Calculator,
    ses: Globe2,
    science: Microscope,
    agriculture: Sprout,
    physics: Atom,
    biology: Dna,
    chemistry: FlaskConical,
    geography: Globe2,
    'financial-accounting': Landmark,
};

export function QuizTab({ state }: { state: LearnState }) {
    const examLabel = EXAM_LABELS[state.examSystem];
    const attempts = state.attempts.filter((a) => a.mode === 'past-paper');
    const [query, setQuery] = useState('');
    const [flipped, setFlipped] = useState<Set<string>>(new Set());
    const [cards, setCards] = useState(DEMO_FLASHCARDS);
    const [practice, setPractice] = useState(DEMO_PRACTICE);
    const shownPractice = practice.filter((p) => `${p.topic} ${p.subject}`.toLowerCase().includes(query.toLowerCase()));
    const scorePct = (s: number, t: number) => pctOf(s, t);
    const scoreTone = (s: number, t: number) => {
        const p = scorePct(s, t);
        return p >= 80 ? 'score-badge score-badge-success' : p >= 60 ? 'score-badge score-badge-progress' : 'score-badge score-badge-retry';
    };
    const fullDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

    return (
        <div className="w-full min-w-0 max-w-full space-y-6 overflow-x-clip">
            <Scope name="past-papers">
                <div id="past-papers" className="quiz-past-papers">
                    <div className="section-heading">
                        <div>
                            <div className="section-title">Past Papers</div>
                            <p className="section-subtitle">{examLabel} practice for your exam path</p>
                        </div>
                        <span className="exam-badge">{examLabel}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 md:gap-4">
                        {PAPER_SUBJECTS[state.examSystem].map((subject) => {
                            const Icon = PAPER_ICONS[subject.slug] ?? BookOpenText;
                            return (
                                <a
                                    key={subject.slug}
                                    href={`/learn/${subject.slug}/quiz?mode=past-paper&from=quiz`}
                                    className="subject-card"
                                >
                                    <span className="subject-icon" aria-hidden="true">
                                        <Icon size={27} strokeWidth={1.85} />
                                    </span>
                                    <span className="year-pill">{subject.range}</span>
                                    <span className="subject-name">[{subject.label}]</span>
                                    <span className="subject-caption">{subject.caption}</span>
                                    <span className="subject-action">View papers</span>
                                </a>
                            );
                        })}
                    </div>
                </div>
            </Scope>

            <Scope name="attempts">
                <div id="attempts" className="history-section">
                    <div className="history-title">
                        <span className="history-title-mark" aria-hidden="true" />
                        <span>Your Past Paper Attempts</span>
                    </div>
                    <div className="history-shell">
                        {attempts.length > 0 ? (
                            <>
                                <div className="hidden overflow-x-auto sm:block">
                                    <div className="min-w-[480px]">
                                        <Table>
                                            <TableHeader>
                                                <TableRow className="history-table-head hover:bg-transparent">
                                                    <TableHead className="history-head">Subject</TableHead>
                                                    <TableHead className="history-head">Score</TableHead>
                                                    <TableHead className="history-head">Date</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {attempts.map((a) => (
                                                    <TableRow key={a.id} className="history-row">
                                                        <TableCell>
                                                            <span className="history-subject">[{subjectInfo(a.subject).name}]</span>
                                                        </TableCell>
                                                        <TableCell>
                                                            <div className="score-cell">
                                                                <span className={scoreTone(a.score, a.totalQuestions)}>
                                                                    {a.score}/{a.totalQuestions}
                                                                </span>
                                                                <span className="score-progress">
                                                                    <span style={{ width: `${scorePct(a.score, a.totalQuestions)}%` }} />
                                                                </span>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="history-date">
                                                            <div className="flex items-center justify-end gap-2">
                                                                <span>{fullDate(a.completedAt)}</span>
                                                            </div>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                </div>
                                <div className="history-mobile-list sm:hidden">
                                    {attempts.map((a) => (
                                        <div key={a.id} className="history-mobile-card">
                                            <div className="flex items-center justify-between gap-3">
                                                <span className="history-subject truncate">[{subjectInfo(a.subject).name}]</span>
                                                <div className="score-cell">
                                                    <span className={scoreTone(a.score, a.totalQuestions)}>
                                                        {a.score}/{a.totalQuestions}
                                                    </span>
                                                    <span className="score-progress">
                                                        <span style={{ width: `${scorePct(a.score, a.totalQuestions)}%` }} />
                                                    </span>
                                                </div>
                                            </div>
                                            <p className="history-date">{fullDate(a.completedAt)}</p>
                                        </div>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <div className="history-empty">
                                <FileText className="history-empty-icon" strokeWidth={2.2} />
                                <h3>No quiz attempts yet</h3>
                                <p>Take your first quiz to see your results here.</p>
                            </div>
                        )}
                    </div>
                </div>
            </Scope>

            <Scope name="flashcards">
                <section id="flashcards" className="flashcards-section" aria-labelledby="flashcards-title">
                    <div className="flashcards-header">
                        <div className="flashcards-heading">
                            <div className="flashcards-kicker">Flashcards</div>
                            <h2 id="flashcards-title">Saved cards</h2>
                            <p>
                                Turn Zine’s explanations into quick-recall practice. Tap a card to reveal its explanation, and search when
                                your deck grows.
                            </p>
                        </div>
                        <div className="flashcards-stats">
                            <div className="flashcards-count">
                                <strong>{cards.length}</strong>
                                <span>{cards.length === 1 ? 'card' : 'cards'} saved</span>
                            </div>
                            {cards.length > 0 && (
                                <>
                                    <button type="button" className="clear-deck" onClick={() => setCards([])}>
                                        Clear all cards
                                    </button>
                                    <span className="clear-deck-hint">Removes every saved card</span>
                                </>
                            )}
                        </div>
                    </div>
                    {cards.length > 0 ? (
                        <div className="flashcards-grid" role="region" aria-label="Horizontally scrollable flashcards" tabIndex={0}>
                            {cards.map((card) => {
                                const isFlipped = flipped.has(card.id);
                                const label = subjectInfo(card.subject).name;
                                return (
                                    <div key={card.id} className="flashcard-item">
                                        <button
                                            type="button"
                                            className={`flashcard-tile theme-${card.subject} ${isFlipped ? 'flipped' : ''}`}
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
                                            <span className="flashcard-face flashcard-front">
                                                <span className="flashcard-face-label">{label}</span>
                                                <strong>{card.term}</strong>
                                                <span className="flashcard-hint">
                                                    Tap to reveal <span aria-hidden="true">↗</span>
                                                </span>
                                            </span>
                                            <span className="flashcard-face flashcard-back">
                                                <span className="flashcard-face-label">{label} · Exam-ready explanation</span>
                                                <span>{card.explanation}</span>
                                                <span className="flashcard-meta">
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
                                            className="flashcard-delete"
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
                        <div className="flashcards-empty">
                            <div className="flashcards-empty-art" aria-hidden="true">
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
            </Scope>

            <Scope name="practice-quizzes">
                <div id="quiz-history" className="quiz-history" role="region" aria-label="Practice quizzes">
                    <div className="quiz-history-header">
                        <div className="section-title">Practice Quizzes</div>
                        <button
                            className="create-practice-btn"
                            aria-label="Create practice quiz"
                            onClick={() => location.assign('/learn/science/quiz?from=quiz')}
                        >
                            <Sparkles className="size-4" />
                            <span>Create quiz</span>
                        </button>
                    </div>
                    <div className="quiz-history-search">
                        <Search className="size-4 shrink-0 text-[#98a2b3]" />
                        <input
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search practice quizzes"
                            aria-label="Search practice quizzes"
                            className="quiz-history-input"
                        />
                    </div>
                    {shownPractice.length === 0 ? (
                        <div className="practice-empty-state">
                            <div className="practice-empty-icon">
                                <Sparkles className="h-8 w-8 text-[#e86f3f]" strokeWidth={2.5} />
                            </div>
                            <p className="text-sm font-bold text-[#1f2937]">No practice quizzes yet</p>
                            <p className="mx-auto mt-1 max-w-[280px] text-xs text-gray-400">
                                Create your first custom practice quiz using the button above
                            </p>
                        </div>
                    ) : (
                        <div className="practice-history-list">
                            {shownPractice.map((item) => {
                                const meta = subjectInfo(item.subject);
                                return (
                                    <div key={item.id} className="practice-card">
                                        <div className="flex min-w-0 flex-1 items-center gap-3">
                                            <div className="practice-icon" style={{ background: meta.color, color: meta.text }}>
                                                <Sparkles className="h-5 w-5" strokeWidth={2.5} />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="practice-title">{item.topic}</p>
                                                <p className="practice-meta">
                                                    <span>{meta.name}</span>
                                                    <span>·</span>
                                                    <span>{item.questionCount} questions</span>
                                                    <span>·</span>
                                                    <span>{item.difficulty}</span>
                                                    <span>·</span>
                                                    <span>{relativeTime(item.createdAt)}</span>
                                                </p>
                                            </div>
                                        </div>
                                        <div className="practice-actions">
                                            <button
                                                className="replay-btn"
                                                onClick={() => location.assign(`/learn/${item.subject}/quiz?from=quiz`)}
                                            >
                                                <Play className="size-4" />
                                                <span>Replay</span>
                                            </button>
                                            <button
                                                type="button"
                                                className="delete-btn"
                                                onClick={() => setPractice((p) => p.filter((x) => x.id !== item.id))}
                                                aria-label={`Delete ${item.topic}`}
                                            >
                                                <Trash2 className="size-4" />
                                                <span>Delete</span>
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </Scope>
        </div>
    );
}
