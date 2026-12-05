/**
 * /learn — React port of the original Quiz LearnPage.svelte + LearnHome / LearnQuiz / LearnLeague /
 * LearnProfile. Markup and class names follow the originals; their scoped CSS is copied into
 * css/learn-original.css under .c-<component> wrappers. Data is demo-only (lib/learn-data.ts).
 */
import {
    ArrowRight, ArrowUpRight, Atom, BookOpen, BookOpenText, Calculator, Camera, CheckCircle2, Crown, Dna, FileText,
    Flame, FlaskConical, Globe2, Heart, Home, Landmark, LogOut, MessageCircle, Microscope, Play, Save, Search,
    Sparkles, Sprout, Star, Trash2, Trophy, User, X,
} from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { currentUser } from '@/lib/demo-auth';
import {
    DEMO_FLASHCARDS, EXAM_LABELS, PAPER_SUBJECTS, SUBJECTS, type ExamSystem, type LearnState, avatarColor, greeting,
    initialOf, leaderboard, loadState, pctOf, refillHearts, relativeTime, saveState, subjectInfo, subjectProgress,
} from '@/lib/learn-data';
import { usePageMeta } from '@/lib/page-meta';
import '@/css/app.css';
import '@/css/learn-original.css';

type Tab = 'home' | 'quiz' | 'league' | 'profile';
const TABS: { id: Tab; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'quiz', label: 'Quiz', icon: FileText },
    { id: 'league', label: 'League', icon: Trophy },
    { id: 'profile', label: 'Profile', icon: User },
];

const START_BTN =
    'bg-[#ff5a1f] hover:bg-[#ff7a4d] text-white border border-[#ff5a1f] rounded-xl px-5 py-2.5 h-auto text-sm font-extrabold uppercase tracking-wider shadow-[0_6px_14px_rgba(255,90,31,0.22)] hover:shadow-[0_8px_18px_rgba(255,90,31,0.28)] active:shadow-[0_3px_8px_rgba(255,90,31,0.2)] transition-all';

function Scope({ name, children }: { name: string; children: ReactNode }) {
    return <div className={`c-${name} contents`}>{children}</div>;
}

