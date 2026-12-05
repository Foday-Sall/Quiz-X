import { ArrowRight, BookOpen, FileText, Flame, Heart, Home, LogOut, Star, Trophy, User } from 'lucide-react';
import { useState } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { currentUser } from '@/lib/demo-auth';
import {
    EXAM_LABELS,
    PAPER_SUBJECTS,
    SUBJECTS,
    type ExamSystem,
    type LearnState,
    greeting,
    leaderboard,
    loadState,
    pctOf,
    refillHearts,
    relativeTime,
    saveState,
    subjectInfo,
    subjectProgress,
} from '@/lib/learn-data';
import { usePageMeta } from '@/lib/page-meta';
import '@/css/app.css';

type Tab = 'home' | 'quiz' | 'league' | 'profile';
const TABS: { id: Tab; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'quiz', label: 'Quiz', icon: FileText },
    { id: 'league', label: 'League', icon: Trophy },
    { id: 'profile', label: 'Profile', icon: User },
];

export const ORANGE_BTN =
    'bg-[#ff5a1f] hover:bg-[#ff7a4d] text-white border border-[#ff5a1f] rounded-xl px-5 py-2.5 h-auto text-sm font-extrabold uppercase tracking-wider shadow-[0_6px_14px_rgba(255,90,31,0.22)]';
const CARD = 'border border-[#e8e1da] rounded-2xl bg-white shadow-[0_7px_18px_rgba(50,35,25,0.07)] py-0 gap-0';

export function SectionTitle({ children }: { children: React.ReactNode }) {
    return (
        <h2 className="mb-3.5 flex items-center gap-2.5 text-lg font-extrabold uppercase tracking-wider text-[#24211f] before:h-[22px] before:w-1 before:rounded-full before:bg-[#ff5a1f] before:content-['']">
            {children}
        </h2>
    );
}

function TopStat({ icon: Icon, value, color, title }: { icon: typeof Heart; value: string | number; color: string; title: string }) {
    return (
        <div title={title} className="flex items-center gap-1 rounded-xl border border-[#eee6df] bg-white px-2 py-1.5 text-sm font-extrabold text-[#24211f] md:px-3">
            <Icon className="size-4 md:size-[18px]" style={{ color }} fill="currentColor" />
            {value}
        </div>
    );
}

