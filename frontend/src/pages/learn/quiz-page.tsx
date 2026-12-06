/**
 * /learn/:subject/quiz — the quiz game.
 *
 * Rules: starting a quiz uses one heart and every wrong answer uses another; at 0 hearts the
 * quiz ends. Two skip and two 50/50 lifelines per quiz. Three, six and ten correct answers in
 * a row show a badge toast with a streak sound. Passing (60%+) plays the win sound with confetti,
 * and the first quiz of a new day shows the day-streak screen. Leaving mid-quiz keeps your
 * progress, which is restored next time you open the same quiz.
 */
import { ArrowLeft, BookOpen, Heart, SkipForward, Star, Volume2, VolumeX } from 'lucide-react';
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { Confetti } from '@/components/learn/confetti';
import { ExitQuizDialog } from '@/components/learn/exit-quiz-dialog';
import { OutOfHearts } from '@/components/learn/out-of-hearts';
import { PassageReader } from '@/components/learn/passage-reader';
import { QuestionDiagram } from '@/components/learn/question-diagram';
import { StreakScreen } from '@/components/learn/streak-screen';
import { type Question, questionsFor } from '@/data/questions';
import { findTopic } from '@/data/subjects';
import { usePageMeta } from '@/hooks/use-page-meta';
import { currentUser } from '@/lib/auth';
import { capitalize, optionLetter, pctOf } from '@/lib/format';
import { renderMathText } from '@/lib/math';
import { readPaperCache } from '@/lib/papers';
import { loadState, nextHeartInSeconds, recordAttempt, spendHeart, XP_PER_CORRECT } from '@/lib/progress';
import { getDisplayQuestion, hasLongQuestionContent, renderQuestionText } from '@/lib/question-display';
import {
    type Answers,
    awardBadge,
    draftKey,
    findMistakes,
    freshLifelines,
    paperRound,
    PASS_PERCENT,
    QUESTION_COUNT,
    saveDraft,
    startOrResume,
    STREAK_MILESTONES,
} from '@/lib/quiz-session';
import { shuffle } from '@/lib/shuffle';
import { isMuted, playSound, preloadSounds, setMuted } from '@/lib/sounds';
import '@/styles/app.css';
import '@/styles/quiz-player.css';
import styles from './quiz-page.module.css';
import { QuizResultDialog, type QuizResult } from './quiz-result-dialog';

const PROG_PAGE_SIZE = 10;
const CORRECT_ANSWER = `${styles.correct} ${styles.shakeLeftRight} shake-left-right correct`;
const WRONG_ANSWER = `${styles.wrong} ${styles.vibrate} vibrate wrong`;

interface Engagement {
    title: string;
    run: number;
}

function readerButton(passage?: string, directions?: string) {
    if (passage && directions) return { title: 'Read passage and instructions', text: 'Read' };
    if (passage) return { title: 'Read passage', text: 'Read passage' };
    if (directions) return { title: 'Read instructions', text: 'Read instructions' };
    return null;
}

interface LifelineProps {
    label: string;
    count: number;
    usable: boolean;
    onClick: () => void;
    children: ReactNode;
}

function Lifeline({ label, count, usable, onClick, children }: LifelineProps) {
    return (
        <div className={styles.gameLifelineWrap}>
            <button
                className={`${styles.gameLifelineBtn} ${usable ? styles.active : ''}`}
                onClick={onClick}
                disabled={!usable}
                aria-label={label}
            >
                {children}
            </button>
            <span className={styles.gameBadge}>x{count}</span>
        </div>
    );
}

