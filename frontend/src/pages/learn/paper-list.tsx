import { Check, Search, Shuffle, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { usePapers } from '@/hooks/use-papers';
import { useToast } from '@/hooks/use-toast';
import { userMessage } from '@/lib/network';
import { groupByYear, loadPaper, paperLabel, type PaperSummary, type YearRow } from '@/lib/papers';
import { type Round, readRoundSize, type RoundSize, roundsOf, saveRoundSize } from '@/lib/rounds';
import { CARD, HOVER_CARD, Loading, Notice, TEXT_BUTTON } from './papers-ui';
import styles from './papers-page.module.css';
import { RoundSizePicker } from './round-size-picker';

const staggered = (index: number) => ({ animationDelay: `${Math.min(index, 12) * 40}ms` });

export function PaperList({ slug, onBack }: { slug: string; onBack: () => void }) {
    const { papers, error, retry } = usePapers(slug);
    const [year, setYear] = useState<number | null>(null);
    const [size, setSize] = useState<RoundSize>(readRoundSize);

    const changeSize = (next: RoundSize) => {
        setSize(next);
        saveRoundSize(next);
    };

    if (error) return <Notice text={error} onBack={onBack} onRetry={retry} />;
    if (!papers) return <Loading />;
    if (papers.length === 0) return <Notice text="No objective papers for this subject yet." onBack={onBack} />;

    const years = groupByYear(papers);
    const chosen = years.find((row) => row.year === year);

    if (chosen) return <YearRounds slug={slug} row={chosen} size={size} onSizeChange={changeSize} onBack={() => setYear(null)} />;
    return <YearList years={years} onPick={setYear} onBack={onBack} />;
}

function YearList({ years, onPick, onBack }: { years: YearRow[]; onPick: (year: number) => void; onBack: () => void }) {
    const [query, setQuery] = useState('');
    const [oldestFirst, setOldestFirst] = useState(false);

    const needle = query.trim().toLowerCase();
    const visible = years.filter(
        (row) => !needle || String(row.year).includes(needle) || row.papers.some((paper) => paper.title?.toLowerCase().includes(needle)),
    );
    if (oldestFirst) visible.reverse();

    const surprise = () => onPick(years[Math.floor(Math.random() * years.length)].year);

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
                {[false, true].map((oldest) => (
                    <button
                        key={String(oldest)}
                        type="button"
                        aria-pressed={oldestFirst === oldest}
                        onClick={() => setOldestFirst(oldest)}
                        className={`${styles.chip} ${oldestFirst === oldest ? styles.chipOn : ''}`}
                    >
                        {oldestFirst === oldest && <Check className="size-4" aria-hidden="true" />}
                        {oldest ? 'Oldest first' : 'Newest first'}
                    </button>
                ))}
                <button type="button" onClick={surprise} className={styles.chip}>
                    <Shuffle className="size-4" aria-hidden="true" /> Surprise me
                </button>
            </div>

            {visible.length === 0 ? (
                <div className={`${CARD} mt-4 p-8 text-center`}>
                    <p className="text-sm text-[#5f6368]">No papers match “{query}”.</p>
                    <button type="button" onClick={() => setQuery('')} className={`${TEXT_BUTTON} mt-3`}>
                        Clear search
                    </button>
                </div>
            ) : (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {visible.map((row, index) => (
                        <button
                            key={row.year}
                            type="button"
                            onClick={() => onPick(row.year)}
                            style={staggered(index)}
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

interface YearRoundsProps {
    slug: string;
    row: YearRow;
    size: RoundSize;
    onSizeChange: (size: RoundSize) => void;
    onBack: () => void;
}

function YearRounds({ slug, row, size, onSizeChange, onBack }: YearRoundsProps) {
    const navigate = useNavigate();
    const toast = useToast();
    const [opening, setOpening] = useState<string | null>(null);
    const longestPaper = Math.max(...row.papers.map((paper) => paper.questions));

    const open = async (paper: PaperSummary, round: Round) => {
        setOpening(`${paper.id}:${round.start}`);
        try {
            await loadPaper(slug, paper);
            const query = new URLSearchParams({ mode: 'past-paper', paper: String(paper.id), from: 'quiz' });
            if (size !== 'all') query.set('count', String(size));
            if (round.start > 1) query.set('start', String(round.start));
            navigate(`/learn/${slug}/quiz?${query.toString()}`);
        } catch (e) {
            toast.show(`${userMessage(e)} Tap the round to try again.`);
            setOpening(null);
        }
    };

    return (
        <section className={styles.fadeUp}>
            <div className="mb-5 flex items-center justify-between">
                <button type="button" onClick={onBack} className={TEXT_BUTTON}>
                    ← All years
                </button>
                <h2 className="text-2xl font-normal tabular-nums text-[#202124]">{row.year}</h2>
            </div>

            <div className={`${CARD} mb-5 p-4`}>
                <RoundSizePicker value={size} max={longestPaper} onChange={onSizeChange} />
            </div>

            {row.papers.map((paper, paperIndex) => {
                const rounds = roundsOf(paper.questions, size);
                const isFullPaper = rounds.length === 1;
                return (
                    <div key={paper.id} className="mb-6">
                        {row.papers.length > 1 && (
                            <p className="mb-2 px-1 text-sm font-medium text-[#5f6368]">{paperLabel(paper, paperIndex)}</p>
                        )}
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                            {rounds.map((round, index) => {
                                const key = `${paper.id}:${round.start}`;
                                const length = round.end - round.start + 1;
                                return (
                                    <button
                                        key={key}
                                        type="button"
                                        disabled={opening !== null}
                                        onClick={() => void open(paper, round)}
                                        style={staggered(index)}
                                        className={`${CARD} ${HOVER_CARD} ${styles.cardIn} relative flex flex-col items-start gap-1 p-4 text-left`}
                                    >
                                        <span className="text-xs font-medium uppercase tracking-wide text-[#5f6368]">
                                            {isFullPaper ? 'Full paper' : `Round ${index + 1}`}
                                        </span>
                                        <span className="text-lg font-medium text-[#202124]">
                                            {isFullPaper ? `${length} questions` : `Q${round.start}–${round.end}`}
                                        </span>
                                        {!isFullPaper && <span className="text-sm text-[#5f6368]">{length} questions</span>}
                                        {opening === key && <span className={`${styles.spinner} absolute top-4 right-4`} aria-label="Opening" />}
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
