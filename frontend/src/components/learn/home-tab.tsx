import { ArrowRight, BarChart3, Clock, FileText, Flame, Heart, Trophy } from 'lucide-react';
import { FurMascot } from '@/components/learn/fur-mascot';
import { type CardRow, type CardTab, LiquidTabsCard } from '@/components/learn/liquid-tabs/liquid-tabs-card';
import { Button } from '@/components/ui/button';
import { subjectInfo, SUBJECTS } from '@/data/subjects';
import { pctOf, relativeTime } from '@/lib/format';
import { type LearnState, MAX_HEARTS, nextHeartInSeconds, subjectProgress } from '@/lib/progress';
import styles from './home-tab.module.css';

export const START_BTN =
    'bg-[#ff3e00] hover:bg-[#ff5a1f] text-white border-0 rounded-xl px-5 py-2.5 h-auto text-sm font-extrabold uppercase tracking-wider shadow-[0_4px_0_#b82c00] hover:shadow-[0_3px_0_#b82c00] hover:translate-y-px active:translate-y-1 active:shadow-none transition-[transform,box-shadow] duration-150';

export function HomeTab({ state, name, checkHeartsBeforePlay }: { state: LearnState; name: string; checkHeartsBeforePlay: () => boolean }) {
    const firstName = name.split(' ')[0] || 'Student';
    const scrollToSubjects = () => {
        if (checkHeartsBeforePlay()) document.getElementById('subjects-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    return (
        <div className={`${styles.root} contents`}>
            <div className="space-y-6">
                <div className="inline-flex items-center rounded-[28px] border border-[#e8e1da] bg-white px-4 py-2.5 shadow-[0_3px_10px_rgba(50,35,25,0.06)] md:px-5">
                    <svg
                        viewBox="0 0 48 32"
                        role="img"
                        aria-label="Gambia flag"
                        className="mr-2.5 h-7 w-10 overflow-hidden rounded-[4px] border border-[#e8e1da] md:h-8 md:w-12"
                    >
                        <rect width="48" height="32" fill="#ce1126" />
                        <rect y="11" width="48" height="10" fill="#ffffff" />
                        <rect y="13" width="48" height="6" fill="#0c1c8c" />
                        <rect y="21" width="48" height="11" fill="#3a7728" />
                    </svg>
                    <span className="text-xs font-extrabold uppercase tracking-[0.13em] text-[#24211f] md:text-sm">The Gambia</span>
                </div>

                <div className="flex flex-col gap-3 rounded-2xl border border-[#e8e1da] bg-white p-4 shadow-[0_10px_28px_rgba(50,35,25,0.08)] md:flex-row md:items-center md:gap-4 md:p-5">
                    <div className="shrink-0">
                        <FurMascot
                            color="#ff3e00"
                            shape="heart"
                            fluff={1}
                            density={1.4}
                            mess={0.3}
                            seed={7}
                            className="h-20 w-20 md:h-24 md:w-24"
                        />
                    </div>
                    <div className="min-w-0 flex-1">
                        <span className="mb-1 inline-block rounded-full bg-[#e7f7ef] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#28765b]">
                            Welcome
                        </span>
                        <h2 className="text-[18px] font-extrabold leading-tight text-[#24211f] md:text-[22px]">
                            Ready to learn, {firstName}!
                        </h2>
                    </div>
                    <div className="w-full shrink-0 md:w-auto">
                        <Button onClick={scrollToSubjects} className={`${START_BTN} w-full md:w-auto`}>
                            Start Quiz <ArrowRight className="ml-1 size-4" />
                        </Button>
                    </div>
                </div>

                <div id="subjects-section">
                    <div className={styles.sectionTitle}>Subjects</div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 md:gap-4">
                        {SUBJECTS.map((subject) => {
                            const pct = subjectProgress(state, subject.slug);
                            return (
                                <a key={subject.slug} href={`/learn/${subject.slug}?from=home`} className="group block">
                                    <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#e8e1da] bg-white p-4 text-center shadow-[0_7px_18px_rgba(50,35,25,0.07)] transition-all group-hover:-translate-y-0.5 group-hover:shadow-[0_10px_24px_rgba(50,35,25,0.11)]">
                                        <div
                                            className="flex h-[64px] w-[64px] items-center justify-center rounded-2xl border border-[#eee6df] bg-white shadow-[0_4px_10px_rgba(50,35,25,0.08)]"
                                            style={{ color: subject.text }}
                                        >
                                            <subject.icon className="h-12 w-12 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" aria-hidden="true" />
                                        </div>
                                        <h3 className="text-sm font-extrabold uppercase tracking-wide text-[#24211f]">{subject.name}</h3>
                                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#f1e9e2]">
                                            <div className="h-full bg-[#00e0b0] transition-all duration-500" style={{ width: `${pct}%` }} />
                                        </div>
                                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#4a4a4a]">
                                            {pct > 0 ? `${pct}% complete` : 'Not started'}
                                        </span>
                                    </div>
                                </a>
                            );
                        })}
                    </div>
                </div>

                <LiquidTabsCard
                    title="Your learning"
                    subtitle="Your activity, progress and streak"
                    tabs={buildHomeTabs(state)}
                />
            </div>
        </div>
    );
}

function formatCountdown(seconds: number) {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Tabs for the Learn home card: recent quiz results, subject progress, and streak and hearts. */
function buildHomeTabs(state: LearnState): CardTab[] {
    const activity: CardRow[] = state.attempts.slice(0, 20).map((attempt) => {
        const pct = pctOf(attempt.score, attempt.totalQuestions);
        const meta = subjectInfo(attempt.subject);
        const passed = pct >= 60;
        return {
            id: attempt.id,
            icon: attempt.mode === 'past-paper' ? FileText : meta.icon,
            iconStyle: { background: '#ffffff', border: '1px solid #eee6df' },
            title: `${meta.name} · ${passed ? 'Passed' : 'Failed'}`,
            body: `${attempt.score}/${attempt.totalQuestions} correct · ${relativeTime(attempt.completedAt)}`,
            trailing: <span className={passed ? 'text-emerald-600' : 'text-red-500'}>{pct}%</span>,
        };
    });

    const progress: CardRow[] = SUBJECTS.map((subject) => {
        const pct = subjectProgress(state, subject.slug);
        return {
            id: subject.slug,
            icon: subject.icon,
            iconStyle: { background: '#ffffff', border: '1px solid #eee6df' },
            title: subject.name,
            body: pct > 0 ? `${pct}% complete` : 'Not started',
            trailing: `${pct}%`,
        };
    });

    const streak: CardRow[] = [
        {
            id: 'streak',
            icon: Flame,
            iconStyle: { background: '#ff3e00', color: '#ffffff' },
            title: `${state.streak}-day streak`,
            body: state.lastPlayed ? 'Play a quiz on a new day to keep it going' : 'Finish a quiz to start your streak',
            trailing: `${state.streak}`,
        },
        {
            id: 'hearts',
            icon: Heart,
            iconStyle: { background: '#fde7ec', color: '#e11d48' },
            title: `${state.hearts} of ${MAX_HEARTS} hearts`,
            body: state.hearts < MAX_HEARTS ? `Next heart in ${formatCountdown(nextHeartInSeconds(state))}` : 'Full. Keep playing.',
            trailing: `${state.hearts}/${MAX_HEARTS}`,
        },
        {
            id: 'xp',
            icon: Trophy,
            iconStyle: { background: '#fff4d6', color: '#b45309' },
            title: `${state.xp} XP`,
            body: 'Every correct answer adds XP',
        },
    ];

    return [
        { id: 'activity', label: 'Activity', icon: Clock, rows: activity, empty: 'Your quiz results will show here.' },
        { id: 'progress', label: 'Progress', icon: BarChart3, rows: progress },
        { id: 'streak', label: 'Streak', icon: Flame, rows: streak },
    ];
}
