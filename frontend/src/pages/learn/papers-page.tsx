import { ArrowLeft, ChevronDown, ChevronRight, Lock } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import objectiveIcon from '@/assets/icons/papers/objective-icon.svg';
import theoryIcon from '@/assets/icons/papers/theory-icon.svg';
import { PickerSheet } from '@/components/picker-sheet';
import { PAPER_SUBJECTS } from '@/data/subjects';
import { usePageMeta } from '@/hooks/use-page-meta';
import '@/styles/app.css';
import { PaperList } from './paper-list';
import { CARD, ComingSoon, HOVER_CARD, PAGE } from './papers-ui';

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
                <img src={objectiveIcon} alt="" className="size-12 shrink-0" />
                <span className="min-w-0 flex-1">
                    <span className="block text-base font-medium text-[#202124]">Objective</span>
                    <span className="block text-sm text-[#5f6368]">Multiple choice questions, by year</span>
                </span>
                <ChevronRight className="size-5 text-[#5f6368]" />
            </button>
            <div className={`${CARD} flex items-center gap-4 p-5 opacity-70`}>
                <img src={theoryIcon} alt="" className="size-12 shrink-0" />
                <span className="min-w-0 flex-1">
                    <span className="block text-base font-medium text-[#202124]">Theory</span>
                    <span className="block text-sm text-[#5f6368]">Coming soon</span>
                </span>
                <Lock className="size-5 text-[#9aa0a6]" />
            </div>
        </section>
    );
}
