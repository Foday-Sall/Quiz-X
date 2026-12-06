import houseIcon from '@/assets/icons/nav/house.svg';
import profileIcon from '@/assets/icons/nav/profile.svg';
import quizIcon from '@/assets/icons/nav/quiz.svg';
import trophyIcon from '@/assets/icons/nav/trophy.svg';
import { Flame, Heart, Star } from 'lucide-react';
import { lazy, startTransition, Suspense, useEffect, useState } from 'react';
import { usePageMeta } from '@/hooks/use-page-meta';
import { currentUser } from '@/lib/auth';
import { greeting } from '@/lib/format';
import { type LearnState, loadState, nextHeartInSeconds, pullState, saveState } from '@/lib/progress';
import '@/styles/app.css';
import styles from './learn-page.module.css';
import signOutSvg from '@/assets/icons/signout.svg';

// Each tab is its own chunk. The loaders are kept so tabs can be fetched ahead of time (see prefetchTab).
const loaders = {
    home: () => import('@/components/learn/home-tab').then((m) => ({ default: m.HomeTab })),
    quiz: () => import('@/components/learn/quiz-tab').then((m) => ({ default: m.QuizTab })),
    league: () => import('@/components/learn/league-tab').then((m) => ({ default: m.LeagueTab })),
    profile: () => import('@/components/learn/profile-tab').then((m) => ({ default: m.ProfileTab })),
};
const HomeTab = lazy(loaders.home);
const QuizTab = lazy(loaders.quiz);
const LeagueTab = lazy(loaders.league);
const ProfileTab = lazy(loaders.profile);

type Tab = 'home' | 'quiz' | 'league' | 'profile';

// Keeps an opened tab mounted; hidden tabs cost nothing to show again.
function Panel({ hidden, children }: { hidden: boolean; children: React.ReactNode }) {
    return (
        <div hidden={hidden}>
            <Suspense fallback={<div className="min-h-[40vh]" aria-busy="true" />}>{children}</Suspense>
        </div>
    );
}

const prefetchTab = (id: Tab) => {
    void loaders[id]().catch(() => undefined);
};

const TABS: { id: Tab; label: string; src: string }[] = [
    { id: 'home', label: 'Home', src: houseIcon },
    { id: 'quiz', label: 'Study', src: quizIcon },
    { id: 'league', label: 'League', src: trophyIcon },
    { id: 'profile', label: 'Profile', src: profileIcon },
];

