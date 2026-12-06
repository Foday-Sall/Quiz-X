import { ArrowLeft, CheckCircle2, ChevronRight, FileText, Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { PAPER_SUBJECTS } from '@/data/subjects';
import { usePageMeta } from '@/hooks/use-page-meta';
import { fetchPapers, loadPaper, type PaperSummary } from '@/lib/papers';
import '@/styles/app.css';

/* Past paper chooser: pick a subject and paper, then play it in the original quiz. */

const ALIASES: Record<string, string> = { agriculture: 'agricultural', accounting: 'financialaccounting' };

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
        <div className="learn-app min-h-screen bg-[#fffcf8] font-['Plus_Jakarta_Sans',system-ui,sans-serif]">
            <div className="mx-auto w-full max-w-[720px] px-4 pb-28 pt-4 text-[#24211f]">
                <header className="mb-5 flex items-center gap-3">
                    <Link
                        to="/learn?tab=quiz"
                        aria-label="Back to Study"
                        className="flex size-10 items-center justify-center rounded-full border border-[#eee6df] bg-white transition hover:bg-[#fff6f0]"
                    >
                        <ArrowLeft className="size-5" />
                    </Link>
                    <div className="min-w-0">
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#8b7d72]">{exam.toUpperCase()} past papers</p>
                        <h1 className="truncate text-[22px] font-extrabold leading-tight">{label}</h1>
                    </div>
                </header>

                {exam === 'gabece' && <ComingSoon title="GABECE papers are coming soon" onBack={() => history.back()} />}
                {exam === 'wassce' && mode === null && <PaperTypePicker onPick={(m) => setMode(m)} />}
                {exam === 'wassce' && mode === 'theory' && <ComingSoon onBack={() => setMode(null)} />}
                {exam === 'wassce' && mode === 'objective' && <PaperList slug={slug} onBack={() => setMode(null)} />}
            </div>
        </div>
    );
}

function PaperTypePicker({ onPick }: { onPick: (m: 'objective' | 'theory') => void }) {
    return (
        <section className="grid gap-3">
            <p className="text-sm text-[#6b5f55]">Choose a paper type.</p>
            <button
                type="button"
                onClick={() => onPick('objective')}
                className="group flex items-center gap-4 rounded-2xl border border-[#eadfd6] bg-white p-5 text-left shadow-[0_6px_18px_rgba(50,35,25,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(50,35,25,0.1)]"
            >
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#ff3e00]/10 text-[#ff3e00]">
                    <CheckCircle2 className="size-6" />
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block text-base font-extrabold">Objective</span>
                    <span className="block text-sm text-[#6b5f55]">Multiple choice questions, by year</span>
                </span>
                <ChevronRight className="size-5 text-[#8b7d72] transition group-hover:translate-x-0.5" />
            </button>
            <div className="flex items-center gap-4 rounded-2xl border border-dashed border-[#e2d7cc] bg-[#fffaf5] p-5 opacity-80">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#f1ebe5] text-[#8b7d72]">
                    <FileText className="size-6" />
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block text-base font-extrabold">Theory</span>
                    <span className="block text-sm text-[#6b5f55]">Coming soon</span>
                </span>
                <Lock className="size-5 text-[#b7aca2]" />
            </div>
        </section>
    );
}

