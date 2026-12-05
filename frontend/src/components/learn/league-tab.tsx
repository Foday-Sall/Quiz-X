import { useEffect } from 'react';
import { currentUser } from '@/lib/auth';
import { avatarColor, initialOf } from '@/lib/format';
import { leaderboard } from '@/lib/league';
import { type LearnState } from '@/lib/progress';
import styles from './league-tab.module.css';

export function LeagueTab({ state, displayName }: { state: LearnState; displayName: string }) {
    const quizzesCompleted = state.attempts.length;
    const unlocked = quizzesCompleted >= 5;
    const { top, myRank } = leaderboard(state);

    // Like the original, play the win sound when your rank has gone up since you last looked.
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
    const topThree = top.slice(0, 3);
    const remaining = top.slice(3, 10);
    const inTopTen = top.some((e) => e.userId === 'me');
    const label = (e: { username: string; userId: string }) => (e.userId === 'me' ? displayName : `@${e.username}`);
    const rankClass = (r: number) => (r === 1 ? styles.isFirst : r === 2 ? styles.isSecond : r === 3 ? styles.isThird : '');

    return (
        <div className={`${styles.root} contents`}>
            <div className={styles.leagueModern}>
                {!unlocked ? (
                    quizzesCompleted === 0 ? (
                        <div className={styles.leagueFirstQuiz}>
                            <div className={styles.leagueFirstQuizArt} aria-hidden="true">
                                <img className={styles.leagueFirstQuizIllustration} src="/images/league-first-quiz-welcome.png" alt="" />
                            </div>
                            <p className={styles.leagueEyebrow}>YOUR FIRST STEP</p>
                            <h1>Start your League story</h1>
                            <p className={styles.leagueFirstQuizCopy}>
                                Take your first quiz and watch your name rise from the very beginning.
                            </p>
                            <a className={styles.leagueFirstQuizCta} href="/learn?tab=quiz">
                                Take your first quiz <span aria-hidden="true">→</span>
                            </a>
                            <span className={styles.leagueFirstQuizProgress}>0 / 5 quizzes to unlock rankings</span>
                        </div>
                    ) : (
                        <div className={`${styles.leagueModernState} league-modern-locked`}>
                            <span className={styles.leagueStateMark}>
                                {quizzesCompleted}
                                <small>/5</small>
                            </span>
                            <h2>Unlock your League</h2>
                            <p>
                                {5 - quizzesCompleted} more quiz{5 - quizzesCompleted === 1 ? '' : 'zes'} to enter the rankings.
                            </p>
                            <a href="/learn?tab=quiz">
                                Start a quiz <span aria-hidden="true">→</span>
                            </a>
                        </div>
                    )
                ) : (
                    <>
                        <header className={styles.leagueModernHeader}>
                            <div>
                                <p className={styles.leagueEyebrow}>TOP 10</p>
                                <h1>League</h1>
                            </div>
                            <div className={styles.leagueHeaderStat} aria-label="Your rank">
                                <span>YOUR RANK</span>
                                <strong>#{myRank}</strong>
                            </div>
                        </header>
                        <section className={styles.podium} aria-label="Top three students">
                            {[topThree[1], topThree[0], topThree[2]].map((entry) =>
                                entry ? (
                                    <article
                                        key={entry.userId}
                                        className={`${styles.podiumPlayer} ${rankClass(entry.rank)} ${entry.userId === 'me' ? styles.isMe : ''}`}
                                    >
                                        <div className={styles.podiumRank}>{entry.rank}</div>
                                        <div className={styles.podiumAvatar} style={{ background: avatarColor(entry.username) }}>
                                            <span aria-hidden="true">{initialOf(entry.username)}</span>
                                        </div>
                                        <img
                                            className={styles.podiumMedal}
                                            src={`/images/league-medal-${entry.rank === 1 ? 'gold' : entry.rank === 2 ? 'silver' : 'bronze'}.png`}
                                            alt={`Place ${entry.rank}`}
                                        />
                                        <strong>{label(entry)}</strong>
                                        <span>{entry.totalXp.toLocaleString()} XP</span>
                                        <div className={styles.podiumBlock} aria-hidden="true" />
                                    </article>
                                ) : null,
                            )}
                        </section>
                        {remaining.length > 0 && (
                            <section className={styles.leagueListCard} aria-label="Ranks four to ten">
                                <div className={styles.leagueListTopline}>
                                    <span>RANKS 4—{remaining[remaining.length - 1].rank}</span>
                                    <span>{remaining.length} PLAYERS</span>
                                </div>
                                <ol className={styles.leagueList} start={4}>
                                    {remaining.map((entry) => (
                                        <li key={entry.userId} className={entry.userId === 'me' ? styles.isMe : ''}>
                                            <span className={styles.leagueListRank}>{entry.rank}</span>
                                            <div className={styles.leagueListAvatar} style={{ background: avatarColor(entry.username) }}>
                                                <span aria-hidden="true">{initialOf(entry.username)}</span>
                                            </div>
                                            <span className={styles.leagueListName}>{label(entry)}</span>
                                            <strong className={styles.leagueListXp}>
                                                {entry.totalXp.toLocaleString()} <small>XP</small>
                                            </strong>
                                        </li>
                                    ))}
                                </ol>
                            </section>
                        )}
                        {!inTopTen && (
                            <section className={styles.leagueYou} aria-label="Your rank">
                                <span className={styles.leagueListRank}>{myRank}</span>
                                <div className={styles.leagueListAvatar} style={{ background: avatarColor(displayName) }}>
                                    <span aria-hidden="true">{initialOf(displayName.replace('@', ''))}</span>
                                </div>
                                <span className={styles.leagueListName}>You</span>
                                <strong className={styles.leagueListXp}>
                                    {state.xp.toLocaleString()} <small>XP</small>
                                </strong>
                            </section>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