export default function QuizPage() {
    const { subject = '' } = useParams();
    const params = new URLSearchParams(location.search);
    const topic = findTopic(params.get('topic') ?? '');
    const isPastPaper = params.get('mode') === 'past-paper';
    const mode = isPastPaper ? 'past-paper' : topic ? 'topic' : 'practice';

    const paperId = params.get('paper') ?? '';
    const paperCache = isPastPaper && paperId ? readPaperCache(paperId) : null;
    const paperTotal = paperCache?.questions.length ?? 0;
    const roundSize = Number(params.get('count')) || 0;
    const roundStart = Math.max(1, Number(params.get('start')) || 1);
    const roundEnd = roundSize > 0 ? Math.min(roundStart + roundSize - 1, paperTotal) : paperTotal;
    const isRound = paperCache !== null && (roundStart > 1 || (roundSize > 0 && roundSize < paperTotal));
    const roundTag = isRound ? `-q${roundStart}-n${roundSize}` : '';
    const roundLabel = isRound ? ` · Q${roundStart}–${roundEnd}` : '';

    const fromTab = params.get('from') === 'quiz' || isPastPaper ? 'quiz' : 'home';
    const backHref = topic ? `/learn/${subject}?from=${fromTab}` : `/learn?tab=${fromTab}`;
    const backLabel = topic ? 'Back to topics' : 'Back to Learn';
    const pastPaperTitle = paperCache ? `Past paper ${paperCache.year}${roundLabel}` : 'Past paper';
    const title = topic?.title ?? (isPastPaper ? pastPaperTitle : 'Practice');
    const key = draftKey(subject, topic?.id ?? (paperCache ? `paper-${paperId}${roundTag}` : mode));
    usePageMeta(`${title} - Quiz Gm`, 'Quiz Gm practice quiz');

    const [start] = useState(() =>
        startOrResume(key, subject, paperCache ? paperRound(paperCache.questions, roundStart, roundSize) : null),
    );
    const draft = 'draft' in start ? start.draft : undefined;
    const empty = start.status === 'empty';

    const [questions, setQuestions] = useState<Question[]>(draft?.questions ?? []);
    const [index, setIndex] = useState(draft?.index ?? 0);
    const [selected, setSelected] = useState<Answers>(draft?.selected ?? []);
    const [hearts, setHearts] = useState(draft?.hearts ?? 0);
    const [wild, setWild] = useState(draft?.wild ?? freshLifelines());
    const [hidden, setHidden] = useState<Set<number>>(new Set());
    const [outOfHearts, setOutOfHearts] = useState(start.status === 'out-of-hearts');
    const [resumeNotice, setResumeNotice] = useState(start.status === 'resumed');
    const [muted, setMutedState] = useState(isMuted);
    const [streakRun, setStreakRun] = useState(0);
    const [engagement, setEngagement] = useState<Engagement | null>(null);
    const [result, setResult] = useState<QuizResult | null>(null);
    const [showStreak, setShowStreak] = useState(false);
    const [streakValue, setStreakValue] = useState(0);
    const [confetti, setConfetti] = useState(false);
    const [exitWarning, setExitWarning] = useState(false);
    const [shareToast, setShareToast] = useState(false);
    const [showPassage, setShowPassage] = useState(false);
    const [showInstructions, setShowInstructions] = useState(false);
    const [scrollDismissedFor, setScrollDismissedFor] = useState<number | null>(null);
    const screenRef = useRef<HTMLDivElement>(null);
    const [countdown, setCountdown] = useState(() => nextHeartInSeconds(loadState()));
    const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

    const later = (fn: () => void, ms: number) => {
        timers.current.push(setTimeout(fn, ms));
    };

    useEffect(() => {
        preloadSounds();
        const pending = timers.current;
        return () => pending.forEach(clearTimeout);
    }, []);

    useEffect(() => {
        if (result || outOfHearts || !questions.length) return;
        saveDraft(key, { questions, index, selected, hearts, wild, savedAt: Date.now() });
    }, [key, questions, index, selected, hearts, wild, result, outOfHearts]);

    useEffect(() => {
        if (!outOfHearts) return;
        const id = setInterval(() => setCountdown(nextHeartInSeconds(loadState())), 1000);
        return () => clearInterval(id);
    }, [outOfHearts]);

    if (!currentUser()) return null;

    const q = questions[index];
    const answered = selected[index] !== undefined;
    const gameOver = result !== null;

    const endGame = (answers: Answers) => {
        const score = questions.filter((question, i) => answers[i] === question.answer).length;
        const accuracy = pctOf(score, questions.length);
        const passed = accuracy >= PASS_PERCENT;
        const saved = recordAttempt({ subject, topicId: topic?.id, title, mode, score, totalQuestions: questions.length });
        localStorage.removeItem(key);
        setResult({ score, total: questions.length, accuracy, xpEarned: score * XP_PER_CORRECT, passed });
        setStreakValue(saved.state.streak);
        if (saved.streakIncreased) setShowStreak(true);
        if (passed) {
            playSound('win', 0.4);
            setConfetti(true);
            later(() => setConfetti(false), 4000);
        }
    };

    const goNext = (answers: Answers, delay: number) => {
        later(() => {
            if (index + 1 >= questions.length) return endGame(answers);
            setIndex(index + 1);
            setHidden(new Set());
        }, delay);
    };

    const celebrate = (run: number) => {
        const { sound, volume, titles } = STREAK_MILESTONES[run];
        awardBadge(`streak-${run}`);
        setEngagement({ title: titles[Math.floor(Math.random() * titles.length)], run });
        later(() => setEngagement(null), 3200);
        // The correct-answer sound plays first; the streak sound is layered on top.
        later(() => playSound(sound, volume, 0.96 + Math.random() * 0.08), 140);
    };

    const select = (choice: number) => {
        if (answered || gameOver) return;
        const answers = [...selected];
        answers[index] = choice;
        setSelected(answers);

        if (choice === q.answer) {
            const run = streakRun + 1;
            setStreakRun(run);
            playSound('correct');
            if (run in STREAK_MILESTONES) celebrate(run);
            goNext(answers, 1000);
            return;
        }

        setStreakRun(0);
        const left = spendHeart();
        setHearts(left);
        playSound('wrong');
        if (left <= 0) later(() => endGame(answers), 1200);
        else goNext(answers, 1200);
    };

    const skipQuestion = () => {
        if (wild.skip < 1 || answered || gameOver) return;
        setWild({ ...wild, skip: wild.skip - 1 });
        playSound('correct');
        const answers = [...selected];
        answers[index] = q.answer;
        setSelected(answers);
        goNext(answers, 1000);
    };

    const halveOptions = () => {
        if (wild.half < 1 || answered || gameOver) return;
        setWild({ ...wild, half: wild.half - 1 });
        playSound('pop');
        const wrong = q.options.map((_, i) => i).filter((i) => i !== q.answer && !hidden.has(i));
        setHidden(new Set([...hidden, ...shuffle(wrong).slice(0, 2)]));
    };

    const restart = () => {
        if (loadState().hearts <= 0) {
            setResult(null);
            setCountdown(nextHeartInSeconds(loadState()));
            setOutOfHearts(true);
            return;
        }
        const next = paperCache ? paperRound(paperCache.questions, roundStart, roundSize) : questionsFor(subject, QUESTION_COUNT);
        if (!next.length) return;
        setQuestions(next);
        setHearts(spendHeart());
        setIndex(0);
        setSelected([]);
        setHidden(new Set());
        setWild(freshLifelines());
        setStreakRun(0);
        setEngagement(null);
        setResult(null);
    };

    const toggleSound = () => {
        setMuted(!muted);
        setMutedState(!muted);
    };

    const share = async () => {
        const score = result ? `${result.score}/${result.total} (${result.accuracy}%)` : 'a great';
        const text = `I scored ${score} on ${capitalize(subject)} Quiz on Quiz GM! Can you beat me?`;
        try {
            if (navigator.share) {
                await navigator.share({ title: 'My Quiz GM result', text, url: location.href });
            } else {
                await navigator.clipboard.writeText(`${text} Play here: ${location.href}`);
                setShareToast(true);
                later(() => setShareToast(false), 2500);
            }
        } catch {
            // The share sheet was dismissed.
        }
    };

    const goBack = () => location.replace(backHref);
    const requestGoBack = () => (gameOver || outOfHearts ? goBack() : setExitWarning(true));

    const answerClass = (choice: number) => {
        if (hidden.has(choice)) return WRONG_ANSWER;
        if (!answered) return '';
        if (choice === q.answer) return CORRECT_ANSWER;
        return choice === selected[index] ? WRONG_ANSWER : '';
    };

    const pageStart = Math.floor(index / PROG_PAGE_SIZE) * PROG_PAGE_SIZE;
    const pageEnd = Math.min(pageStart + PROG_PAGE_SIZE, questions.length);
    const progPercent = pageEnd > pageStart ? Math.round(((index - pageStart + 1) / (pageEnd - pageStart)) * 100) : 0;

    const display = getDisplayQuestion(q ?? null);
    const reader = readerButton(display.passage, display.fullDirections);
    const showScrollHint =
        Boolean(q) && hasLongQuestionContent(display.text, q?.options ?? [], Boolean(q?.imageUrl)) && scrollDismissedFor !== index;

    const onScreenScroll = () => {
        if ((screenRef.current?.scrollTop ?? 0) > 18 && scrollDismissedFor !== index) setScrollDismissedFor(index);
    };

    return (
        <div className={`${styles.root} contents`}>
            <div
                ref={screenRef}
                onScroll={onScreenScroll}
                className={`${styles.quizGameScreen} ${styles.themeGreen} quiz-game-screen theme-green`}
            >
                <div className={styles.gameBgTexture} />
                <div className={styles.gameUiWrapper}>
                    <div className={styles.gameTopLeft}>
                        <button className={styles.gameBtnSquare} onClick={requestGoBack} aria-label="Back">
                            <ArrowLeft className="size-5" />
                        </button>
                    </div>
                    <div className={styles.gameTopRight}>
                        <div className={styles.gameLifelinesBox}>
                            <Lifeline label="Skip lifeline" count={wild.skip} usable={wild.skip > 0 && !answered && !gameOver} onClick={skipQuestion}>
                                <SkipForward className="size-5" />
                            </Lifeline>
                            <Lifeline label="50/50 lifeline" count={wild.half} usable={wild.half > 0 && !answered && !gameOver} onClick={halveOptions}>
                                <span>50</span>
                            </Lifeline>
                            <div className={styles.gameLifelineWrap}>
                                <span className={`${styles.gameLifelineBtn} ${styles.livesDisplay}`}>
                                    <Heart className="size-6" />
                                </span>
                                <span className={styles.gameBadge}>x{hearts}</span>
                            </div>
                        </div>
                    </div>

                    {!outOfHearts && q && (
                        <>
                            {resumeNotice && (
                                <div className={styles.resumeNotice} role="status" aria-live="polite">
                                    <div>
                                        <strong>Progress restored</strong>
                                        <span>Continue where you left off. Your quiz is still in progress.</span>
                                    </div>
                                    <button type="button" aria-label="Dismiss progress restored message" onClick={() => setResumeNotice(false)}>
                                        Got it
                                    </button>
                                </div>
                            )}
                            <div className={styles.gameMainContent}>
                                <div className={styles.gameProgWrap}>
                                    {(questions.length > PROG_PAGE_SIZE || reader) && (
                                        <div className={`${styles.gameProgHeader} game-prog-header`}>
                                            {questions.length > PROG_PAGE_SIZE && (
                                                <div className={styles.gameProgRangeLabel}>
                                                    Questions {pageStart + 1}–{pageEnd} of {questions.length}
                                                </div>
                                            )}
                                            {reader && (
                                                <button
                                                    className="question-reader-button"
                                                    type="button"
                                                    aria-label={reader.title}
                                                    title={reader.title}
                                                    onClick={() => (display.passage ? setShowPassage(true) : setShowInstructions(true))}
                                                >
                                                    <BookOpen size={15} strokeWidth={2.4} aria-hidden="true" />
                                                    <span className="reader-button-label">{reader.text}</span>
                                                </button>
                                            )}
                                        </div>
                                    )}
                                    <div className={styles.gameProgBar}>
                                        <div className={styles.gameProgLine} style={{ '--progress-width': `${progPercent}%` } as CSSProperties} />
                                        {questions.slice(pageStart, pageEnd).map((question, offset) => {
                                            const i = pageStart + offset;
                                            const state = selected[i] === undefined ? '' : selected[i] === question.answer ? styles.correct : styles.wrong;
                                            return (
                                                <button
                                                    key={i}
                                                    className={`${styles.progNode} ${state} ${i === index ? styles.current : ''}`}
                                                    disabled={i > index && selected[i] === undefined}
                                                >
                                                    {i + 1}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                                {showScrollHint && (
                                    <div className="scroll-hint" role="status" aria-live="polite">
                                        <span>Scroll for more</span>
                                        <span className="scroll-hint-arrow" aria-hidden="true">
                                            ↓
                                        </span>
                                    </div>
                                )}
                                <div
                                    className={`${styles.questionContentLayout} question-content-layout${display.passage ? ' cloze-question-layout' : ''}`}
                                >
                                    {display.passage && (
                                        <div className="cloze-desktop-passage" aria-label="Reading passage">
                                            <div className="cloze-panel-heading">
                                                <span>Reading passage</span>
                                                <strong>Gap {display.gapNumber}</strong>
                                            </div>
                                            <div
                                                className="cloze-desktop-passage-text"
                                                dangerouslySetInnerHTML={{ __html: renderMathText(display.passage) }}
                                            />
                                        </div>
                                    )}
                                    <div className={`${styles.clozeQuestionColumn} cloze-question-column`}>
                                        <div className={`${styles.gameQBox} game-q-box`}>
                                            {q.imageUrl && <QuestionDiagram imageUrl={q.imageUrl} questionNumber={q.questionNumber} />}
                                            {display.gapNumber && <div className="cloze-gap-label">Gap {display.gapNumber}</div>}
                                            <div
                                                className={styles.questionText}
                                                dangerouslySetInnerHTML={{ __html: renderQuestionText(display.text) }}
                                            />
                                        </div>
                                        <div key={`${questions[0]?.q}-${index}`} className={`${styles.gameAnswersGrid} game-answers-grid`}>
                                            {q.options.map((option, choice) => (
                                                <button
                                                    key={choice}
                                                    className={`${styles.answerBtn} answer-btn ${answerClass(choice)}`}
                                                    disabled={answered || hidden.has(choice)}
                                                    onClick={() => select(choice)}
                                                    aria-label={`Answer ${optionLetter(choice)}: ${option}`}
                                                >
                                                    <span className={styles.answerCircle} aria-hidden="true" />
                                                    <span
                                                        className={`${styles.answerText} answer-text`}
                                                        dangerouslySetInnerHTML={{ __html: renderMathText(option) }}
                                                    />
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}

                    <div className={styles.gameBottomRight}>
                        <button className={styles.gameBtnSquare} onClick={toggleSound} aria-label="Sound">
                            {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
                        </button>
                    </div>
                </div>

                {confetti && <Confetti />}

                {result && !showStreak && (
                    <QuizResultDialog
                        result={result}
                        mistakes={findMistakes(questions, selected)}
                        subject={subject}
                        isPastPaper={isPastPaper}
                        backLabel={backLabel}
                        onRestart={restart}
                        onShare={share}
                        onBack={goBack}
                    />
                )}

                {exitWarning && <ExitQuizDialog onStay={() => setExitWarning(false)} onExit={goBack} />}

                {engagement && (
                    <div className={`${styles.engagementToast} ${styles.engagementMaster}`} role="status" aria-live="polite">
                        <div className={styles.engagementBadge} aria-hidden="true">
                            <Star size={18} fill="currentColor" />
                        </div>
                        <div className={styles.engagementCopy}>
                            <strong>{engagement.title}</strong>
                            <span>{engagement.run} correct answers in a row.</span>
                            <small>Badge earned: {engagement.run} correct run</small>
                        </div>
                    </div>
                )}

                {showStreak && <StreakScreen streak={streakValue} onNext={() => setShowStreak(false)} />}

                {shareToast && <div className={styles.shareToast}>Link copied!</div>}

                {showPassage && display.passage && (
                    <PassageReader
                        kind="passage"
                        gapNumber={display.gapNumber}
                        passage={display.passage}
                        instructions={display.fullDirections}
                        onClose={() => setShowPassage(false)}
                    />
                )}

                {showInstructions && display.fullDirections && (
                    <PassageReader kind="instructions" instructions={display.fullDirections} onClose={() => setShowInstructions(false)} />
                )}

                {empty && (
                    <div className={styles.outOfHeartsScreen}>
                        <div className={styles.oohCard}>
                            <BookOpen className="size-10 text-[#4d80ff]" />
                            <h2>No questions yet</h2>
                            <p className={styles.oohSub}>Questions for this subject are coming soon.</p>
                            <button className={styles.oohBack} onClick={goBack}>
                                <ArrowLeft className="size-4" /> {backLabel}
                            </button>
                        </div>
                    </div>
                )}

                {outOfHearts && (
                    <OutOfHearts
                        countdown={countdown}
                        hearts={Math.max(0, hearts)}
                        backLabel={backLabel}
                        onBack={goBack}
                        onPlay={() => window.location.reload()}
                    />
                )}
            </div>
        </div>
    );
}