function ComingSoon({ title = 'Theory papers are coming soon', onBack }: { title?: string; onBack: () => void }) {
    return (
        <section className="rounded-2xl border border-[#eadfd6] bg-white p-6 text-center">
            <p className="text-base font-extrabold">{title}</p>
            <p className="mt-1 text-sm text-[#6b5f55]">Practise the WASSCE objective papers for now.</p>
            <button type="button" onClick={onBack} className="mt-4 rounded-full bg-[#24211f] px-5 py-2.5 text-sm font-bold text-white">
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

    useEffect(() => {
        let alive = true;
        fetchPapers(slug)
            .then((rows) => alive && setPapers(rows))
            .catch((e: Error) => alive && setError(e.message));
        return () => {
            alive = false;
        };
    }, [slug]);

    const open = async (paper: PaperSummary) => {
        setOpening(paper.id);
        try {
            await loadPaper(slug, paper);
            navigate(`/learn/${slug}/quiz?mode=past-paper&paper=${paper.id}&from=quiz`);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'This paper could not be loaded.');
            setOpening(null);
        }
    };

    if (error) return <Notice text="Could not load papers. Try again in a moment." onBack={onBack} />;
    if (!papers) return <Loading />;
    if (papers.length === 0) return <Notice text="No objective papers for this subject yet." onBack={onBack} />;

    const years = groupByYear(papers);
    const chosen = year === null ? null : years.find((row) => row.year === year) ?? null;

    if (chosen) {
        return (
            <section>
                <div className="mb-3 flex items-center justify-between">
                    <button type="button" onClick={() => setYear(null)} className="text-sm font-bold text-[#ff3e00]">
                        ← All years
                    </button>
                    <p className="text-sm font-bold text-[#6b5f55]">{chosen.year} · pick a paper</p>
                </div>
                <div className="grid gap-3">
                    {chosen.papers.map((paper, index) => (
                        <button
                            key={paper.id}
                            type="button"
                            disabled={opening !== null}
                            onClick={() => open(paper)}
                            className="flex items-center gap-4 rounded-2xl border border-[#eadfd6] bg-white p-4 text-left shadow-[0_4px_12px_rgba(50,35,25,0.05)] transition hover:-translate-y-0.5 hover:border-[#ff3e00]/40 disabled:opacity-60"
                        >
                            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#fff1ea] text-sm font-extrabold text-[#ff3e00]">
                                {index + 1}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-sm font-extrabold">{paperLabel(paper, chosen.papers.length)}</span>
                                <span className="block text-xs font-semibold text-[#8b7d72]">{paper.questions} questions</span>
                            </span>
                            <ChevronRight className="size-5 text-[#8b7d72]" />
                        </button>
                    ))}
                </div>
                {opening !== null && <p className="mt-3 text-center text-sm text-[#6b5f55]">Loading paper…</p>}
            </section>
        );
    }

    return (
        <section>
            <div className="mb-3 flex items-center justify-between">
                <p className="text-base font-extrabold text-[#24211f]">Pick a year</p>
                <button type="button" onClick={onBack} className="text-sm font-bold text-[#ff3e00]">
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
                        className="flex items-center justify-between gap-2 rounded-2xl bg-[#4d80ff] p-4 text-left text-white shadow-[0_4px_0_#2f5fd6] transition active:translate-y-0.5 active:shadow-none disabled:opacity-60"
                    >
                        <span className="min-w-0">
                            <span className="block text-2xl font-extrabold tabular-nums">{row.year}</span>
                            <span className="mt-1 block text-sm font-bold text-white/90">
                                {row.questions} questions{row.papers.length > 1 ? ` · ${row.papers.length} papers` : ''}
                            </span>
                        </span>
                        <ChevronRight className="size-6 shrink-0 text-white" aria-hidden="true" />
                    </button>
                ))}
            </div>
            {opening !== null && <p className="mt-3 text-center text-sm text-[#6b5f55]">Loading paper…</p>}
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
        <div className="grid gap-3" aria-busy="true">
            {[0, 1, 2].map((i) => (
                <div key={i} className="h-16 animate-pulse rounded-2xl bg-[#f3ece6]" />
            ))}
        </div>
    );
}

function Notice({ text, onBack }: { text: string; onBack: () => void }) {
    return (
        <section className="rounded-2xl border border-[#eadfd6] bg-white p-6 text-center">
            <p className="text-sm font-semibold text-[#6b5f55]">{text}</p>
            <button type="button" onClick={onBack} className="mt-4 rounded-full bg-[#24211f] px-5 py-2.5 text-sm font-bold text-white">
                Back
            </button>
        </section>
    );
}
