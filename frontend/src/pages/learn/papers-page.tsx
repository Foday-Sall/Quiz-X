import { ArrowLeft, ChevronRight, FileText, GraduationCap, Lock, RotateCw, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { PAPER_SUBJECTS } from '@/data/subjects';
import { usePageMeta } from '@/hooks/use-page-meta';
import { NetError, toNetError, useNetwork } from '@/lib/net';
import { fetchPapers, loadPaper, type PaperSummary } from '@/lib/papers';
import { toast } from '@/lib/toast';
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
                        <h1 className="truncate text-xl font-normal text-[#202124]">{label}</h1>
                    </div>
                </div>
            </header>

            <main className="mx-auto w-full max-w-[720px] px-4 pb-28 pt-5">
                {exam === 'gabece' && <ComingSoon title="GABECE papers are coming soon" onBack={() => history.back()} />}
                {exam === 'wassce' && mode === null && <PaperTypePicker onPick={(m) => setMode(m)} />}
                {exam === 'wassce' && mode === 'theory' && <ComingSoon onBack={() => setMode(null)} />}
                {exam === 'wassce' && mode === 'objective' && <PaperList slug={slug} onBack={() => setMode(null)} />}
            </main>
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
    const [error, setError] = useState<NetError | null>(null);
    const [opening, setOpening] = useState<number | null>(null);
    const [year, setYear] = useState<number | null>(null);
    const [reload, setReload] = useState(0);

    useEffect(() => {
        let alive = true;
        fetchPapers(slug)
            .then((rows) => alive && setPapers(rows))
            .catch((e: unknown) => alive && setError(toNetError(e)));
        return () => {
            alive = false;
        };
    }, [slug, reload]);

    const retry = () => {
        setError(null);
        setPapers(null);
        setReload((n) => n + 1);
    };

    const open = async (paper: PaperSummary) => {
        setOpening(paper.id);
        // Only show the snackbar if opening takes a while (slow connections).
        const slowTimer = setTimeout(
            () => toast.loading('Opening paper…', { id: 'open-paper', description: 'Downloading the questions.' }),
            1200,
        );
        try {
            await loadPaper(slug, paper);
            toast.dismiss('open-paper');
            navigate(`/learn/${slug}/quiz?mode=past-paper&paper=${paper.id}&from=quiz`);
        } catch (e) {
            const problem = toNetError(e);
            if (problem.kind !== 'cancelled') {
                toast.error(problem.message, { id: 'open-paper', action: { label: 'Retry', onClick: () => void open(paper) } });
            } else {
                toast.dismiss('open-paper');
            }
            setOpening(null);
        } finally {
            clearTimeout(slowTimer);
        }
    };

    if (error) return <ErrorNotice error={error} onRetry={retry} onBack={onBack} />;
    if (!papers) return <Loading />;
    if (papers.length === 0) return <Notice text="No objective papers for this subject yet." onBack={onBack} />;

    const years = groupByYear(papers);
    const chosen = year === null ? null : (years.find((row) => row.year === year) ?? null);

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
                                <span className="block truncate text-sm font-medium text-[#202124]">
                                    {paperLabel(paper, chosen.papers.length)}
                                </span>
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
    const { quality } = useNetwork();
    return (
        <div className="grid grid-cols-2 gap-3" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-2xl bg-[#e8eaed]" />
            ))}
            {quality === 'slow' && (
                <p className="col-span-2 text-center text-sm text-[#5f6368]">Your connection is slow. The papers are still loading…</p>
            )}
        </div>
    );
}

/** Explains what went wrong (offline, slow, server down) and offers a retry. */
function ErrorNotice({ error, onRetry, onBack }: { error: NetError; onRetry: () => void; onBack: () => void }) {
    const offline = error.kind === 'offline' || error.kind === 'network';
    return (
        <section role="alert" className={`${CARD} p-8 text-center`}>
            <span className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-[#e8f0fe] text-[#1a73e8]">
                {offline ? <WifiOff className="size-6" /> : <RotateCw className="size-6" />}
            </span>
            <p className="text-base font-medium text-[#202124]">{offline ? 'No connection' : "Couldn't load the papers"}</p>
            <p className="mx-auto mt-1 max-w-[320px] text-sm text-[#5f6368]">{error.message}</p>
            <div className="mt-5 flex justify-center gap-2">
                <button
                    type="button"
                    onClick={onBack}
                    className="rounded-full border border-[#dadce0] px-6 py-2.5 text-sm font-medium text-[#1a73e8] transition hover:bg-[#f8fafe]"
                >
                    Back
                </button>
                <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex items-center gap-2 rounded-full bg-[#1a73e8] px-6 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#1765cc]"
                >
                    <RotateCw className="size-4" /> Try again
                </button>
            </div>
        </section>
    );
}

function Notice({ text, onBack }: { text: string; onBack: () => void }) {
    return (
        <section className={`${CARD} p-8 text-center`}>
            <p className="text-sm text-[#5f6368]">{text}</p>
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