export default function LearnPage() {
    const user = currentUser();
    const initial = new URLSearchParams(location.search).get('tab') as Tab | null;
    const [tab, setTab] = useState<Tab>(initial && TABS.some((t) => t.id === initial) ? initial : 'home');
    // Tabs stay mounted once opened, so switching back is instant and keeps scroll/form state.
    const [visited, setVisited] = useState<Set<Tab>>(() => new Set([tab]));
    const [state, setState] = useState<LearnState>(loadState);

    // Bring progress from the account on the server (the local copy is used until then).
    useEffect(() => {
        void pullState().then((s) => setState({ ...s }));
    }, []);
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
    const [showHeartsModal, setShowHeartsModal] = useState(false);
    const [refillSeconds, setRefillSeconds] = useState(0);

    // While the out-of-hearts pop-up is open, count down to the next free heart.
    useEffect(() => {
        if (!showHeartsModal) return;
        const tick = () => setRefillSeconds(nextHeartInSeconds(loadState()));
        tick();
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
    }, [showHeartsModal]);
    usePageMeta('Learn - Quiz Gm', 'Practise WASSCE and GABECE questions, track your progress and climb the league.');

    // Fetch the other tabs in the background once the first screen is up, so switching is instant.
    useEffect(() => {
        const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 300));
        const id = idle(() => (['home', 'quiz', 'league', 'profile'] as Tab[]).forEach(prefetchTab));
        return () => {
            if (window.cancelIdleCallback) window.cancelIdleCallback(id as number);
        };
    }, []);

    if (!user) {
        location.replace('/login');
        return null;
    }
    const update = (s: LearnState) => {
        saveState(s);
        setState({ ...s });
    };
    const switchTab = (t: Tab) => {
        startTransition(() => setTab(t));
        setVisited((prev) => (prev.has(t) ? prev : new Set(prev).add(t)));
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
        <div className={`${styles.root} contents`}>
            <div className="learn-app min-h-screen bg-[#fffcf8] font-['Plus_Jakarta_Sans',system-ui,sans-serif]">
                <div className="mx-auto max-w-[1200px] px-5 pb-[calc(96px+1.25rem)] max-sm:px-[14px] md:pb-28">
                    <header className="sticky top-0 z-50 flex items-center justify-between border-b border-[#eee6df] bg-[#fffcf8]/95 px-2 py-2 backdrop-blur-sm md:py-3">
                        <div className="min-w-0">
                            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#4a4a4a]">{greeting()},</p>
                            <h1 className="truncate text-[18px] font-extrabold leading-tight text-[#24211f] md:text-[22px]">{user.name}</h1>
                        </div>
                        <div className="flex items-center gap-1 sm:gap-1.5 md:gap-3">
                            {state.streak > 0 && (
                                <div className={`${styles.topStat} ${styles.topStatStreak}`} title={`${state.streak} day streak`}>
                                    <span className={styles.topStatIcon}>
                                        <Flame className="size-4 md:size-[18px]" fill="currentColor" />
                                    </span>
                                    <span className={styles.topStatValue}>{state.streak}</span>
                                </div>
                            )}
                            <div className={`${styles.topStat} ${styles.topStatHearts}`} title={`${state.hearts} hearts`}>
                                <span className={styles.topStatIcon}>
                                    <Heart className="size-4 md:size-[18px]" fill="currentColor" />
                                </span>
                                <span className={styles.topStatValue}>{state.hearts}</span>
                            </div>
                            <div className={`${styles.topStat} ${styles.topStatXp}`} title={`${state.xp} XP`}>
                                <span className={styles.topStatIcon}>
                                    <Star className="size-4 md:size-[18px]" fill="currentColor" />
                                </span>
                                <span className={styles.topStatValue}>{state.xp}</span>
                            </div>
                            <button
                                onClick={() => setShowLogoutConfirm(true)}
                                aria-label="Sign out"
                                className="flex h-8 w-8 items-center justify-center rounded-xl border border-gray-200 bg-white shadow-sm transition-all hover:bg-gray-50 sm:h-9 sm:w-9 md:h-10 md:w-10"
                            >
                                <img src={signOutSvg} alt="" aria-hidden="true" draggable={false} className="size-5 md:size-6" />
                            </button>
                        </div>
                    </header>

                    <main className="pt-5">
                        {visited.has('home') && (
                            <Panel hidden={tab !== 'home'}>
                                <HomeTab state={state} name={user.name} checkHeartsBeforePlay={checkHeartsBeforePlay} />
                            </Panel>
                        )}
                        {visited.has('quiz') && (
                            <Panel hidden={tab !== 'quiz'}>
                                <QuizTab state={state} />
                            </Panel>
                        )}
                        {visited.has('league') && (
                            <Panel hidden={tab !== 'league'}>
                                <LeagueTab state={state} displayName={displayName} />
                            </Panel>
                        )}
                        {visited.has('profile') && (
                            <Panel hidden={tab !== 'profile'}>
                                <ProfileTab state={state} name={user.name} onChange={update} />
                            </Panel>
                        )}
                    </main>
                </div>

                <nav
                    className={`${styles.bottomNav} fixed inset-x-0 bottom-0 z-[1000] border-t border-[#eee6df] bg-white/95 backdrop-blur-md md:inset-x-auto md:bottom-4 md:left-1/2 md:right-auto md:w-[min(600px,calc(100vw-32px))] md:-translate-x-1/2 md:rounded-t-2xl md:border-x md:border-[#eee6df] md:shadow-[0_8px_24px_rgba(50,35,25,0.08)]`}
                >
                    <div
                        className="flex items-center justify-around gap-1 px-2 py-2"
                        style={{ paddingBottom: 'calc(8px + env(safe-area-inset-bottom))' }}
                    >
                        {TABS.map(({ id, label, src }) => (
                            <button
                                key={id}
                                type="button"
                                onClick={() => switchTab(id)}
                                onPointerEnter={() => prefetchTab(id)}
                                onFocus={() => prefetchTab(id)}
                                onTouchStart={() => prefetchTab(id)}
                                className={`${styles.navItem} ${tab === id ? styles.active : ''}`}
                                aria-pressed={tab === id}
                            >
                                <img
                                    src={src}
                                    alt=""
                                    aria-hidden="true"
                                    draggable={false}
                                    className={`size-6 transition-all duration-200 ${tab === id ? '' : 'opacity-50 grayscale'}`}
                                />
                                <span>{label}</span>
                            </button>
                        ))}
                    </div>
                </nav>

                {showLogoutConfirm && (
                    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="signout-title">
                        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowLogoutConfirm(false)} />
                        <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl">
                            <img src={signOutSvg} alt="" aria-hidden="true" draggable={false} className="mx-auto mb-4 size-16" />
                            <h2 id="signout-title" className="mb-1 text-lg font-bold text-gray-900">Sign out?</h2>
                            <p className="mb-6 text-sm text-gray-500">Your progress stays saved on this device.</p>
                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowLogoutConfirm(false)}
                                    className="flex-1 rounded-xl bg-gray-100 px-4 py-3 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-200"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={() => location.assign('/logout')}
                                    className="flex-1 rounded-xl bg-red-500 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-600"
                                >
                                    Sign out
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {showHeartsModal && (
                    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4" role="dialog" aria-modal="true">
                        <div
                            className={`${styles.dialogBackdrop} absolute inset-0 bg-black/50 backdrop-blur-sm`}
                            onClick={() => setShowHeartsModal(false)}
                        />
                        <div className={`${styles.dialogCard} relative w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl`}>
                            <div className="mb-3 flex justify-center">
                                <div className="flex h-16 w-16 items-center justify-center rounded-full border-[3px] border-[#050505] bg-[#fff0f0] shadow-[3px_3px_0_#050505]">
                                    <Heart className="size-8 text-[#ff3e00]" fill="currentColor" aria-hidden="true" />
                                </div>
                            </div>
                            <h2 className="mb-1 text-xl font-extrabold text-[#050505]">You're out of hearts!</h2>
                            <p className="mb-4 text-sm text-gray-500">
                                Wait for a free heart to refill. One heart comes back every 30 minutes.
                            </p>
                            <div className="mb-4 rounded-xl border-2 border-[#050505] bg-[#f5f5f0] p-3">
                                <p className="mb-1 text-[11px] font-extrabold uppercase tracking-wider text-[#4a4a4a]">Next heart in</p>
                                <p className="text-2xl font-extrabold tabular-nums text-[#ff3e00]">
                                    {Math.floor(refillSeconds / 60)}:{String(refillSeconds % 60).padStart(2, '0')}
                                </p>
                            </div>
                            <div className="flex flex-col gap-2">
                                <button
                                    onClick={() => setShowHeartsModal(false)}
                                    className="w-full rounded-xl bg-gray-100 px-4 py-3 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-200"
                                >
                                    I'll wait
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
