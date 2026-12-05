/** /learn/:subject/quiz — the quiz game: progress dots, skip and 50/50 lifelines, hearts and the result screen. */
import { ArrowLeft, BookOpen, Heart, Share2, SkipForward, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import { useState } from 'react';
import { Confetti } from '@/components/learn/confetti';
import { useParams } from 'react-router';
import { questionsFor } from '@/data/questions';
import { findTopic } from '@/data/subjects';
import { usePageMeta } from '@/hooks/use-page-meta';
import { currentUser } from '@/lib/auth';
import { pctOf } from '@/lib/format';
import { loadState, recordAttempt } from '@/lib/progress';
import '@/styles/app.css';
import styles from './quiz-page.module.css';

export default function QuizPage() {
    const { subject = '' } = useParams();
    const params = new URLSearchParams(location.search);
    const topic = findTopic(params.get('topic') ?? '');
    const mode = params.get('mode') === 'past-paper' ? 'past-paper' : topic ? 'topic' : 'practice';
    const fromTab = params.get('from') === 'quiz' || mode === 'past-paper' ? 'quiz' : 'home';
    const backHref = topic ? `/learn/${subject}?from=${fromTab}` : `/learn?tab=${fromTab}`;
    const backLabel = topic ? 'Back to topics' : 'Back to Learn';
    const title = topic?.title ?? (mode === 'past-paper' ? 'Past paper' : 'Practice');

    const [round, setRound] = useState(0);
    const [questions, setQuestions] = useState(() => questionsFor(subject, 8));
    const [startHearts, setStartHearts] = useState(() => loadState().hearts);
    const [hearts, setHearts] = useState(startHearts);
    const [index, setIndex] = useState(0);
    const [selected, setSelected] = useState<(number | undefined)[]>([]);
    const [hidden, setHidden] = useState<Set<number>>(new Set());
    const [wild, setWild] = useState({ skip: 1, half: 1 });
    const [muted, setMuted] = useState(false);
    const [result, setResult] = useState<{ score: number; total: number; accuracy: number; xpEarned: number; won: boolean } | null>(null);
    const [review, setReview] = useState(false);
    const [exitWarning, setExitWarning] = useState(false);
    usePageMeta(`${title} - Quiz Gm`, 'Quiz Gm practice quiz');

    if (!currentUser()) {
        location.replace('/login');
        return null;
    }

    const q = questions[index];
    const answered = selected[index] !== undefined;

    const endGame = (answers: (number | undefined)[]) => {
        const score = questions.reduce((n, qq, i) => n + (answers[i] === qq.answer ? 1 : 0), 0);
        const accuracy = pctOf(score, questions.length);
        recordAttempt({ subject, topicId: topic?.id, title, mode, score, totalQuestions: questions.length });
        setResult({ score, total: questions.length, accuracy, xpEarned: score * 10, won: accuracy >= 60 });
    };

    const advance = (answers: (number | undefined)[], heartsLeft: number) => {
        if (heartsLeft <= 0 || index + 1 >= questions.length) return endGame(answers);
        setIndex(index + 1);
        setHidden(new Set());
    };

    const select = (idx: number) => {
        if (answered || result) return;
        const answers = [...selected];
        answers[index] = idx;
        setSelected(answers);
        const left = idx === q.answer ? hearts : hearts - 1;
        if (idx !== q.answer) setHearts(left);
        setTimeout(() => advance(answers, left), idx === q.answer ? 1000 : 1200);
    };

    const useSkip = () => {
        if (wild.skip < 1 || answered) return;
        setWild({ ...wild, skip: wild.skip - 1 });
        const answers = [...selected];
        answers[index] = q.answer; // a skip is a free pass: it counts as correct
        setSelected(answers);
        advance(answers, hearts);
    };

    const useHalf = () => {
        if (wild.half < 1 || answered) return;
        setWild({ ...wild, half: wild.half - 1 });
        const wrong = q.options
            .map((_, i) => i)
            .filter((i) => i !== q.answer)
            .sort(() => Math.random() - 0.5);
        setHidden(new Set(wrong.slice(0, 2)));
    };

    const restart = () => {
        const heartsNow = loadState().hearts;
        setStartHearts(heartsNow);
        setHearts(heartsNow);
        setQuestions(questionsFor(subject, 8));
        setRound(round + 1);
        setIndex(0);
        setSelected([]);
        setHidden(new Set());
        setWild({ skip: 1, half: 1 });
        setResult(null);
        setReview(false);
    };

    const share = async () => {
        const text = `I scored ${result?.accuracy}% on Quiz Gm (${subject})!`;
        try {
            if (navigator.share) await navigator.share({ text, url: location.origin });
            else await navigator.clipboard.writeText(`${text} ${location.origin}`);
        } catch {
            /* cancelled */
        }
    };

    const requestGoBack = () => (selected.some((a) => a !== undefined) && !result ? setExitWarning(true) : location.assign(backHref));
    const answerState = (idx: number) => (!answered ? '' : idx === q.answer ? 'correct' : idx === selected[index] ? 'wrong' : '');
    const mistakes = questions
        .map((qq, i) => ({ question: qq, index: i, selectedIndex: selected[i] }))
        .filter((m) => m.selectedIndex !== undefined && m.selectedIndex !== m.question.answer);
    const progPercent = (index / Math.max(1, questions.length - 1)) * 100;

    return (
        <div className={`${styles.root} contents`}>
            <div className={`${styles.quizGameScreen} ${styles.themeGreen}`}>
                <div className={styles.gameBgTexture} />
                <div className={styles.gameUiWrapper}>
                    <div className={styles.gameTopLeft}>
                        <button className={styles.gameBtnSquare} onClick={requestGoBack} aria-label="Back">
                            <ArrowLeft className="size-5" />
                        </button>
                    </div>
                    <div className={styles.gameTopRight}>
                        <div className={styles.gameLifelinesBox}>
                            <div className={styles.gameLifelineWrap}>
                                <button
                                    className={`${styles.gameLifelineBtn} ${wild.skip > 0 && !answered ? styles.active : ''}`}
                                    onClick={useSkip}
                                    disabled={wild.skip < 1 || answered || !!result}
                                    aria-label="Skip lifeline"
                                >
                                    <SkipForward className="size-5" />
                                </button>
                                <span className={styles.gameBadge}>x{wild.skip}</span>
                            </div>
                            <div className={styles.gameLifelineWrap}>
                                <button
                                    className={`${styles.gameLifelineBtn} ${wild.half > 0 && !answered ? styles.active : ''}`}
                                    onClick={useHalf}
                                    disabled={wild.half < 1 || answered || !!result}
                                    aria-label="50/50 lifeline"
                                >
                                    <span>50</span>
                                </button>
                                <span className={styles.gameBadge}>x{wild.half}</span>
                            </div>
                            <div className={styles.gameLifelineWrap}>
                                <span className={`${styles.gameLifelineBtn} ${styles.livesDisplay}`}>
                                    <Heart className="size-6" />
                                </span>
                                <span className={styles.gameBadge}>x{hearts}</span>
                            </div>
                        </div>
                    </div>

                    {startHearts > 0 && q && (
                        <div className={`${styles.gameMainContent} ${mode === 'past-paper' ? 'past-paper-quiz' : ''}`}>
                            <div className={styles.gameProgWrap}>
                                <div className={styles.gameProgBar}>
                                    <div className={styles.gameProgLine} style={{ ['--progress-width' as string]: `${progPercent}%` }} />
                                    {questions.map((qq, i) => (
                                        <button
                                            key={i}
                                            className={`${styles.progNode} ${selected[i] !== undefined ? (selected[i] === qq.answer ? styles.correct : styles.wrong) : ''} ${i === index ? styles.current : ''}`}
                                            disabled={i > index && selected[i] === undefined}
                                        >
                                            {i + 1}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className={styles.questionContentLayout}>
                                <div className={styles.clozeQuestionColumn}>
                                    <div className={styles.gameQBox}>
                                        <div className={styles.questionText}>{q.q}</div>
                                    </div>
                                    <div key={`${round}-${index}`} className={styles.gameAnswersGrid}>
                                        {q.options.map((option, idx) => {
                                            const st = answerState(idx);
                                            const isHidden = hidden.has(idx);
                                            return (
                                                <button
                                                    key={idx}
                                                    className={`${styles.answerBtn} ${st === 'correct' ? `${styles.correct} ${styles.shakeLeftRight}` : ''} ${st === 'wrong' || isHidden ? `${styles.wrong} ${styles.vibrate}` : ''}`}
                                                    disabled={answered || isHidden}
                                                    onClick={() => select(idx)}
                                                    aria-label={`Answer ${String.fromCharCode(65 + idx)}: ${option}`}
                                                >
                                                    <span className={styles.answerCircle} aria-hidden="true" />
                                                    <span className={styles.answerText}>{option}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className={styles.gameBottomRight}>
                        <button className={styles.gameBtnSquare} onClick={() => setMuted(!muted)} aria-label="Sound">
                            {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
                        </button>
                    </div>
                </div>

                {result?.won && <Confetti />}

                {result && (
                    <dialog open className={styles.goModal}>
                        <div className={`${styles.goModalContent} ${styles.aiResultContent}`}>
                            {review ? (
                                <>
                                    <div className={styles.aiResultHeading}>
                                        <div>
                                            <span className={styles.aiResultKicker}>REVIEW MISTAKES</span>
                                            <h2 className={styles.aiResultTitle}>Learn from this round</h2>
                                        </div>
                                        <button
                                            className={styles.aiResultClose}
                                            type="button"
                                            aria-label="Back to result summary"
                                            onClick={() => setReview(false)}
                                        >
                                            <X className="size-5" />
                                        </button>
                                    </div>
                                    <p className={styles.aiResultReviewIntro}>Here are the questions that need another look.</p>
                                    <div className={styles.aiMistakeList}>
                                        {mistakes.length ? (
                                            mistakes.map((m) => (
                                                <article key={m.index} className={styles.aiMistakeItem}>
                                                    <div className={styles.aiMistakeNumber}>{m.index + 1}</div>
                                                    <div className={styles.aiMistakeBody}>
                                                        <p className={styles.aiMistakeQuestion}>{m.question.q}</p>
                                                        <div className={`${styles.aiAnswerRow} ${styles.aiAnswerWrong}`}>
                                                            <span>Your answer</span>
                                                            <strong>
                                                                {String.fromCharCode(65 + m.selectedIndex!)}.{' '}
                                                                {m.question.options[m.selectedIndex!]}
                                                            </strong>
                                                        </div>
                                                        <div className={`${styles.aiAnswerRow} ${styles.aiAnswerCorrect}`}>
                                                            <span>Correct answer</span>
                                                            <strong>
                                                                {String.fromCharCode(65 + m.question.answer)}.{' '}
                                                                {m.question.options[m.question.answer]}
                                                            </strong>
                                                        </div>
                                                    </div>
                                                </article>
                                            ))
                                        ) : (
                                            <div className={styles.aiNoMistakes}>
                                                <Trophy className="size-8" />
                                                <strong>No incorrect answers to review.</strong>
                                                <span>That was a clean round.</span>
                                            </div>
                                        )}
                                    </div>
                                    <button className={styles.aiResultSecondary} type="button" onClick={() => setReview(false)}>
                                        Back to summary
                                    </button>
                                </>
                            ) : (
                                <>
                                    <div className={styles.aiResultHeading}>
                                        <div>
                                            <span className={styles.aiResultKicker}>QUIZ COMPLETE</span>
                                            <h2 className={styles.aiResultTitle}>{result.won ? 'Nice work' : 'Keep going'}</h2>
                                            <p className={styles.aiResultTopic}>
                                                {subject.charAt(0).toUpperCase() + subject.slice(1)}
                                                {mode === 'past-paper'
                                                    ? ' · Past paper'
                                                    : topic
                                                      ? ` · ${topic.title}`
                                                      : ' practice session'}
                                            </p>
                                        </div>
                                        <Trophy className={`${styles.aiResultTrophy}${result.won ? '' : styles.aiResultTrophyMuted}`} />
                                    </div>
                                    <div className={styles.aiScoreLayout}>
                                        <div
                                            className={styles.aiScoreRing}
                                            style={{ ['--score' as string]: `${result.accuracy}%` }}
                                            role="img"
                                            aria-label={`Score ${result.accuracy} percent`}
                                        >
                                            <div className={styles.aiScoreRingInner}>
                                                <strong>{result.accuracy}%</strong>
                                                <span>score</span>
                                            </div>
                                        </div>
                                        <div className={styles.aiScoreCopy}>
                                            <strong>
                                                {result.score} of {result.total} correct
                                            </strong>
                                            <span>
                                                {result.won
                                                    ? 'Your answers are saved and ready to review.'
                                                    : 'Your answers are saved. Every mistake is a clue.'}
                                            </span>
                                        </div>
                                    </div>
                                    <div className={styles.aiResultStats} aria-label="Quiz performance">
                                        <div>
                                            <strong>{result.score}</strong>
                                            <span>Correct</span>
                                        </div>
                                        <div>
                                            <strong>{mistakes.length}</strong>
                                            <span>To review</span>
                                        </div>
                                        <div>
                                            <strong>{result.xpEarned}</strong>
                                            <span>XP earned</span>
                                        </div>
                                    </div>
                                    <div className={styles.aiResultActions}>
                                        <button className={styles.aiResultPrimary} type="button" onClick={() => setReview(true)}>
                                            <BookOpen className="size-5" /> Review mistakes
                                        </button>
                                        <button className={styles.aiResultSecondary} type="button" onClick={restart}>
                                            Play again
                                        </button>
                                        <div className={styles.aiResultUtilityActions}>
                                            <button className={styles.aiResultUtilityButton} type="button" onClick={share}>
                                                <Share2 className="size-4" /> <span>Share result</span>
                                            </button>
                                            <button
                                                className={styles.aiResultUtilityButton}
                                                type="button"
                                                onClick={() => location.assign(backHref)}
                                            >
                                                <ArrowLeft className="size-4" /> <span>{backLabel}</span>
                                            </button>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </dialog>
                )}

                {exitWarning && (
                    <div className={styles.outOfHeartsScreen} role="presentation">
                        <div className={styles.oohCard} role="alertdialog" aria-modal="true">
                            <Heart className="size-10 text-[#ff3e00]" fill="#ff3e00" />
                            <h2>Leave this quiz?</h2>
                            <p>Your progress in this quiz will be lost.</p>
                            <p className={styles.oohSub}>
                                Wrong answers you already made have used hearts. Hearts refill one at a time every 30 minutes.
                            </p>
                            <button className={`${styles.btn3d} ${styles.btnBlue}`} onClick={() => setExitWarning(false)}>
                                Continue Quiz
                            </button>
                            <button className={styles.oohBack} onClick={() => location.assign(backHref)}>
                                Exit Quiz
                            </button>
                        </div>
                    </div>
                )}

                {startHearts <= 0 && !result && (
                    <div className={styles.outOfHeartsScreen}>
                        <div className={styles.oohCard}>
                            <Heart className="size-10 text-[#ff3e00]" fill="#ff3e00" />
                            <h2>You're out of hearts!</h2>
                            <p>Hearts are refilling...</p>
                            <p className={styles.oohSub}>
                                Wait for a refill (1 heart every 30 min) or go Pro for unlimited hearts. In this demo you can refill from
                                the Home tab.
                            </p>
                            <a className={`${styles.btn3d} ${styles.btnBlue}`} href="/learn">
                                Refill on Home
                            </a>
                            <button className={styles.oohBack} onClick={() => location.assign(backHref)}>
                                <ArrowLeft className="size-4" /> {backLabel}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
