import { ArrowRight, BookOpen, FileText } from 'lucide-react';
import { FurMascot } from '@/components/learn/fur-mascot';
import { Button } from '@/components/ui/button';
import { subjectInfo, SUBJECTS } from '@/data/subjects';
import { pctOf, relativeTime } from '@/lib/format';
import { type LearnState, subjectProgress } from '@/lib/progress';
import styles from './home-tab.module.css';

export const START_BTN =
    'bg-[#ff5a1f] hover:bg-[#ff7a4d] text-white border border-[#ff5a1f] rounded-xl px-5 py-2.5 h-auto text-sm font-extrabold uppercase tracking-wider shadow-[0_6px_14px_rgba(255,90,31,0.22)] hover:shadow-[0_8px_18px_rgba(255,90,31,0.28)] active:shadow-[0_3px_8px_rgba(255,90,31,0.2)] transition-all';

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
                                            className="flex h-[56px] w-[56px] items-center justify-center rounded-2xl border border-white/70 shadow-[0_4px_10px_rgba(50,35,25,0.1)]"
                                            style={{ background: subject.color, color: subject.text }}
                                        >
                                            <subject.icon className="h-7 w-7" strokeWidth={2.5} aria-hidden="true" />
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

                <div>
                    <div className={styles.sectionTitle}>Recent Activity</div>
                    <div className="overflow-hidden rounded-2xl border border-[#eee6df] bg-white shadow-[0_8px_20px_rgba(50,35,25,0.06)]">
                        {state.attempts.length > 0 ? (
                            <div className="divide-y divide-gray-100">
                                {state.attempts.slice(0, 20).map((attempt) => {
                                    const pct = pctOf(attempt.score, attempt.totalQuestions);
                                    const meta = subjectInfo(attempt.subject);
                                    const Icon = attempt.mode === 'past-paper' ? FileText : meta.icon;
                                    const passed = pct >= 60;
                                    return (
                                        <div key={attempt.id} className="flex items-center gap-3 px-4 py-3.5">
                                            <span
                                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                                                style={{ background: meta.color, color: meta.text }}
                                            >
                                                <Icon className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-bold text-[#1f2937]">
                                                    {meta.name}{' '}
                                                    <span className={`font-semibold ${passed ? 'text-emerald-600' : 'text-red-500'}`}>
                                                        · {passed ? 'Passed' : 'Failed'}
                                                    </span>
                                                </p>
                                                <p className="truncate text-xs font-medium text-gray-400">
                                                    {attempt.score}/{attempt.totalQuestions} correct · {relativeTime(attempt.completedAt)}
                                                </p>
                                            </div>
                                            <span
                                                className={`shrink-0 text-base font-extrabold ${passed ? 'text-emerald-600' : 'text-red-500'}`}
                                            >
                                                {pct}%
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center gap-3 px-4 py-12 text-center">
                                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#fff0eb]">
                                    <BookOpen className="h-8 w-8 text-[#ff3e00]" strokeWidth={2.5} />
                                </div>
                                <p className="text-sm font-bold text-[#1f2937]">No quizzes yet</p>
                                <p className="max-w-[240px] text-xs text-gray-400">
                                    Your recent quizzes will show up here once you start practicing
                                </p>
                                <button
                                    onClick={scrollToSubjects}
                                    className="mt-1 text-xs font-extrabold uppercase tracking-wider text-[#ff3e00] transition-colors hover:text-[#ff6d43]"
                                >
                                    Start a quiz →
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
