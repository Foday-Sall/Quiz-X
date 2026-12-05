import { ArrowLeft, Check, Lock, Play } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { currentUser } from '@/lib/demo-auth';
import { loadState, subjectInfo, subjectProgress, topicsFor } from '@/lib/learn-data';
import { usePageMeta } from '@/lib/page-meta';
import { ORANGE_BTN } from './Learn';
import '@/css/app.css';

/** /learn/:subject — the topic path (each topic unlocks after passing the previous one). */
export default function Subject({ subject }: { subject: string }) {
    const meta = subjectInfo(subject);
    const [state] = useState(loadState);
    const topics = topicsFor(subject);
    usePageMeta(`${meta.name} - Quiz Gm`, `${meta.name} topics and quizzes.`);
    if (!currentUser()) {
        location.replace('/login');
        return null;
    }
    const pct = subjectProgress(state, subject);
    const firstOpen = topics.findIndex((t) => (state.completed[t.id] ?? 0) < 60);

    return (
        <div className="min-h-screen bg-[#fffcf8] pb-16 font-['Plus_Jakarta_Sans',system-ui,sans-serif]">
            <header className="sticky top-0 z-50 border-b border-[#eee6df] bg-[#fffcf8]/95 backdrop-blur-sm">
                <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
                    <Button variant="outline" size="icon" className="rounded-xl" onClick={() => location.assign('/learn')} aria-label="Back">
                        <ArrowLeft className="size-5" />
                    </Button>
                    <span className="flex size-10 items-center justify-center rounded-xl" style={{ background: meta.color, color: meta.text }}>
                        <meta.icon className="size-5" strokeWidth={2.5} />
                    </span>
                    <div className="min-w-0 flex-1">
                        <h1 className="text-lg font-extrabold uppercase tracking-wide text-[#24211f]">{meta.name}</h1>
                        <div className="flex items-center gap-2">
                            <Progress value={pct} className="h-2 max-w-40 bg-[#f1e9e2] [&>div]:bg-[#00e0b0]" />
                            <span className="text-xs font-bold text-gray-500">{pct}%</span>
                        </div>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-2xl px-4 pt-6">
                {topics.length === 0 && <p className="text-center text-gray-500">No topics for this subject yet.</p>}
                <ol className="relative space-y-4 before:absolute before:top-4 before:bottom-4 before:left-[27px] before:w-1 before:rounded-full before:bg-[#eee6df] before:content-['']">
                    {topics.map((t, i) => {
                        const score = state.completed[t.id];
                        const done = (score ?? 0) >= 60;
                        const current = i === firstOpen;
                        const locked = !done && !current;
                        return (
                            <li key={t.id} className="relative flex items-start gap-4">
                                <span
                                    className={`relative z-10 flex size-14 shrink-0 items-center justify-center rounded-full border-4 border-[#fffcf8] text-white shadow ${
                                        done ? 'bg-[#00c897]' : current ? 'bg-[#ff5a1f]' : 'bg-[#d9d2cb]'
                                    }`}
                                >
                                    {done ? <Check className="size-6" strokeWidth={3} /> : locked ? <Lock className="size-5" /> : <Play className="size-6" fill="currentColor" />}
                                </span>
                                <Card className={`flex-1 gap-1 rounded-2xl border border-[#e8e1da] bg-white p-4 shadow-[0_6px_16px_rgba(50,35,25,0.06)] ${locked ? 'opacity-60' : ''}`}>
                                    <div className="flex items-start justify-between gap-2">
                                        <h3 className="font-extrabold text-[#24211f]">{t.order}. {t.title}</h3>
                                        {t.difficulty && <Badge variant="outline" className="shrink-0 capitalize">{t.difficulty}</Badge>}
                                    </div>
                                    {t.description && <p className="text-sm text-[#6b625b]">{t.description}</p>}
                                    <div className="mt-2 flex items-center justify-between gap-2">
                                        <span className="text-xs font-semibold text-gray-400">
                                            {t.questionCount} questions{score !== undefined ? ` · best ${score}%` : ''}
                                        </span>
                                        {!locked && (
                                            <Button size="sm" className={`${ORANGE_BTN} px-4 py-1.5 text-xs`} onClick={() => location.assign(`/learn/${subject}/quiz?topic=${t.id}`)}>
                                                {done ? 'Replay' : 'Start'}
                                            </Button>
                                        )}
                                    </div>
                                </Card>
                            </li>
                        );
                    })}
                </ol>
            </main>
        </div>
    );
}