export default function Learn() {
    const user = currentUser();
    const initial = new URLSearchParams(location.search).get('tab') as Tab | null;
    const [tab, setTab] = useState<Tab>(initial && TABS.some((t) => t.id === initial) ? initial : 'home');
    const [state, setState] = useState<LearnState>(loadState);
    const [logoutOpen, setLogoutOpen] = useState(false);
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

    return (
        <div className="min-h-screen bg-[#fffcf8] font-['Plus_Jakarta_Sans',system-ui,sans-serif]">
            <div className="mx-auto max-w-[1200px] px-5 pb-28 max-sm:px-3.5">
                <header className="sticky top-0 z-50 flex items-center justify-between border-b border-[#eee6df] bg-[#fffcf8]/95 px-2 py-2 backdrop-blur-sm md:py-3">
                    <div className="min-w-0">
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#4a4a4a]">{greeting()},</p>
                        <h1 className="truncate text-lg font-extrabold leading-tight text-[#24211f] md:text-[22px]">{user.name}</h1>
                    </div>
                    <div className="flex items-center gap-1 sm:gap-1.5 md:gap-3">
                        {state.streak > 0 && <TopStat icon={Flame} value={state.streak} color="#ff9600" title={`${state.streak} day streak`} />}
                        <TopStat icon={Heart} value={state.hearts} color="#ff4b4b" title={`${state.hearts} hearts`} />
                        <TopStat icon={Star} value={state.xp} color="#ffc800" title={`${state.xp} XP`} />
                        <Button
                            size="icon"
                            aria-label="Sign out"
                            onClick={() => setLogoutOpen(true)}
                            className="size-9 rounded-xl border border-[#ff5a1f] bg-[#ff5a1f] text-white hover:bg-[#ff7a4d] md:size-10"
                        >
                            <LogOut className="size-4 md:size-5" />
                        </Button>
                    </div>
                </header>

                <main key={tab} className="animate-in fade-in slide-in-from-bottom-1 pt-5 duration-300">
                    {tab === 'home' && <HomeTab state={state} name={user.name} onRefill={() => setState(refillHearts())} />}
                    {tab === 'quiz' && <QuizTab state={state} />}
                    {tab === 'league' && <LeagueTab state={state} />}
                    {tab === 'profile' && <ProfileTab state={state} email={user.email} name={user.name} onChange={update} />}
                </main>
            </div>

            <nav className="fixed inset-x-0 bottom-0 z-[1000] border-t border-[#eee6df] bg-white/95 backdrop-blur-md md:bottom-4 md:left-1/2 md:right-auto md:w-[min(600px,calc(100vw-32px))] md:-translate-x-1/2 md:rounded-2xl md:border md:shadow-[0_8px_24px_rgba(50,35,25,0.08)]">
                <div className="flex items-center justify-around gap-1 px-2 py-2" style={{ paddingBottom: 'calc(8px + env(safe-area-inset-bottom))' }}>
                    {TABS.map(({ id, label, icon: Icon }) => (
                        <button
                            key={id}
                            type="button"
                            aria-pressed={tab === id}
                            onClick={() => switchTab(id)}
                            className={`flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-extrabold uppercase tracking-wide transition-colors ${
                                tab === id ? 'bg-[#fff0eb] text-[#ff5a1f]' : 'text-[#8a817a] hover:text-[#24211f]'
                            }`}
                        >
                            <Icon className="size-6" />
                            {label}
                        </button>
                    ))}
                </div>
            </nav>

            <Dialog open={logoutOpen} onOpenChange={setLogoutOpen}>
                <DialogContent className="sm:max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Sign out?</DialogTitle>
                        <DialogDescription>Your demo progress stays saved in this browser.</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setLogoutOpen(false)}>Cancel</Button>
                        <Button className={ORANGE_BTN} onClick={() => location.assign('/logout')}>Sign out</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

// ---------------- Home ----------------

function GambiaBadge() {
    return (
        <div className="inline-flex items-center rounded-[28px] border border-[#e8e1da] bg-white px-4 py-2.5 shadow-[0_3px_10px_rgba(50,35,25,0.06)] md:px-5">
            <svg viewBox="0 0 48 32" role="img" aria-label="Gambia flag" className="mr-2.5 h-7 w-10 overflow-hidden rounded-[4px] border border-[#e8e1da] md:h-8 md:w-12">
                <rect width="48" height="32" fill="#ce1126" />
                <rect y="11" width="48" height="10" fill="#ffffff" />
                <rect y="13" width="48" height="6" fill="#0c1c8c" />
                <rect y="21" width="48" height="11" fill="#3a7728" />
            </svg>
            <span className="text-xs font-extrabold uppercase tracking-[0.13em] text-[#24211f] md:text-sm">The Gambia</span>
        </div>
    );
}

function HomeTab({ state, name, onRefill }: { state: LearnState; name: string; onRefill: () => void }) {
    const first = name.split(' ')[0] || 'Student';
    const scrollToSubjects = () => document.getElementById('subjects-section')?.scrollIntoView({ behavior: 'smooth' });
    return (
        <div className="space-y-6">
            <GambiaBadge />

            <Card className={`${CARD} flex-col gap-3 p-4 md:flex-row md:items-center md:gap-4 md:p-5`}>
                <div className="flex size-20 shrink-0 items-center justify-center rounded-full bg-[#fff0eb] text-4xl md:size-24">🧡</div>
                <div className="min-w-0 flex-1">
                    <Badge className="mb-1 rounded-full bg-[#e7f7ef] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#28765b]">Welcome</Badge>
                    <h2 className="text-lg font-extrabold leading-tight text-[#24211f] md:text-[22px]">Ready to learn, {first}!</h2>
                    {state.hearts === 0 && (
                        <p className="mt-1 text-xs font-semibold text-red-500">
                            Out of hearts.{' '}
                            <button className="underline" onClick={onRefill}>Refill (demo)</button>
                        </p>
                    )}
                </div>
                <Button className={`${ORANGE_BTN} w-full md:w-auto`} onClick={scrollToSubjects}>
                    Start Quiz <ArrowRight className="ml-1 size-4" />
                </Button>
            </Card>

            <section id="subjects-section" className="scroll-mt-24">
                <SectionTitle>Subjects</SectionTitle>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 md:gap-4">
                    {SUBJECTS.map((s) => {
                        const pct = subjectProgress(state, s.slug);
                        return (
                            <a key={s.slug} href={`/learn/${s.slug}`} className="group block">
                                <Card className={`${CARD} items-center gap-3 p-4 text-center transition-all group-hover:-translate-y-0.5 group-hover:shadow-[0_10px_24px_rgba(50,35,25,0.11)]`}>
                                    <div className="flex size-14 items-center justify-center rounded-2xl shadow-[0_4px_10px_rgba(50,35,25,0.1)]" style={{ background: s.color, color: s.text }}>
                                        <s.icon className="size-7" strokeWidth={2.5} />
                                    </div>
                                    <h3 className="text-sm font-extrabold uppercase tracking-wide text-[#24211f]">{s.name}</h3>
                                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#f1e9e2]">
                                        <div className="h-full bg-[#00e0b0] transition-all duration-500" style={{ width: `${pct}%` }} />
                                    </div>
                                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#4a4a4a]">{pct > 0 ? `${pct}% complete` : 'Not started'}</span>
                                </Card>
                            </a>
                        );
                    })}
                </div>
            </section>

            <section>
                <SectionTitle>Recent Activity</SectionTitle>
                <Card className={`${CARD} overflow-hidden`}>
                    {state.attempts.length ? (
                        <div className="divide-y divide-gray-100">
                            {state.attempts.slice(0, 10).map((a) => {
                                const pct = pctOf(a.score, a.totalQuestions);
                                const meta = subjectInfo(a.subject);
                                const Icon = a.mode === 'past-paper' ? FileText : meta.icon;
                                const passed = pct >= 60;
                                return (
                                    <div key={a.id} className="flex items-center gap-3 px-4 py-3.5">
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl" style={{ background: meta.color, color: meta.text }}>
                                            <Icon className="size-5" strokeWidth={2.5} />
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-bold text-[#1f2937]">
                                                {meta.name} · {a.title}{' '}
                                                <span className={`font-semibold ${passed ? 'text-emerald-600' : 'text-red-500'}`}>· {passed ? 'Passed' : 'Failed'}</span>
                                            </p>
                                            <p className="truncate text-xs font-medium text-gray-400">
                                                {a.score}/{a.totalQuestions} correct · {relativeTime(a.completedAt)}
                                            </p>
                                        </div>
                                        <span className={`shrink-0 text-base font-extrabold ${passed ? 'text-emerald-600' : 'text-red-500'}`}>{pct}%</span>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
                            <div className="flex size-16 items-center justify-center rounded-2xl bg-[#fff0eb]">
                                <BookOpen className="size-8 text-[#ff3e00]" />
                            </div>
                            <p className="text-sm font-bold">No quizzes yet</p>
                            <p className="max-w-[240px] text-xs text-gray-400">Your recent quizzes will show up here once you start practicing</p>
                        </div>
                    )}
                </Card>
            </section>
        </div>
    );
}

// ---------------- Quiz (past papers) ----------------

function QuizTab({ state }: { state: LearnState }) {
    const exam = state.examSystem;
    return (
        <div className="space-y-6">
            <Card className={`${CARD} p-5`}>
                <Badge className="w-fit rounded-full bg-[#fff0eb] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#ff5a1f]">
                    {EXAM_LABELS[exam]} past papers
                </Badge>
                <h2 className="mt-2 text-xl font-extrabold text-[#24211f]">Practise real exam questions</h2>
                <p className="text-sm text-[#6b625b]">Pick a subject to start a 10-question past-paper quiz. Change your exam in Profile.</p>
            </Card>
            <section>
                <SectionTitle>Past Papers</SectionTitle>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                    {PAPER_SUBJECTS[exam].map((p) => {
                        const meta = subjectInfo(p.slug);
                        return (
                            <a key={p.slug} href={`/learn/${p.slug}/quiz?mode=past-paper`} className="group block">
                                <Card className={`${CARD} flex-row items-center gap-3 p-4 transition-all group-hover:-translate-y-0.5`}>
                                    <span className="flex size-12 shrink-0 items-center justify-center rounded-xl" style={{ background: meta.color, color: meta.text }}>
                                        <meta.icon className="size-6" strokeWidth={2.5} />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="font-extrabold text-[#24211f]">{p.label}</p>
                                        <p className="text-xs font-semibold text-[#8a817a]">{p.caption} · {p.range}</p>
                                    </div>
                                    <ArrowRight className="size-5 text-[#ff5a1f]" />
                                </Card>
                            </a>
                        );
                    })}
                </div>
            </section>
        </div>
    );
}

// ---------------- League ----------------

const MEDALS = ['/images/league-medal-gold.png', '/images/league-medal-silver.png', '/images/league-medal-bronze.png'];

function LeagueTab({ state }: { state: LearnState }) {
    const [period, setPeriod] = useState<'week' | 'all'>('week');
    const rows = leaderboard(state, period);
    const me = rows.find((r) => r.me);
    return (
        <div className="mx-auto max-w-md">
            <div className="text-center">
                <div className="mx-auto mb-3 flex size-32 items-center justify-center rounded-[22px_22px_48%_48%/22px_22px_38%_38%] bg-gradient-to-b from-[#ffd56b] to-[#ff9600]">
                    <Trophy className="size-16 text-white drop-shadow" />
                </div>
                <h2 className="text-2xl font-extrabold text-[#111827]">Bronze League</h2>
                <p className="text-sm font-medium text-gray-500">Top 3 advance to the next league</p>
                {me && <p className="mt-1 text-xs font-medium text-gray-400">You're ranked #{me.rank}</p>}
            </div>
            <div className="mt-5 mb-2 flex justify-center gap-2">
                {(['week', 'all'] as const).map((p) => (
                    <Button
                        key={p}
                        size="sm"
                        onClick={() => setPeriod(p)}
                        className={`rounded-full px-4 text-xs font-bold ${period === p ? 'bg-[#111827] text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
                    >
                        {p === 'week' ? 'This week' : 'All time'}
                    </Button>
                ))}
            </div>
            <ul>
                {rows.map((r) => (
                    <li key={r.name + r.rank} className={`flex items-center gap-3 rounded-2xl px-2 py-2.5 ${r.me ? 'bg-gray-100' : ''}`}>
                        <span className="flex w-8 justify-center">
                            {r.rank <= 3 ? <img src={MEDALS[r.rank - 1]} alt="" className="size-8 object-contain" /> : <span className="font-extrabold text-green-600">{r.rank}</span>}
                        </span>
                        <Avatar className="size-11">
                            <AvatarFallback className="bg-[#fff0eb] font-bold text-[#ff5a1f]">{r.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}</AvatarFallback>
                        </Avatar>
                        <span className="flex-1 truncate font-bold text-[#111827]">{r.me ? `${r.name} (you)` : r.name}</span>
                        <span className="text-sm font-bold text-gray-500">{r.xp} XP</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

// ---------------- Profile ----------------

function ProfileTab({ state, name, email, onChange }: { state: LearnState; name: string; email: string; onChange: (s: LearnState) => void }) {
    const [username, setUsername] = useState(state.username);
    const [saved, setSaved] = useState(false);
    const stats = [
        { label: 'Total XP', value: state.xp, icon: Star, color: '#ffc800' },
        { label: 'Day streak', value: state.streak, icon: Flame, color: '#ff9600' },
        { label: 'Hearts', value: state.hearts, icon: Heart, color: '#ff4b4b' },
        { label: 'Quizzes', value: state.attempts.length, icon: Trophy, color: '#4d61ff' },
    ];
    return (
        <div className="mx-auto max-w-2xl space-y-6">
            <Card className={`${CARD} flex-row items-center gap-4 p-5`}>
                <Avatar className="size-16">
                    <AvatarFallback className="bg-[#ff5a1f] text-xl font-extrabold text-white">{name.slice(0, 1).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                    <h2 className="truncate text-xl font-extrabold text-[#24211f]">{name}</h2>
                    <p className="truncate text-sm text-gray-500">{state.username ? `@${state.username} · ` : ''}{email}</p>
                    <Badge className="mt-1 rounded-full bg-[#e7f7ef] text-[#28765b]">{EXAM_LABELS[state.examSystem]} · Free plan</Badge>
                </div>
            </Card>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {stats.map((s) => (
                    <Card key={s.label} className={`${CARD} items-center gap-1 p-4 text-center`}>
                        <s.icon className="size-6" style={{ color: s.color }} fill="currentColor" />
                        <span className="text-2xl font-extrabold text-[#24211f]">{s.value}</span>
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500">{s.label}</span>
                    </Card>
                ))}
            </div>

            <section>
                <SectionTitle>Exam</SectionTitle>
                <div className="grid grid-cols-2 gap-3">
                    {(Object.keys(EXAM_LABELS) as ExamSystem[]).map((e) => (
                        <button
                            key={e}
                            onClick={() => onChange({ ...state, examSystem: e })}
                            className={`rounded-2xl border-2 p-4 text-left transition-colors ${state.examSystem === e ? 'border-[#ff5a1f] bg-[#fff0eb]' : 'border-[#e8e1da] bg-white'}`}
                        >
                            <p className="font-extrabold text-[#24211f]">{EXAM_LABELS[e]}</p>
                            <p className="text-xs text-gray-500">{e === 'gabece' ? 'Grade 9 / Upper Basic' : 'Grade 12 / Senior Secondary'}</p>
                        </button>
                    ))}
                </div>
            </section>

            <section>
                <SectionTitle>Edit Profile</SectionTitle>
                <Card className={`${CARD} gap-3 p-5`}>
                    <Label htmlFor="username">Username</Label>
                    <Input id="username" value={username} placeholder="e.g. awa_j" onChange={(e) => { setUsername(e.target.value.replace(/[^a-z0-9_]/gi, '').toLowerCase()); setSaved(false); }} />
                    <Button
                        className={`${ORANGE_BTN} w-fit`}
                        onClick={() => { onChange({ ...state, username }); setSaved(true); }}
                    >
                        Save
                    </Button>
                    {saved && <p className="text-sm font-semibold text-emerald-600">Saved.</p>}
                </Card>
            </section>
        </div>
    );
}
