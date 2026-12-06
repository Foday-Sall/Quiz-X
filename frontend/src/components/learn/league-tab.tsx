import { useEffect } from 'react';
import { currentUser } from '@/lib/auth';
import { avatarColor, initialOf } from '@/lib/format';
import { leaderboard } from '@/lib/league';
import { type LearnState } from '@/lib/progress';
import styles from './league-tab.module.css';

const UNLOCK_AT = 5;

export function LeagueTab({ state, displayName }: { state: LearnState; displayName: string }) {
    const quizzesCompleted = state.attempts.length;
    const unlocked = quizzesCompleted >= UNLOCK_AT;
    const { top, myRank } = leaderboard(state);

    // Play the win sound when your rank has gone up since you last looked.
    useEffect(() => {
        if (!unlocked) return;
        const key = `qx-league-rank:${currentUser()?.email ?? 'guest'}`;
        const previous = Number(localStorage.getItem(key)) || 0;
        if (previous && myRank < previous) {
            const audio = new Audio('/quiz/sounds/win.mp3');
            audio.volume = 0.45;
            audio.play().catch(() => undefined);
        }
        localStorage.setItem(key, String(myRank));
    }, [unlocked, myRank]);

    const inTopTen = top.some((e) => e.userId === 'me');
    const label = (e: { username: string; userId: string }) => (e.userId === 'me' ? displayName : `@${e.username}`);
    const left = UNLOCK_AT - quizzesCompleted;

    if (!unlocked) {
        return (
            <div className={styles.root}>
                <section className={styles.locked}>
                    <p className={styles.eyebrow}>League</p>
                    <h1 className={styles.heading}>{quizzesCompleted === 0 ? 'Start your League' : 'Almost there'}</h1>
                    <p className={styles.lead}>
                        {quizzesCompleted === 0
                            ? `Finish ${UNLOCK_AT} quizzes to enter the rankings.`
                            : `${left} more quiz${left === 1 ? '' : 'zes'} to enter the rankings.`}
                    </p>
                    <div className={styles.progress} role="progressbar" aria-valuemin={0} aria-valuemax={UNLOCK_AT} aria-valuenow={quizzesCompleted} aria-label="Quizzes completed">
                        <span style={{ width: `${(quizzesCompleted / UNLOCK_AT) * 100}%` }} />
                    </div>
                    <p className={styles.count}>{quizzesCompleted} of {UNLOCK_AT}</p>
                    <a className={styles.button} href="/learn?tab=quiz">
                        Start a quiz
                    </a>
                </section>
            </div>
        );
    }

    return (
        <div className={styles.root}>
            <header className={styles.header}>
                <div>
                    <p className={styles.eyebrow}>This week</p>
                    <h1 className={styles.heading}>League</h1>
                </div>
                <div className={styles.rankBox} aria-label="Your rank">
                    <span>Your rank</span>
                    <strong>{myRank}</strong>
                </div>
            </header>

            <ol className={styles.list} aria-label="Top ten players">
                {top.map((entry) => {
                    const me = entry.userId === 'me';
                    return (
                        <li key={entry.userId} className={`${styles.row} ${me ? styles.me : ''}`}>
                            <span className={`${styles.rank} ${entry.rank <= 3 ? styles.topRank : ''}`}>{entry.rank}</span>
                            <span className={styles.avatar} style={{ background: avatarColor(entry.username) }} aria-hidden="true">
                                {initialOf(entry.username)}
                            </span>
                            <span className={styles.name}>
                                {label(entry)}
                                {me && <span className={styles.youTag}>You</span>}
                            </span>
                            <span className={styles.xp}>
                                {entry.totalXp.toLocaleString()} <small>XP</small>
                            </span>
                        </li>
                    );
                })}
            </ol>

            {!inTopTen && (
                <section className={`${styles.row} ${styles.me} ${styles.outside}`} aria-label="Your position">
                    <span className={styles.rank}>{myRank}</span>
                    <span className={styles.avatar} style={{ background: avatarColor(displayName) }} aria-hidden="true">
                        {initialOf(displayName.replace('@', ''))}
                    </span>
                    <span className={styles.name}>
                        {displayName} <span className={styles.youTag}>You</span>
                    </span>
                    <span className={styles.xp}>
                        {state.xp.toLocaleString()} <small>XP</small>
                    </span>
                </section>
            )}
        </div>
    );
}
