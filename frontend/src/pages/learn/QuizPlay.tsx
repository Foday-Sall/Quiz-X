import { Heart, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { currentUser } from '@/lib/demo-auth';
import { findTopic, loadState, pctOf, questionsFor, recordAttempt, subjectInfo } from '@/lib/learn-data';
import { usePageMeta } from '@/lib/page-meta';
import { ORANGE_BTN } from './Learn';
import '@/css/app.css';

/** /learn/:subject/quiz?topic=… or ?mode=past-paper — demo questions, scored in the browser. */
export default function QuizPlay({ subject }: { subject: string }) {
    const params = new URLSearchParams(location.search);
    const topic = findTopic(params.get('topic') ?? '');
    const isPaper = params.get('mode') === 'past-paper';
    const meta = subjectInfo(subject);
    const questions = useMemo(() => questionsFor(subject, 8), [subject]);
    const [hearts] = useState(() => loadState().hearts);
    const [i, setI] = useState(0);
    const [picked, setPicked] = useState<number | null>(null);
    const [score, setScore] = useState(0);
    const [done, setDone] = useState(false);
    const title = topic?.title ?? (isPaper ? 'Past paper practice' : `${meta.name} practice`);
    usePageMeta(`${title} - Quiz Gm`, `${meta.name} quiz`);

    if (!currentUser()) {
        location.replace('/login');
        return null;
    }
    const exit = () => location.assign(topic ? `/learn/${subject}` : isPaper ? '/learn?tab=quiz' : '/learn');

    if (hearts <= 0 && !done) {
        return (
            <Shell>
                <Card className="items-center gap-3 rounded-2xl p-8 text-center">
                    <Heart className="size-12 text-[#ff4b4b]" fill="currentColor" />
                    <h2 className="text-xl font-extrabold">You're out of hearts</h2>
                    <p className="text-sm text-gray-500">Hearts come back over time. In this demo you can refill them from Home.</p>
                    <Button className={ORANGE_BTN} onClick={() => location.assign('/learn')}>Back to Home</Button>
                </Card>
            </Shell>
        );
    }

    if (done) {
        const pct = pctOf(score, questions.length);
        const passed = pct >= 60;
        return (
            <Shell>
                <Card className="items-center gap-3 rounded-2xl border border-[#e8e1da] p-8 text-center shadow-[0_10px_28px_rgba(50,35,25,0.08)]">
                    <div className="text-5xl">{passed ? '🎉' : '💪'}</div>
                    <h2 className="text-2xl font-extrabold text-[#24211f]">{passed ? 'Great job!' : 'Keep practising!'}</h2>
                    <p className={`text-4xl font-black ${passed ? 'text-emerald-600' : 'text-red-500'}`}>{pct}%</p>
                    <p className="text-sm font-semibold text-gray-500">
                        {score}/{questions.length} correct · +{score * 10} XP{!passed ? ' · −1 heart' : ''}
                    </p>
                    <div className="mt-2 flex flex-wrap justify-center gap-2">
                        <Button variant="outline" className="rounded-xl" onClick={() => location.reload()}>Try again</Button>
                        <Button className={ORANGE_BTN} onClick={exit}>Continue</Button>
                    </div>
                </Card>
            </Shell>
        );
    }

    const q = questions[i];
    const answered = picked !== null;
    const next = () => {
        const nextScore = score + (picked === q.answer ? 1 : 0);
        setScore(nextScore);
        if (i + 1 >= questions.length) {
            recordAttempt({ subject, topicId: topic?.id, title, mode: isPaper ? 'past-paper' : topic ? 'topic' : 'practice', score: nextScore, totalQuestions: questions.length });
            setDone(true);
        } else {
            setI(i + 1);
            setPicked(null);
        }
    };

    return (
        <Shell
            top={
                <div className="flex items-center gap-3">
                    <Button variant="ghost" size="icon" aria-label="Quit" onClick={exit}>
                        <X className="size-6 text-gray-500" />
                    </Button>
                    <Progress value={((i + (answered ? 1 : 0)) / questions.length) * 100} className="h-3 flex-1 bg-[#f1e9e2] [&>div]:bg-[#00e0b0]" />
                    <span className="flex items-center gap-1 font-extrabold text-[#ff4b4b]">
                        <Heart className="size-5" fill="currentColor" /> {hearts}
                    </span>
                </div>
            }
        >
            <p className="text-xs font-extrabold uppercase tracking-wider" style={{ color: meta.color === '#ffc800' ? '#b38b00' : meta.color }}>
                {meta.name} · {title} · {i + 1}/{questions.length}
            </p>
            <h2 className="mt-2 mb-5 text-xl font-extrabold text-[#24211f] md:text-2xl">{q.q}</h2>
            <div className="space-y-3">
                {q.options.map((opt, idx) => {
                    const state = !answered ? 'idle' : idx === q.answer ? 'right' : idx === picked ? 'wrong' : 'dim';
                    return (
                        <button
                            key={idx}
                            disabled={answered}
                            onClick={() => setPicked(idx)}
                            className={`flex w-full items-center gap-3 rounded-2xl border-2 bg-white p-4 text-left font-bold transition-all ${
                                state === 'idle' ? 'border-[#e8e1da] hover:border-[#ff5a1f] active:scale-[0.99]'
                                : state === 'right' ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                                : state === 'wrong' ? 'border-red-400 bg-red-50 text-red-600'
                                : 'border-[#e8e1da] opacity-60'
                            }`}
                        >
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border-2 border-current text-sm">{'ABCD'[idx]}</span>
                            {opt}
                        </button>
                    );
                })}
            </div>
            {answered && (
                <div className={`mt-5 rounded-2xl p-4 ${picked === q.answer ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>
                    <p className="font-extrabold">{picked === q.answer ? 'Correct!' : `Answer: ${q.options[q.answer]}`}</p>
                    <p className="text-sm">{q.explanation}</p>
                    <Button className={`${ORANGE_BTN} mt-3 w-full`} onClick={next}>
                        {i + 1 >= questions.length ? 'Finish' : 'Next'}
                    </Button>
                </div>
            )}
        </Shell>
    );
}

function Shell({ children, top }: { children: React.ReactNode; top?: React.ReactNode }) {
    return (
        <div className="min-h-screen bg-[#fffcf8] font-['Plus_Jakarta_Sans',system-ui,sans-serif]">
            {top && <header className="sticky top-0 z-50 mx-auto max-w-2xl bg-[#fffcf8]/95 px-4 py-3 backdrop-blur-sm">{top}</header>}
            <main className="mx-auto max-w-2xl px-4 pt-6 pb-16">{children}</main>
        </div>
    );
}