export default function Learn() {
    const user = currentUser();
    const initial = new URLSearchParams(location.search).get('tab') as Tab | null;
    const [tab, setTab] = useState<Tab>(initial && TABS.some((t) => t.id === initial) ? initial : 'home');
    const [state, setState] = useState<LearnState>(loadState);
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
    const [showHeartsModal, setShowHeartsModal] = useState(false);
    usePageMeta('Learn - Quiz Gm', 'Practise WASSCE and GABECE questions, track your progress and climb the league.');

    if (!user) {
        location.replace('/login');
        return null;
    }
    const update = (s: LearnState) => {
        saveState(s);
        setState({ ...s });
    };
    const switchTab = (t: Tab) => {
        setTab(t);
        history.replaceState(null, '', t === 'home' ? '/learn' : `/learn?tab=${t}`);
        window.scrollTo({ top: 0 });
    };
    const checkHeartsBeforePlay = () => {
        if (state.hearts <= 0) {
            setShowHeartsModal(true);
            return false;
        }
        return true;
    };
    const displayName = state.username ? `@${state.username}` : user.name;

    return (
        <Scope name="page">
            <div className="min-h-screen bg-[#fffcf8] font-['Plus_Jakarta_Sans',system-ui,sans-serif]">
                <div className="mx-auto max-w-[1200px] px-5 pb-[calc(96px+1.25rem)] max-sm:px-[14px] md:pb-28">
                    <header className="sticky top-0 z-50 flex items-center justify-between border-b border-[#eee6df] bg-[#fffcf8]/95 px-2 py-2 backdrop-blur-sm md:py-3">
                        <div className="min-w-0">
                            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#4a4a4a]">{greeting()},</p>
                            <h1 className="truncate text-[18px] font-extrabold leading-tight text-[#24211f] md:text-[22px]">{user.name}</h1>
                        </div>
                        <div className="flex items-center gap-1 sm:gap-1.5 md:gap-3">
                            {state.streak > 0 && (
                                <div className="top-stat top-stat-streak" title={`${state.streak} day streak`}>
                                    <span className="top-stat-icon"><Flame className="size-4 md:size-[18px]" fill="currentColor" /></span>
                                    <span className="top-stat-value">{state.streak}</span>
                                </div>
                            )}
                            <div className="top-stat top-stat-hearts" title={`${state.hearts} hearts`}>
                                <span className="top-stat-icon"><Heart className="size-4 md:size-[18px]" fill="currentColor" /></span>
                                <span className="top-stat-value">{state.hearts}</span>
                            </div>
                            <div className="top-stat top-stat-xp" title={`${state.xp} XP`}>
                                <span className="top-stat-icon"><Star className="size-4 md:size-[18px]" fill="currentColor" /></span>
                                <span className="top-stat-value">{state.xp}</span>
                            </div>
                            <button
                                onClick={() => setShowLogoutConfirm(true)}
                                aria-label="Sign out"
                                className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#ff5a1f] bg-[#ff5a1f] text-white shadow-[0_5px_12px_rgba(255,90,31,0.2)] transition-all hover:border-[#ff7a4d] hover:bg-[#ff7a4d] sm:h-9 sm:w-9 md:h-10 md:w-10"
                            >
                                <LogOut className="size-4 md:size-5" />
                            </button>
                        </div>
                    </header>

                    <main className="pt-5">
                        <div key={tab} className="animate-in fade-in slide-in-from-bottom-1 duration-300">
                            {tab === 'home' && <HomeTab state={state} name={user.name} checkHeartsBeforePlay={checkHeartsBeforePlay} />}
                            {tab === 'quiz' && <QuizTab state={state} />}
                            {tab === 'league' && <LeagueTab state={state} displayName={displayName} />}
                            {tab === 'profile' && <ProfileTab state={state} name={user.name} onChange={update} />}
                        </div>
                    </main>
                </div>

                <nav className="bottom-nav fixed inset-x-0 bottom-0 z-[1000] border-t border-[#eee6df] bg-white/95 backdrop-blur-md md:inset-x-auto md:bottom-4 md:left-1/2 md:right-auto md:w-[min(600px,calc(100vw-32px))] md:-translate-x-1/2 md:rounded-t-2xl md:border-x md:border-[#eee6df] md:shadow-[0_8px_24px_rgba(50,35,25,0.08)]">
                    <div className="flex items-center justify-around gap-1 px-2 py-2" style={{ paddingBottom: 'calc(8px + env(safe-area-inset-bottom))' }}>
                        {TABS.map(({ id, label, icon: Icon }) => (
                            <button key={id} type="button" onClick={() => switchTab(id)} className={`nav-item ${tab === id ? 'active' : ''}`} aria-pressed={tab === id}>
                                <Icon className="size-6" />
                                <span>{label}</span>
                            </button>
                        ))}
                    </div>
                </nav>

                {showLogoutConfirm && (
                    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4" role="dialog" aria-modal="true">
                        <div className="dialog-backdrop absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowLogoutConfirm(false)} />
                        <div className="dialog-card relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
                            <div className="mb-4 flex justify-center">
                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
                                    <LogOut className="size-6 text-red-500" />
                                </div>
                            </div>
                            <h2 className="mb-1 text-center text-lg font-bold text-gray-900">Sign Out?</h2>
                            <p className="mb-6 text-center text-sm text-gray-500">Are you sure you want to sign out of your account?</p>
                            <div className="flex gap-3">
                                <button onClick={() => setShowLogoutConfirm(false)} className="flex-1 rounded-xl bg-gray-100 px-4 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-200">Cancel</button>
                                <button onClick={() => location.assign('/logout')} className="flex-1 rounded-xl bg-red-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-600">Sign Out</button>
                            </div>
                        </div>
                    </div>
                )}

                {showHeartsModal && (
                    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4" role="dialog" aria-modal="true">
                        <div className="dialog-backdrop absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowHeartsModal(false)} />
                        <div className="dialog-card relative w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
                            <div className="mb-3 flex justify-center">
                                <div className="flex h-16 w-16 items-center justify-center rounded-full border-[3px] border-[#050505] bg-[#fff0f0] shadow-[3px_3px_0_#050505]">
                                    <span className="text-3xl">❤️</span>
                                </div>
                            </div>
                            <h2 className="mb-1 text-xl font-extrabold text-[#050505]">You're out of hearts!</h2>
                            <p className="mb-4 text-sm text-gray-500">Get unlimited hearts with <strong>Quiz GM Pro</strong> — or wait for a free heart to refill.</p>
                            <div className="flex flex-col gap-2">
                                <button onClick={() => { setState(refillHearts()); setShowHeartsModal(false); }} className="w-full rounded-xl bg-[#ff3e00] px-4 py-3 text-center text-sm font-extrabold uppercase tracking-wider text-white transition-colors hover:bg-[#ff6d43]">
                                    ⭐ Refill hearts (demo)
                                </button>
                                <button onClick={() => setShowHeartsModal(false)} className="w-full rounded-xl bg-gray-100 px-4 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-200">I'll wait</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </Scope>
    );
}

// ---------------- Home (LearnHome.svelte) ----------------

function HomeTab({ state, name, checkHeartsBeforePlay }: { state: LearnState; name: string; checkHeartsBeforePlay: () => boolean }) {
    const firstName = name.split(' ')[0] || 'Student';
    const scrollToSubjects = () => {
        if (checkHeartsBeforePlay()) document.getElementById('subjects-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    return (
        <Scope name="home">
            <div className="space-y-6">
                <div className="inline-flex items-center rounded-[28px] border border-[#e8e1da] bg-white px-4 py-2.5 shadow-[0_3px_10px_rgba(50,35,25,0.06)] md:px-5">
                    <svg viewBox="0 0 48 32" role="img" aria-label="Gambia flag" className="mr-2.5 h-7 w-10 overflow-hidden rounded-[4px] border border-[#e8e1da] md:h-8 md:w-12">
                        <rect width="48" height="32" fill="#ce1126" />
                        <rect y="11" width="48" height="10" fill="#ffffff" />
                        <rect y="13" width="48" height="6" fill="#0c1c8c" />
                        <rect y="21" width="48" height="11" fill="#3a7728" />
                    </svg>
                    <span className="text-xs font-extrabold uppercase tracking-[0.13em] text-[#24211f] md:text-sm">The Gambia</span>
                </div>

                <div className="flex flex-col gap-3 rounded-2xl border border-[#e8e1da] bg-white p-4 shadow-[0_10px_28px_rgba(50,35,25,0.08)] md:flex-row md:items-center md:gap-4 md:p-5">
                    <div className="shrink-0">
                        <HeartMascot />
                    </div>
                    <div className="min-w-0 flex-1">
                        <span className="mb-1 inline-block rounded-full bg-[#e7f7ef] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#28765b]">Welcome</span>
                        <h2 className="text-[18px] font-extrabold leading-tight text-[#24211f] md:text-[22px]">Ready to learn, {firstName}!</h2>
                    </div>
                    <div className="w-full shrink-0 md:w-auto">
                        <Button onClick={scrollToSubjects} className={`${START_BTN} w-full md:w-auto`}>
                            Start Quiz <ArrowRight className="ml-1 size-4" />
                        </Button>
                    </div>
                </div>

                <div id="subjects-section">
                    <div className="section-title">Subjects</div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 md:gap-4">
                        {SUBJECTS.map((subject) => {
                            const pct = subjectProgress(state, subject.slug);
                            return (
                                <a key={subject.slug} href={`/learn/${subject.slug}?from=home`} className="group block">
                                    <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#e8e1da] bg-white p-4 text-center shadow-[0_7px_18px_rgba(50,35,25,0.07)] transition-all group-hover:-translate-y-0.5 group-hover:shadow-[0_10px_24px_rgba(50,35,25,0.11)]">
                                        <div className="flex h-[56px] w-[56px] items-center justify-center rounded-2xl border border-white/70 shadow-[0_4px_10px_rgba(50,35,25,0.1)]" style={{ background: subject.color, color: subject.text }}>
                                            <subject.icon className="h-7 w-7" strokeWidth={2.5} aria-hidden="true" />
                                        </div>
                                        <h3 className="text-sm font-extrabold uppercase tracking-wide text-[#24211f]">{subject.name}</h3>
                                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#f1e9e2]">
                                            <div className="h-full bg-[#00e0b0] transition-all duration-500" style={{ width: `${pct}%` }} />
                                        </div>
                                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#4a4a4a]">{pct > 0 ? `${pct}% complete` : 'Not started'}</span>
                                    </div>
                                </a>
                            );
                        })}
                    </div>
                </div>

                <div>
                    <div className="section-title">Recent Activity</div>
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
                                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: meta.color, color: meta.text }}>
                                                <Icon className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-bold text-[#1f2937]">
                                                    {meta.name}{' '}
                                                    <span className={`font-semibold ${passed ? 'text-emerald-600' : 'text-red-500'}`}>· {passed ? 'Passed' : 'Failed'}</span>
                                                </p>
                                                <p className="truncate text-xs font-medium text-gray-400">{attempt.score}/{attempt.totalQuestions} correct · {relativeTime(attempt.completedAt)}</p>
                                            </div>
                                            <span className={`shrink-0 text-base font-extrabold ${passed ? 'text-emerald-600' : 'text-red-500'}`}>{pct}%</span>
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
                                <p className="max-w-[240px] text-xs text-gray-400">Your recent quizzes will show up here once you start practicing</p>
                                <button onClick={scrollToSubjects} className="mt-1 text-xs font-extrabold uppercase tracking-wider text-[#ff3e00] transition-colors hover:text-[#ff6d43]">Start a quiz →</button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </Scope>
    );
}

/** Stand-in for FurMascot.svelte (a canvas fur heart): a fluffy orange heart. */
function HeartMascot() {
    return (
        <svg viewBox="0 0 100 100" className="h-20 w-20 md:h-24 md:w-24" aria-hidden="true">
            <defs>
                <filter id="fur" x="-20%" y="-20%" width="140%" height="140%">
                    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" />
                    <feDisplacementMap in="SourceGraphic" scale="6" />
                </filter>
            </defs>
            <path filter="url(#fur)" fill="#ff3e00" d="M50 86 C20 64 8 48 8 32 C8 18 19 9 31 9 C40 9 46 14 50 21 C54 14 60 9 69 9 C81 9 92 18 92 32 C92 48 80 64 50 86 Z" />
            <circle cx="38" cy="40" r="5" fill="#fff" /><circle cx="62" cy="40" r="5" fill="#fff" />
            <circle cx="39" cy="41" r="2.6" fill="#050505" /><circle cx="63" cy="41" r="2.6" fill="#050505" />
            <path d="M42 54 Q50 61 58 54" stroke="#050505" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
    );
}

// ---------------- Quiz tab (LearnQuiz.svelte) ----------------

const PAPER_ICONS: Record<string, typeof Atom> = {
    english: BookOpenText, maths: Calculator, ses: Globe2, science: Microscope, agriculture: Sprout,
    physics: Atom, biology: Dna, chemistry: FlaskConical, geography: Globe2, 'financial-accounting': Landmark,
};

const DEMO_PRACTICE = [
    { id: 'p1', subject: 'science', topic: 'Cells and tissues', questionCount: 10, difficulty: 'medium', createdAt: new Date(Date.now() - 5 * 3600_000).toISOString() },
    { id: 'p2', subject: 'maths', topic: 'Simultaneous equations', questionCount: 8, difficulty: 'hard', createdAt: new Date(Date.now() - 30 * 3600_000).toISOString() },
];

function QuizTab({ state }: { state: LearnState }) {
    const examLabel = EXAM_LABELS[state.examSystem];
    const attempts = state.attempts.filter((a) => a.mode === 'past-paper');
    const [query, setQuery] = useState('');
    const [flipped, setFlipped] = useState<Set<string>>(new Set());
    const [cards, setCards] = useState(DEMO_FLASHCARDS);
    const [practice, setPractice] = useState(DEMO_PRACTICE);
    const shownPractice = practice.filter((p) => `${p.topic} ${p.subject}`.toLowerCase().includes(query.toLowerCase()));
    const scorePct = (s: number, t: number) => pctOf(s, t);
    const scoreTone = (s: number, t: number) => {
        const p = scorePct(s, t);
        return p >= 80 ? 'score-badge score-badge-success' : p >= 60 ? 'score-badge score-badge-progress' : 'score-badge score-badge-retry';
    };
    const fullDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

    return (
        <div className="w-full min-w-0 max-w-full space-y-6 overflow-x-clip">
            <Scope name="papers">
                <div id="past-papers" className="quiz-past-papers">
                    <div className="section-heading">
                        <div>
                            <div className="section-title">Past Papers</div>
                            <p className="section-subtitle">{examLabel} practice for your exam path</p>
                        </div>
                        <span className="exam-badge">{examLabel}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 md:gap-4">
                        {PAPER_SUBJECTS[state.examSystem].map((subject) => {
                            const Icon = PAPER_ICONS[subject.slug] ?? BookOpenText;
                            return (
                                <a key={subject.slug} href={`/learn/${subject.slug}/quiz?mode=past-paper&from=quiz`} className="subject-card">
                                    <span className="subject-icon" aria-hidden="true"><Icon size={27} strokeWidth={1.85} /></span>
                                    <span className="year-pill">{subject.range}</span>
                                    <span className="subject-name">[{subject.label}]</span>
                                    <span className="subject-caption">{subject.caption}</span>
                                    <span className="subject-action">View papers</span>
                                </a>
                            );
                        })}
                    </div>
                </div>
            </Scope>

            <Scope name="attempts">
                <div id="attempts" className="history-section">
                    <div className="history-title">
                        <span className="history-title-mark" aria-hidden="true" />
                        <span>Your Past Paper Attempts</span>
                    </div>
                    <div className="history-shell">
                        {attempts.length > 0 ? (
                            <>
                                <div className="hidden overflow-x-auto sm:block">
                                    <div className="min-w-[480px]">
                                        <Table>
                                            <TableHeader>
                                                <TableRow className="history-table-head hover:bg-transparent">
                                                    <TableHead className="history-head">Subject</TableHead>
                                                    <TableHead className="history-head">Score</TableHead>
                                                    <TableHead className="history-head">Date</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {attempts.map((a) => (
                                                    <TableRow key={a.id} className="history-row">
                                                        <TableCell><span className="history-subject">[{subjectInfo(a.subject).name}]</span></TableCell>
                                                        <TableCell>
                                                            <div className="score-cell">
                                                                <span className={scoreTone(a.score, a.totalQuestions)}>{a.score}/{a.totalQuestions}</span>
                                                                <span className="score-progress"><span style={{ width: `${scorePct(a.score, a.totalQuestions)}%` }} /></span>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="history-date"><div className="flex items-center justify-end gap-2"><span>{fullDate(a.completedAt)}</span></div></TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                </div>
                                <div className="history-mobile-list sm:hidden">
                                    {attempts.map((a) => (
                                        <div key={a.id} className="history-mobile-card">
                                            <div className="flex items-center justify-between gap-3">
                                                <span className="history-subject truncate">[{subjectInfo(a.subject).name}]</span>
                                                <div className="score-cell">
                                                    <span className={scoreTone(a.score, a.totalQuestions)}>{a.score}/{a.totalQuestions}</span>
                                                    <span className="score-progress"><span style={{ width: `${scorePct(a.score, a.totalQuestions)}%` }} /></span>
                                                </div>
                                            </div>
                                            <p className="history-date">{fullDate(a.completedAt)}</p>
                                        </div>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <div className="history-empty">
                                <FileText className="history-empty-icon" strokeWidth={2.2} />
                                <h3>No quiz attempts yet</h3>
                                <p>Take your first quiz to see your results here.</p>
                            </div>
                        )}
                    </div>
                </div>
            </Scope>

            <Scope name="flash">
                <section id="flashcards" className="flashcards-section" aria-labelledby="flashcards-title">
                    <div className="flashcards-header">
                        <div className="flashcards-heading">
                            <div className="flashcards-kicker">Flashcards</div>
                            <h2 id="flashcards-title">Saved cards</h2>
                            <p>Turn Zine’s explanations into quick-recall practice. Tap a card to reveal its explanation, and search when your deck grows.</p>
                        </div>
                        <div className="flashcards-stats">
                            <div className="flashcards-count"><strong>{cards.length}</strong><span>{cards.length === 1 ? 'card' : 'cards'} saved</span></div>
                            {cards.length > 0 && (
                                <>
                                    <button type="button" className="clear-deck" onClick={() => setCards([])}>Clear all cards</button>
                                    <span className="clear-deck-hint">Removes every saved card</span>
                                </>
                            )}
                        </div>
                    </div>
                    {cards.length > 0 ? (
                        <div className="flashcards-grid" role="region" aria-label="Horizontally scrollable flashcards" tabIndex={0}>
                            {cards.map((card) => {
                                const isFlipped = flipped.has(card.id);
                                const label = subjectInfo(card.subject).name;
                                return (
                                    <div key={card.id} className="flashcard-item">
                                        <button
                                            type="button"
                                            className={`flashcard-tile theme-${card.subject} ${isFlipped ? 'flipped' : ''}`}
                                            aria-pressed={isFlipped}
                                            onClick={() => setFlipped((s) => { const n = new Set(s); if (n.has(card.id)) n.delete(card.id); else n.add(card.id); return n; })}
                                        >
                                            <span className="flashcard-face flashcard-front">
                                                <span className="flashcard-face-label">{label}</span>
                                                <strong>{card.term}</strong>
                                                <span className="flashcard-hint">Tap to reveal <span aria-hidden="true">↗</span></span>
                                            </span>
                                            <span className="flashcard-face flashcard-back">
                                                <span className="flashcard-face-label">{label} · Exam-ready explanation</span>
                                                <span>{card.explanation}</span>
                                                <span className="flashcard-meta">{card.topic} · {new Date(card.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                                            </span>
                                        </button>
                                        <button type="button" className="flashcard-delete" onClick={() => setCards((c) => c.filter((x) => x.id !== card.id))} aria-label={`Delete ${card.term}`}>×</button>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="flashcards-empty">
                            <div className="flashcards-empty-art" aria-hidden="true">
                                <svg viewBox="0 0 64 64" fill="none"><rect x="13" y="10" width="31" height="39" rx="5" transform="rotate(-8 13 10)" fill="#FFF1E5" stroke="#E6A066" strokeWidth="2" /><rect x="22" y="14" width="31" height="39" rx="5" transform="rotate(8 22 14)" fill="#FFF9F1" stroke="#E6A066" strokeWidth="2" /><path d="M30 28h13M29 33h9" stroke="#C6732B" strokeWidth="2" strokeLinecap="round" /></svg>
                            </div>
                            <div><strong>Your memory deck is empty</strong><p>Ask Zine, “Make flashcards about photosynthesis,” and your cards will appear here for review.</p></div>
                        </div>
                    )}
                </section>
            </Scope>

            <Scope name="history">
                <div id="quiz-history" className="quiz-history" role="region" aria-label="Practice quizzes">
                    <div className="quiz-history-header">
                        <div className="section-title">Practice Quizzes</div>
                        <button className="create-practice-btn" aria-label="Create practice quiz" onClick={() => location.assign('/learn/science/quiz?from=quiz')}>
                            <Sparkles className="size-4" />
                            <span>Create quiz</span>
                        </button>
                    </div>
                    <div className="quiz-history-search">
                        <Search className="size-4 shrink-0 text-[#98a2b3]" />
                        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search practice quizzes" aria-label="Search practice quizzes" className="quiz-history-input" />
                    </div>
                    {shownPractice.length === 0 ? (
                        <div className="practice-empty-state">
                            <div className="practice-empty-icon"><Sparkles className="h-8 w-8 text-[#e86f3f]" strokeWidth={2.5} /></div>
                            <p className="text-sm font-bold text-[#1f2937]">No practice quizzes yet</p>
                            <p className="mx-auto mt-1 max-w-[280px] text-xs text-gray-400">Create your first custom practice quiz using the button above</p>
                        </div>
                    ) : (
                        <div className="practice-history-list">
                            {shownPractice.map((item) => {
                                const meta = subjectInfo(item.subject);
                                return (
                                    <div key={item.id} className="practice-card">
                                        <div className="flex min-w-0 flex-1 items-center gap-3">
                                            <div className="practice-icon" style={{ background: meta.color, color: meta.text }}><Sparkles className="h-5 w-5" strokeWidth={2.5} /></div>
                                            <div className="min-w-0">
                                                <p className="practice-title">{item.topic}</p>
                                                <p className="practice-meta">
                                                    <span>{meta.name}</span><span>·</span><span>{item.questionCount} questions</span><span>·</span><span>{item.difficulty}</span><span>·</span><span>{relativeTime(item.createdAt)}</span>
                                                </p>
                                            </div>
                                        </div>
                                        <div className="practice-actions">
                                            <button className="replay-btn" onClick={() => location.assign(`/learn/${item.subject}/quiz?from=quiz`)}><Play className="size-4" /><span>Replay</span></button>
                                            <button type="button" className="delete-btn" onClick={() => setPractice((p) => p.filter((x) => x.id !== item.id))} aria-label={`Delete ${item.topic}`}><Trash2 className="size-4" /><span>Delete</span></button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </Scope>
        </div>
    );
}

// ---------------- League (LearnLeague.svelte) ----------------

function LeagueTab({ state, displayName }: { state: LearnState; displayName: string }) {
    const quizzesCompleted = state.attempts.length;
    const unlocked = quizzesCompleted >= 5;
    const { top, myRank } = leaderboard(state);
    const topThree = top.slice(0, 3);
    const remaining = top.slice(3, 10);
    const inTopTen = top.some((e) => e.userId === 'me');
    const label = (e: { username: string; userId: string }) => (e.userId === 'me' ? displayName : `@${e.username}`);
    const rankClass = (r: number) => (r === 1 ? 'is-first' : r === 2 ? 'is-second' : r === 3 ? 'is-third' : '');

    return (
        <Scope name="league">
            <div className="league-modern">
                {!unlocked ? (
                    quizzesCompleted === 0 ? (
                        <div className="league-first-quiz">
                            <div className="league-first-quiz-art" aria-hidden="true"><img className="league-first-quiz-illustration" src="/images/league-first-quiz-welcome.png" alt="" /></div>
                            <p className="league-eyebrow">YOUR FIRST STEP</p>
                            <h1>Start your League story</h1>
                            <p className="league-first-quiz-copy">Take your first quiz and watch your name rise from the very beginning.</p>
                            <a className="league-first-quiz-cta" href="/learn?tab=quiz">Take your first quiz <span aria-hidden="true">→</span></a>
                            <span className="league-first-quiz-progress">0 / 5 quizzes to unlock rankings</span>
                        </div>
                    ) : (
                        <div className="league-modern-state league-modern-locked">
                            <span className="league-state-mark">{quizzesCompleted}<small>/5</small></span>
                            <h2>Unlock your League</h2>
                            <p>{5 - quizzesCompleted} more quiz{5 - quizzesCompleted === 1 ? '' : 'zes'} to enter the rankings.</p>
                            <a href="/learn?tab=quiz">Start a quiz <span aria-hidden="true">→</span></a>
                        </div>
                    )
                ) : (
                    <>
                        <header className="league-modern-header">
                            <div>
                                <p className="league-eyebrow">TOP 10</p>
                                <h1>League</h1>
                            </div>
                            <div className="league-header-stat" aria-label="Your rank">
                                <span>YOUR RANK</span>
                                <strong>#{myRank}</strong>
                            </div>
                        </header>
                        <section className="podium" aria-label="Top three students">
                            {[topThree[1], topThree[0], topThree[2]].map((entry) =>
                                entry ? (
                                    <article key={entry.userId} className={`podium-player ${rankClass(entry.rank)} ${entry.userId === 'me' ? 'is-me' : ''}`}>
                                        <div className="podium-rank">{entry.rank}</div>
                                        <div className="podium-avatar" style={{ background: avatarColor(entry.username) }}><span aria-hidden="true">{initialOf(entry.username)}</span></div>
                                        <img className="podium-medal" src={`/images/league-medal-${entry.rank === 1 ? 'gold' : entry.rank === 2 ? 'silver' : 'bronze'}.png`} alt={`Place ${entry.rank}`} />
                                        <strong>{label(entry)}</strong>
                                        <span>{entry.totalXp.toLocaleString()} XP</span>
                                        <div className="podium-block" aria-hidden="true" />
                                    </article>
                                ) : null,
                            )}
                        </section>
                        {remaining.length > 0 && (
                            <section className="league-list-card" aria-label="Ranks four to ten">
                                <div className="league-list-topline">
                                    <span>RANKS 4—{remaining[remaining.length - 1].rank}</span>
                                    <span>{remaining.length} PLAYERS</span>
                                </div>
                                <ol className="league-list" start={4}>
                                    {remaining.map((entry) => (
                                        <li key={entry.userId} className={entry.userId === 'me' ? 'is-me' : ''}>
                                            <span className="league-list-rank">{entry.rank}</span>
                                            <div className="league-list-avatar" style={{ background: avatarColor(entry.username) }}><span aria-hidden="true">{initialOf(entry.username)}</span></div>
                                            <span className="league-list-name">{label(entry)}</span>
                                            <strong className="league-list-xp">{entry.totalXp.toLocaleString()} <small>XP</small></strong>
                                        </li>
                                    ))}
                                </ol>
                            </section>
                        )}
                        {!inTopTen && (
                            <section className="league-you" aria-label="Your rank">
                                <span className="league-list-rank">{myRank}</span>
                                <div className="league-list-avatar" style={{ background: avatarColor(displayName) }}><span aria-hidden="true">{initialOf(displayName.replace('@', ''))}</span></div>
                                <span className="league-list-name">You</span>
                                <strong className="league-list-xp">{state.xp.toLocaleString()} <small>XP</small></strong>
                            </section>
                        )}
                    </>
                )}
            </div>
        </Scope>
    );
}

// ---------------- Profile (LearnProfile.svelte) ----------------

const FIELD = 'min-w-0 border-2 border-[#050505] rounded-[8px] shadow-[3px_3px_0_#050505] focus-visible:border-[#4d61ff] focus-visible:shadow-[4px_4px_0_#4d61ff] focus-visible:-translate-x-[2px] focus-visible:-translate-y-[2px] transition-all';
const LABEL = 'text-[11px] font-extrabold uppercase tracking-wider text-[#050505]';

function ProfileTab({ state, name, onChange }: { state: LearnState; name: string; onChange: (s: LearnState) => void }) {
    const [editName, setEditName] = useState(name);
    const [editUsername, setEditUsername] = useState(state.username);
    const [editPhone, setEditPhone] = useState('');
    const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');
    const [statusMsg, setStatusMsg] = useState('');
    const save = () => {
        if (editUsername && !/^[a-z0-9_]{3,20}$/.test(editUsername)) {
            setSaveStatus('error');
            setStatusMsg('Username must be 3–20 lowercase letters, numbers, or underscores.');
            return;
        }
        onChange({ ...state, username: editUsername });
        setSaveStatus('success');
        setStatusMsg('Profile updated');
    };
    const perks = ['Unlimited hearts', 'Create AI quizzes', 'Generate flashcards', 'Chat with Zine', 'Weekly and monthly plans available'];
    const Stat = ({ icon, value, label, cls }: { icon: ReactNode; value: ReactNode; label: string; cls: string }) => (
        <div className={`flex items-center gap-2 rounded-[8px] border-2 border-[#050505] p-2.5 ${cls}`}>
            {icon}
            <div className="text-left">
                <div className="text-lg font-extrabold leading-none text-[#050505]">{value}</div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#4a4a4a]">{label}</div>
            </div>
        </div>
    );

    return (
        <Scope name="profile">
            <div className="space-y-6">
                <div className="grid grid-cols-1 gap-5 md:grid-cols-[340px_1fr]">
                    <div className="flex flex-col items-center gap-4 rounded-[12px] border-[3px] border-[#050505] bg-white p-5 text-center shadow-[5px_5px_0_#050505]">
                        <div className="relative">
                            <div className="flex size-[130px] items-center justify-center overflow-hidden rounded-full border-[3px] border-[#050505] bg-[#fff8f3] text-white shadow-[4px_4px_0_#050505]">
                                <img src="/images/profile.svg" alt="Default profile" className="h-full w-full object-cover" />
                            </div>
                            <button className="absolute right-1 bottom-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#050505] bg-[#ff3e00] text-white shadow-[2px_2px_0_#050505] transition-colors hover:bg-[#ff6d43]" aria-label="Upload profile picture" title="Not available in the demo">
                                <Camera className="size-4" />
                            </button>
                        </div>
                        <div>
                            <p className="text-base font-extrabold text-[#050505]">{name}</p>
                            {state.username && <p className="text-xs font-semibold text-[#4a4a4a]">@{state.username}</p>}
                        </div>
                        <div className="grid w-full grid-cols-2 gap-3 pt-2">
                            <Stat cls="bg-[#fffdf5]" icon={<Star className="size-5 shrink-0 text-[#ffd700]" fill="#ffd700" />} value={state.xp} label="XP" />
                            <Stat cls="bg-[#f5f8ff]" icon={<BookOpen className="size-5 shrink-0 text-[#4d61ff]" />} value={state.attempts.length} label="Quizzes" />
                            <Stat cls="bg-[#fff0f0]" icon={<Heart className="size-5 shrink-0 text-[#ff3e00]" fill="#ff3e00" />} value={state.hearts} label="Hearts" />
                            <div className="flex items-center gap-2 rounded-[12px] border border-[#f0d9ca] bg-gradient-to-br from-[#fff8f3] to-[#fff1e8] p-2.5 shadow-[0_4px_12px_rgba(232,111,63,0.08)]">
                                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#ffb46d] to-[#e86f3f] text-[#fffaf5] shadow-[0_5px_12px_rgba(232,111,63,0.22)]" aria-hidden="true"><Flame className="size-5" fill="currentColor" /></span>
                                <div className="text-left">
                                    <div className="text-lg font-extrabold leading-none text-[#50372d]">{state.streak}</div>
                                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#8b6f61]">Day streak</div>
                                </div>
                            </div>
                        </div>
                        <div className="w-full">
                            <div className="overflow-hidden rounded-[16px] border-[3px] border-[#111827] bg-[#fffdf8] text-[#111827] shadow-[5px_5px_0_#050505]">
                                <div className="border-b-2 border-[#eadfce] bg-gradient-to-r from-[#fff8ef] to-[#fff0df] p-3">
                                    <div className="flex items-center gap-2">
                                        <span className="grid size-8 place-items-center rounded-full bg-[#ff6a3d] text-white shadow-[0_4px_10px_rgba(255,106,61,0.25)]"><Sparkles className="size-4" /></span>
                                        <div className="text-left">
                                            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#9a6a4c]">AI usage</p>
                                            <p className="text-sm font-extrabold text-[#111827]">Usage this period</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="p-3">
                                    <div className="rounded-xl border border-[#eadfce] bg-white p-3 shadow-[0_4px_12px_rgba(111,79,52,0.06)]">
                                        <div className="mb-2 flex items-center justify-between gap-3">
                                            <span className="text-xs font-extrabold text-[#111827]">Free plan · today</span>
                                            <span className="rounded-full bg-[#fff1df] px-2 py-1 text-[10px] font-black text-[#c75a31]">20% used</span>
                                        </div>
                                        <div className="h-2 overflow-hidden rounded-full bg-[#eee5da]"><div className="h-full w-[20%] rounded-full bg-gradient-to-r from-[#ffb46d] to-[#ff6a3d]" /></div>
                                        <div className="mt-2 flex justify-end text-[10px] font-bold text-[#62584f]">80% remaining</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <a className="group block w-full rounded-[12px] border-[3px] border-[#050505] bg-[#25D366] p-3 text-[#062d16] shadow-[5px_5px_0_#050505] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#050505]" href="https://chat.whatsapp.com/LU6mrP7IWBa1ZRyC2O1HLv" target="_blank" rel="noreferrer">
                            <div className="flex items-center gap-3">
                                <span className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-[#062d16]/20 bg-white text-[#128c3a] shadow-[0_3px_0_rgba(6,45,22,0.18)]"><MessageCircle className="size-6" fill="currentColor" strokeWidth={2.2} /></span>
                                <span className="min-w-0 flex-1 text-left">
                                    <span className="flex items-center gap-1.5 text-sm font-black"><span>Join our WhatsApp group</span><ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></span>
                                    <span className="mt-0.5 block text-[11px] font-bold text-[#062d16]/70">Free study tips, reminders, and Quiz updates.</span>
                                </span>
                            </div>
                        </a>
                        <div className="w-full overflow-hidden rounded-[12px] border-[3px] border-[#050505] shadow-[5px_5px_0_#050505]">
                            <div className="flex items-center justify-center gap-2 border-b-[2px] border-[#050505] bg-gradient-to-r from-[#ffd700] to-[#ffb800] p-3">
                                <Crown className="size-5 text-[#050505]" fill="#050505" />
                                <span className="text-sm font-extrabold uppercase tracking-wider text-[#050505]">Upgrade to Pro</span>
                            </div>
                            <div className="bg-white p-3">
                                <div className="mb-3 space-y-2">
                                    {perks.map((p) => (
                                        <div key={p} className="flex items-center gap-2 text-xs font-bold text-[#050505]"><CheckCircle2 className="size-4 shrink-0 text-emerald-500" /> {p}</div>
                                    ))}
                                </div>
                                <Button className="h-auto w-full rounded-[8px] border-2 border-[#050505] bg-[#ff3e00] py-2.5 text-sm font-extrabold uppercase tracking-wider text-white shadow-[4px_4px_0_#050505] transition-all hover:translate-x-[-2px] hover:translate-y-[-2px] hover:bg-[#ff6d43] hover:shadow-[6px_6px_0_#050505] active:translate-x-0 active:translate-y-0 active:shadow-[2px_2px_0_#050505]">
                                    <Crown className="mr-2 size-4" /> Upgrade to Pro
                                </Button>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-[12px] border-[3px] border-[#050505] bg-white p-5 shadow-[5px_5px_0_#050505]">
                        <div className="section-title mb-4">Edit Profile</div>
                        <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-4">
                            <div className="space-y-2 rounded-[10px] border-2 border-[#e4dfd8] bg-[#faf8f5] p-3">
                                <Label className={LABEL}>Exam Path</Label>
                                <div className="grid grid-cols-2 gap-2">
                                    {(['gabece', 'wassce'] as ExamSystem[]).map((option) => (
                                        <button
                                            key={option}
                                            type="button"
                                            aria-pressed={state.examSystem === option}
                                            onClick={() => onChange({ ...state, examSystem: option })}
                                            className={`rounded-[8px] border-2 px-3 py-2 text-left text-xs font-extrabold transition-colors ${state.examSystem === option ? 'border-[#966908] bg-[#f0ebe3] text-[#966908]' : 'border-[#e4dfd8] bg-white text-[#1a1a1a] hover:border-[#966908]'}`}
                                        >
                                            {EXAM_LABELS[option]}
                                        </button>
                                    ))}
                                </div>
                                <p className="text-[11px] font-semibold text-[#6c6660]">
                                    {state.examSystem === 'wassce' ? 'Grade 12 / Senior Secondary' : 'Grade 9 / Upper Basic'}. Your Past Papers tab will follow this choice.
                                </p>
                            </div>
                            <div className="space-y-1.5">
                                <Label className={LABEL}>Full Name</Label>
                                <Input value={editName} onChange={(e) => setEditName(e.target.value)} className={FIELD} />
                            </div>
                            <div className="space-y-1.5">
                                <Label className={LABEL}>Username</Label>
                                <Input value={editUsername} onChange={(e) => setEditUsername(e.target.value.toLowerCase())} maxLength={20} autoComplete="username" placeholder="Choose a unique @username" className={FIELD} />
                                <p className="text-[11px] font-semibold text-[#6c6660]">3–20 lowercase letters, numbers, or underscores. You can change your username once every 30 days.</p>
                            </div>
                            <div className="space-y-1.5">
                                <Label className={LABEL}>Phone</Label>
                                <Input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} placeholder="Your phone number" className={FIELD} />
                            </div>
                            <Button type="submit" className="mt-2 h-auto w-full rounded-[8px] border-2 border-[#050505] bg-[#4d61ff] py-2.5 text-sm font-extrabold uppercase tracking-wider text-white shadow-[4px_4px_0_#050505] transition-all hover:translate-x-[-2px] hover:translate-y-[-2px] hover:bg-[#6c7dff] hover:shadow-[6px_6px_0_#050505] active:translate-x-0 active:translate-y-0 active:shadow-[2px_2px_0_#050505]">
                                <Save className="mr-2 size-4" /> Save Changes
                            </Button>
                            {saveStatus !== 'idle' && (
                                <div role="status" className={`flex items-start gap-3 rounded-[8px] border-2 p-3 text-sm font-semibold ${saveStatus === 'success' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-red-500 bg-red-50 text-red-700'}`}>
                                    <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
                                    <p className="min-w-0 flex-1 leading-snug">{statusMsg}</p>
                                    <button type="button" onClick={() => setSaveStatus('idle')} className="-mt-1 -mr-1 shrink-0 rounded-lg p-1 opacity-60 hover:opacity-100" aria-label="Dismiss"><X className="size-4" /></button>
                                </div>
                            )}
                        </form>
                    </div>
                </div>
            </div>
        </Scope>
    );
}
