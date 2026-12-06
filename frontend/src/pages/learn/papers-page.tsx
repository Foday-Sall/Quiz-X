import { ArrowLeft, ChevronRight, FileText, GraduationCap, Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { PickerSheet } from '@/components/picker-sheet';
import { PAPER_SUBJECTS } from '@/data/subjects';
import { usePageMeta } from '@/hooks/use-page-meta';
import { fetchPapers, loadPaper, type PaperSummary } from '@/lib/papers';
import { userMessage } from '@/lib/network';
import '@/styles/app.css';

/* Past paper chooser: pick a subject and paper, then play it in the original quiz. */

const ALIASES: Record<string, string> = { agriculture: 'agricultural', accounting: 'financialaccounting' };

const PAGE = "min-h-screen bg-[#f8f9fb] font-['Google_Sans','Roboto',system-ui,sans-serif] text-[#202124]";
const CARD = 'rounded-2xl border border-[#dadce0] bg-white shadow-[0_1px_2px_rgba(60,64,67,0.08)]';
const HOVER_CARD = 'transition hover:shadow-[0_2px_8px_rgba(60,64,67,0.16)] active:scale-[0.99] disabled:opacity-60';
const ICON_BUBBLE = 'grid size-11 shrink-0 place-items-center rounded-full bg-[#e8f0fe] text-[#1a73e8]';
const CHIP = 'inline-flex items-center rounded-full bg-[#e8f0fe] px-2.5 py-0.5 text-xs font-medium text-[#1967d2]';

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
                    <div className="min-w-0">
                        <p className="text-xs font-medium uppercase tracking-wide text-[#5f6368]">{exam.toUpperCase()} past papers</p>
                        <button
                            type="button"
                            onClick={() => setSubjectOpen(true)}
                            className="flex max-w-full items-center gap-1 truncate text-xl font-normal text-[#202124] hover:underline"
                        >
                            <span className="truncate">{label}</span>
                            <span aria-hidden="true" className="text-sm text-[#1a73e8]">▾</span>
                        </button>
                    </div>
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
                <span className={ICON_BUBBLE}>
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
    const [papers, setPapers] = useState<PaperSummary[] | null>(null);
    const [error, setError] = useState('');
    const [opening, setOpening] = useState<number | null>(null);
    const [year, setYear] = useState<number | null>(null);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let alive = true;
        fetchPapers(slug)
            .then((rows) => alive && setPapers(rows))
            .catch((e: unknown) => alive && setError(userMessage(e)));
        return () => {
            alive = false;
        };
    }, [slug, attempt]);

    const open = async (paper: PaperSummary) => {
        setOpening(paper.id);
        try {
            await loadPaper(slug, paper);
            navigate(`/learn/${slug}/quiz?mode=past-paper&paper=${paper.id}&from=quiz`);
        } catch (e) {
            setError(userMessage(e));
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

    const years = groupByYear(papers);
    const chosen = year === null ? null : years.find((row) => row.year === year) ?? null;

    if (chosen) {
        return (
            <section>
                <div className="mb-4 flex items-center justify-between">
                    <button type="button" onClick={() => setYear(null)} className="text-sm font-medium text-[#1a73e8] hover:underline">
                        ← All years
                    </button>
                    <p className="text-sm font-medium text-[#5f6368]">{chosen.year}</p>
                </div>
                <div className="grid gap-3">
                    {chosen.papers.map((paper, index) => (
                        <button
                            key={paper.id}
                            type="button"
                            disabled={opening !== null}
                            onClick={() => open(paper)}
                            className={`${CARD} ${HOVER_CARD} flex items-center gap-4 p-4 text-left`}
                        >
                            <span className={ICON_BUBBLE}>
                                <span className="text-sm font-medium">{index + 1}</span>
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium text-[#202124]">{paperLabel(paper, chosen.papers.length)}</span>
                                <span className="mt-1 inline-block">
                                    <span className={CHIP}>{paper.questions} questions</span>
                                </span>
                            </span>
                            <ChevronRight className="size-5 text-[#5f6368]" />
                        </button>
                    ))}
                </div>
                {opening !== null && <p className="mt-4 text-center text-sm text-[#5f6368]">Loading paper…</p>}
            </section>
        );
    }

    return (
        <section>
            <div className="mb-4 flex items-center justify-between">
                <p className="text-base font-medium text-[#202124]">Pick a year</p>
                <button type="button" onClick={onBack} className="text-sm font-medium text-[#1a73e8] hover:underline">
                    Change type
                </button>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {years.map((row) => (
                    <button
                        key={row.year}
                        type="button"
                        disabled={opening !== null}
                        onClick={() => (row.papers.length === 1 ? open(row.papers[0]) : setYear(row.year))}
                        className={`${CARD} ${HOVER_CARD} flex flex-col items-start gap-2 p-4 text-left`}
                    >
                        <span className="text-2xl font-normal tabular-nums text-[#202124]">{row.year}</span>
                        <span className={CHIP}>
                            {row.questions} questions
                            {row.papers.length > 1 ? ` · ${row.papers.length} papers` : ''}
                        </span>
                    </button>
                ))}
            </div>
            {opening !== null && <p className="mt-4 text-center text-sm text-[#5f6368]">Loading paper…</p>}
        </section>
    );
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

/** A readable name for one paper when a year has several: the title, or "Paper 1" if there is none. */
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
