import { ArrowLeft, Check, ChevronDown, ChevronRight, FileText, GraduationCap, Lock, Search, Shuffle, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { PickerSheet } from '@/components/picker-sheet';
import { PAPER_SUBJECTS } from '@/data/subjects';
import { usePageMeta } from '@/hooks/use-page-meta';
import { useToast } from '@/hooks/use-toast';
import { fetchPapers, loadPaper, type PaperSummary } from '@/lib/papers';
import { userMessage } from '@/lib/network';
import '@/styles/app.css';
import styles from './papers-page.module.css';

/* Past paper chooser: pick a subject, then a year, then a round (a run of questions in paper order). */

const ALIASES: Record<string, string> = { agriculture: 'agricultural', accounting: 'financialaccounting' };

const PAGE = "min-h-screen bg-[#f8f9fb] font-['Google_Sans','Roboto',system-ui,sans-serif] text-[#202124]";
const CARD = 'rounded-2xl border border-[#dadce0] bg-white shadow-[0_1px_2px_rgba(60,64,67,0.08)]';
const HOVER_CARD = 'transition hover:shadow-[0_2px_8px_rgba(60,64,67,0.16)] active:scale-[0.99] disabled:opacity-60';
const TEXT_BUTTON = 'text-sm font-medium text-[#1a73e8] hover:underline';

function subjectLabel(exam: 'wassce' | 'gabece', slug: string): string {
    return PAPER_SUBJECTS[exam].find((s) => s.slug === slug)?.label ?? slug;
}

export default function PapersPage() {
    const params = useParams();
    const [search] = useSearchParams();
    const exam: 'wassce' | 'gabece' = search.get('exam') === 'gabece' ? 'gabece' : 'wassce';
    const requested = params.subject ?? '';
    const slug = ALIASES[requested] ?? requested;
    const label = subjectLabel(exam, requested);
    usePageMeta(`${label} past papers - Quiz GM`, `${exam.toUpperCase()} ${label} past papers.`);

    const [mode, setMode] = useState<'objective' | 'theory' | null>(null);
    const [subjectOpen, setSubjectOpen] = useState(false);
    const navigate = useNavigate();

    return (
        <div className={PAGE}>
            <header className="sticky top-0 z-10 border-b border-[#dadce0] bg-white/95 backdrop-blur">
                <div className="mx-auto flex w-full max-w-[720px] items-center gap-3 px-4 py-3">
                    <Link
                        to="/learn?tab=quiz"
                        aria-label="Back to Study"
                        className="grid size-10 shrink-0 place-items-center rounded-full text-[#5f6368] transition hover:bg-[#f1f3f4]"
                    >
                        <ArrowLeft className="size-5" />
                    </Link>
                    <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium uppercase tracking-wide text-[#5f6368]">{exam.toUpperCase()} past papers</p>
                        <h1 className="truncate text-xl font-normal text-[#202124]">{label}</h1>
                    </div>
                    <button
                        type="button"
                        onClick={() => setSubjectOpen(true)}
                        className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full px-3 text-sm font-medium text-[#1a73e8] transition hover:bg-[#e8f0fe]"
                    >
                        Subject
                        <ChevronDown className="size-4" aria-hidden="true" />
                    </button>
                </div>
            </header>

            <main className="mx-auto w-full max-w-[720px] px-4 pb-28 pt-5">
                {exam === 'gabece' && <ComingSoon title="GABECE papers are coming soon" onBack={() => history.back()} />}
                {exam === 'wassce' && mode === null && <PaperTypePicker onPick={(m) => setMode(m)} />}
                {exam === 'wassce' && mode === 'theory' && <ComingSoon onBack={() => setMode(null)} />}
                {exam === 'wassce' && mode === 'objective' && <PaperList slug={slug} onBack={() => setMode(null)} />}
            </main>
            {subjectOpen && (
                <PickerSheet
                    title="Choose a subject"
                    searchable
                    selected={requested}
                    options={PAPER_SUBJECTS[exam].map((item) => ({ value: item.slug, label: item.label, detail: item.caption }))}
                    onSelect={(value) => navigate(`/learn/papers/${value}?exam=${exam}`)}
                    onClose={() => setSubjectOpen(false)}
                />
            )}
        </div>
    );
}

function PaperTypePicker({ onPick }: { onPick: (m: 'objective' | 'theory') => void }) {
    return (
        <section className="grid gap-3">
            <p className="px-1 text-sm text-[#5f6368]">Choose a paper type</p>
            <button
                type="button"
                onClick={() => onPick('objective')}
                className={`${CARD} ${HOVER_CARD} flex items-center gap-4 p-5 text-left`}
            >
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#e8f0fe] text-[#1a73e8]">
                    <GraduationCap className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block text-base font-medium text-[#202124]">Objective</span>
                    <span className="block text-sm text-[#5f6368]">Multiple choice questions, by year</span>
                </span>
                <ChevronRight className="size-5 text-[#5f6368]" />
            </button>
            <div className={`${CARD} flex items-center gap-4 p-5 opacity-70`}>
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#f1f3f4] text-[#5f6368]">
                    <FileText className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block text-base font-medium text-[#202124]">Theory</span>
                    <span className="block text-sm text-[#5f6368]">Coming soon</span>
                </span>
                <Lock className="size-5 text-[#9aa0a6]" />
            </div>
        </section>
    );
}

function ComingSoon({ title = 'Theory papers are coming soon', onBack }: { title?: string; onBack: () => void }) {
    return (
        <section className={`${CARD} p-8 text-center`}>
            <p className="text-base font-medium text-[#202124]">{title}</p>
            <p className="mt-1 text-sm text-[#5f6368]">Practise the WASSCE objective papers for now.</p>
            <button
                type="button"
                onClick={onBack}
                className="mt-5 rounded-full bg-[#1a73e8] px-6 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#1765cc]"
            >
                Back
            </button>
        </section>
    );
}

function PaperList({ slug, onBack }: { slug: string; onBack: () => void }) {
    const navigate = useNavigate();
    const toast = useToast();
    const [papers, setPapers] = useState<PaperSummary[] | null>(null);
    const [error, setError] = useState('');
    const [opening, setOpening] = useState<string | null>(null);
    const [year, setYear] = useState<number | null>(null);
    const [attempt, setAttempt] = useState(0);
    const [query, setQuery] = useState('');
    const [order, setOrder] = useState<'newest' | 'oldest'>('newest');
    const [count, setCountState] = useState<QuestionCount>(readCount);
    const setCount = (value: QuestionCount) => {
        setCountState(value);
        saveCount(value);
    };

    useEffect(() => {
        let alive = true;
        fetchPapers(slug)
            .then((rows) => alive && setPapers(rows))
            .catch((e: unknown) => alive && setError(userMessage(e)));
        return () => {
            alive = false;
        };
    }, [slug, attempt]);

    const open = async (paper: PaperSummary, round: Round) => {
        const key = `${paper.id}:${round.start}`;
        setOpening(key);
        try {
            await loadPaper(slug, paper);
            const q = new URLSearchParams({ mode: 'past-paper', paper: String(paper.id), from: 'quiz' });
            if (count !== 'all') q.set('count', String(count));
            if (round.start > 1) q.set('start', String(round.start));
            navigate(`/learn/${slug}/quiz?${q.toString()}`);
        } catch (e) {
            // Keep the list on screen; say what went wrong so the player can tap again.
            toast.show(`${userMessage(e)} Tap the round to try again.`);
            setOpening(null);
        }
    };

    if (error)
        return (
            <Notice
                text={error}
                onBack={onBack}
                onRetry={() => {
                    setError('');
                    setPapers(null);
                    setAttempt((n) => n + 1);
                }}
            />
        );
    if (!papers) return <Loading />;
    if (papers.length === 0) return <Notice text="No objective papers for this subject yet." onBack={onBack} />;

    const allYears = groupByYear(papers);
    const chosen = year === null ? null : (allYears.find((row) => row.year === year) ?? null);

    if (chosen) {
        return (
            <section className={styles.fadeUp}>
                <div className="mb-5 flex items-center justify-between">
                    <button type="button" onClick={() => setYear(null)} className={TEXT_BUTTON}>
                        ← All years
                    </button>
                    <h2 className="text-2xl font-normal tabular-nums text-[#202124]">{chosen.year}</h2>
                </div>

                <div className={`${CARD} mb-5 p-4`}>
                    <CountPicker value={count} onChange={setCount} />
                </div>

                {chosen.papers.map((paper) => {
                    const rounds = roundsOf(paper.questions, count);
                    return (
                        <div key={paper.id} className="mb-6">
                            {chosen.papers.length > 1 && (
                                <p className="mb-2 px-1 text-sm font-medium text-[#5f6368]">{paperLabel(paper, chosen.papers.length)}</p>
                            )}
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                {rounds.map((round, index) => {
                                    const key = `${paper.id}:${round.start}`;
                                    return (
                                        <button
                                            key={key}
                                            type="button"
                                            disabled={opening !== null}
                                            onClick={() => void open(paper, round)}
                                            style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}
                                            className={`${CARD} ${HOVER_CARD} ${styles.cardIn} relative flex flex-col items-start gap-1 p-4 text-left`}
                                        >
                                            <span className="text-xs font-medium uppercase tracking-wide text-[#5f6368]">
                                                {rounds.length === 1 ? 'Full paper' : `Round ${index + 1}`}
                                            </span>
                                            <span className="text-lg font-medium text-[#202124]">
                                                {rounds.length === 1 ? `${round.end} questions` : `Q${round.start}–${round.end}`}
                                            </span>
                                            {rounds.length > 1 && (
                                                <span className="text-sm text-[#5f6368]">{round.end - round.start + 1} questions</span>
                                            )}
                                            {opening === key && (
                                                <span className={`${styles.spinner} absolute top-4 right-4`} aria-label="Opening" />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </section>
        );
    }

    const years = sortYears(allYears, order).filter((row) => matches(row, query));
    const random = () => {
        const row = allYears[Math.floor(Math.random() * allYears.length)];
        if (row) setYear(row.year);
    };

    return (
        <section className={styles.fadeUp}>
            <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-medium text-[#202124]">Choose a year</h2>
                <button type="button" onClick={onBack} className={TEXT_BUTTON}>
                    Paper type
                </button>
            </div>

            <label className={styles.search}>
                <Search className="size-5 shrink-0 text-[#5f6368]" aria-hidden="true" />
                <input
                    type="search"
                    inputMode="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search papers, e.g. 2019"
                    aria-label="Search past papers"
                />
                {query && (
                    <button type="button" aria-label="Clear search" onClick={() => setQuery('')} className={styles.clear}>
                        <X className="size-4" />
                    </button>
                )}
            </label>

            <div className="mt-3 flex flex-wrap items-center gap-2">
                {(['newest', 'oldest'] as const).map((value) => (
                    <button
                        key={value}
                        type="button"
                        aria-pressed={order === value}
                        onClick={() => setOrder(value)}
                        className={`${styles.chip} ${order === value ? styles.chipOn : ''}`}
                    >
                        {order === value && <Check className="size-4" aria-hidden="true" />}
                        {value === 'newest' ? 'Newest first' : 'Oldest first'}
                    </button>
                ))}
                <button type="button" onClick={random} className={styles.chip}>
                    <Shuffle className="size-4" aria-hidden="true" /> Surprise me
                </button>
            </div>

            {years.length === 0 ? (
                <div className={`${CARD} mt-4 p-8 text-center`}>
                    <p className="text-sm text-[#5f6368]">No papers match “{query}”.</p>
                    <button type="button" onClick={() => setQuery('')} className={`${TEXT_BUTTON} mt-3`}>
                        Clear search
                    </button>
                </div>
            ) : (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {years.map((row, index) => (
                        <button
                            key={row.year}
                            type="button"
                            onClick={() => setYear(row.year)}
                            style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}
                            className={`${CARD} ${HOVER_CARD} ${styles.cardIn} flex flex-col items-start gap-1 p-4 text-left`}
                        >
                            <span className="text-2xl font-normal tabular-nums text-[#202124]">{row.year}</span>
                            <span className="text-sm text-[#5f6368]">
                                {row.questions} questions
                                {row.papers.length > 1 ? ` · ${row.papers.length} papers` : ''}
                            </span>
                        </button>
                    ))}
                </div>
            )}
        </section>
    );
}

/** How many questions a round holds: a slider from 5 to 50, or the whole paper. Remembered on this device. */
function CountPicker({ value, onChange }: { value: QuestionCount; onChange: (value: QuestionCount) => void }) {
    const whole = value === 'all';
    return (
        <div>
            <div className="mb-1 flex items-baseline justify-between px-1">
                <label htmlFor="round-size" className="text-sm text-[#5f6368]">
                    Questions per round
                </label>
                <span className="text-base font-medium tabular-nums text-[#202124]">{whole ? 'Whole paper' : `${value} questions`}</span>
            </div>
            <div className="flex items-center gap-3">
                <input
                    id="round-size"
                    type="range"
                    min={SLIDER_MIN}
                    max={SLIDER_MAX}
                    step={SLIDER_STEP}
                    value={whole ? SLIDER_MAX : value}
                    disabled={whole}
                    onChange={(e) => onChange(Number(e.target.value))}
                    className={styles.slider}
                    aria-valuetext={whole ? 'Whole paper' : `${value} questions`}
                />
                <button
                    type="button"
                    aria-pressed={whole}
                    onClick={() => onChange(whole ? SLIDER_DEFAULT : 'all')}
                    className={`${styles.chip} ${whole ? styles.chipOn : ''} shrink-0`}
                >
                    {whole && <Check className="size-4" aria-hidden="true" />}
                    All
                </button>
            </div>
            <div className="mt-1 flex justify-between px-1 text-xs text-[#80868b]" aria-hidden="true">
                <span>{SLIDER_MIN}</span>
                <span>{SLIDER_MAX}</span>
            </div>
        </div>
    );
}

type QuestionCount = number | 'all';
const SLIDER_MIN = 5;
const SLIDER_MAX = 50;
const SLIDER_STEP = 5;
const SLIDER_DEFAULT = 10;
const COUNT_KEY = 'qx-paper-count';

type Round = { start: number; end: number };

/** Rounds run in paper order: Q1–10, Q11–20, and so on. The last round can be shorter. */
function roundsOf(total: number, size: QuestionCount): Round[] {
    if (size === 'all' || size >= total) return [{ start: 1, end: total }];
    const rounds: Round[] = [];
    for (let start = 1; start <= total; start += size) rounds.push({ start, end: Math.min(start + size - 1, total) });
    return rounds;
}

function readCount(): QuestionCount {
    try {
        const saved = localStorage.getItem(COUNT_KEY);
        if (saved === 'all') return 'all';
        const n = Number(saved);
        const onStep = Number.isInteger(n) && n >= SLIDER_MIN && n <= SLIDER_MAX && n % SLIDER_STEP === 0;
        return onStep ? n : SLIDER_DEFAULT;
    } catch {
        return SLIDER_DEFAULT;
    }
}

function saveCount(value: QuestionCount) {
    try {
        localStorage.setItem(COUNT_KEY, String(value));
    } catch {
        /* storage blocked: the choice still applies to this visit */
    }
}

type YearRow = ReturnType<typeof groupByYear>[number];

function sortYears(rows: YearRow[], order: 'newest' | 'oldest') {
    return order === 'newest' ? rows : [...rows].reverse();
}

function matches(row: YearRow, query: string) {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return String(row.year).includes(q) || row.papers.some((paper) => paper.title?.toLowerCase().includes(q));
}

/** Papers grouped by year, newest first, with the question total for each year. */
function groupByYear(papers: PaperSummary[]) {
    const byYear = new Map<number, { year: number; questions: number; papers: PaperSummary[] }>();
    for (const paper of papers) {
        const row = byYear.get(paper.year) ?? { year: paper.year, questions: 0, papers: [] };
        row.questions += paper.questions;
        row.papers.push(paper);
        byYear.set(paper.year, row);
    }
    return [...byYear.values()].sort((a, b) => b.year - a.year);
}

/** A readable name for one paper when a year has several: the title, or "Paper N" if there is none. */
function paperLabel(paper: PaperSummary, total: number): string {
    if (paper.title && total === 1) return paper.title;
    if (paper.title) return paper.title.replace(/^WASSCE\s+\d{4}\s+/i, '');
    return `Paper ${total}`;
}

function Loading() {
    return (
        <div className="grid grid-cols-2 gap-3" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-2xl bg-[#e8eaed]" />
            ))}
        </div>
    );
}

function Notice({ text, onBack, onRetry }: { text: string; onBack: () => void; onRetry?: () => void }) {
    return (
        <section className={`${CARD} p-8 text-center`} role="alert">
            <p className="text-sm text-[#5f6368]">{text}</p>
            <div className="mt-5 flex items-center justify-center gap-3">
                {onRetry && (
                    <button
                        type="button"
                        onClick={onRetry}
                        className="rounded-full bg-[#1a73e8] px-6 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#1765cc]"
                    >
                        Try again
                    </button>
                )}
                <button
                    type="button"
                    onClick={onBack}
                    className="rounded-full px-6 py-2.5 text-sm font-medium text-[#1a73e8] transition hover:bg-[#e8f0fe]"
                >
                    Back
                </button>
            </div>
        </section>
    );
}
