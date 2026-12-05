import { Scope } from '@/components/learn/section-scope';
import { avatarColor, initialOf } from '@/lib/format';
import { leaderboard } from '@/lib/league';
import { type LearnState } from '@/lib/progress';

export function LeagueTab({ state, displayName }: { state: LearnState; displayName: string }) {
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
                            <div className="league-first-quiz-art" aria-hidden="true">
                                <img className="league-first-quiz-illustration" src="/images/league-first-quiz-welcome.png" alt="" />
                            </div>
                            <p className="league-eyebrow">YOUR FIRST STEP</p>
                            <h1>Start your League story</h1>
                            <p className="league-first-quiz-copy">Take your first quiz and watch your name rise from the very beginning.</p>
                            <a className="league-first-quiz-cta" href="/learn?tab=quiz">
                                Take your first quiz <span aria-hidden="true">→</span>
                            </a>
                            <span className="league-first-quiz-progress">0 / 5 quizzes to unlock rankings</span>
                        </div>
                    ) : (
                        <div className="league-modern-state league-modern-locked">
                            <span className="league-state-mark">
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
                                    <article
                                        key={entry.userId}
                                        className={`podium-player ${rankClass(entry.rank)} ${entry.userId === 'me' ? 'is-me' : ''}`}
                                    >
                                        <div className="podium-rank">{entry.rank}</div>
                                        <div className="podium-avatar" style={{ background: avatarColor(entry.username) }}>
                                            <span aria-hidden="true">{initialOf(entry.username)}</span>
                                        </div>
                                        <img
                                            className="podium-medal"
                                            src={`/images/league-medal-${entry.rank === 1 ? 'gold' : entry.rank === 2 ? 'silver' : 'bronze'}.png`}
                                            alt={`Place ${entry.rank}`}
                                        />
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
                                            <div className="league-list-avatar" style={{ background: avatarColor(entry.username) }}>
                                                <span aria-hidden="true">{initialOf(entry.username)}</span>
                                            </div>
                                            <span className="league-list-name">{label(entry)}</span>
                                            <strong className="league-list-xp">
                                                {entry.totalXp.toLocaleString()} <small>XP</small>
                                            </strong>
                                        </li>
                                    ))}
                                </ol>
                            </section>
                        )}
                        {!inTopTen && (
                            <section className="league-you" aria-label="Your rank">
                                <span className="league-list-rank">{myRank}</span>
                                <div className="league-list-avatar" style={{ background: avatarColor(displayName) }}>
                                    <span aria-hidden="true">{initialOf(displayName.replace('@', ''))}</span>
                                </div>
                                <span className="league-list-name">You</span>
                                <strong className="league-list-xp">
                                    {state.xp.toLocaleString()} <small>XP</small>
                                </strong>
                            </section>
                        )}
                    </>
                )}
            </div>
        </Scope>
    );
}
