/**
 * /learn/:subject/quiz — the quiz game.
 *
 * Rules: starting a quiz uses one heart and every wrong answer uses another; at 0 hearts the
 * quiz ends. Two skip and two 50/50 lifelines per quiz. Three, six and ten correct answers in
 * a row show a badge toast with a streak sound. Passing (60%+) plays the win sound with confetti,
 * and the first quiz of a new day shows the day-streak screen. Leaving mid-quiz keeps your
 * progress, which is restored next time you open the same quiz.
 */
import { ArrowLeft, BookOpen, Heart, Share2, SkipForward, Star, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { Confetti } from '@/components/learn/confetti';
import { ExitQuizDialog } from '@/components/learn/exit-quiz-dialog';
import { HeartBuddy, moodForScore } from '@/components/learn/heart-buddy';
import { OutOfHearts } from '@/components/learn/out-of-hearts';
import { QuestionDiagram } from '@/components/learn/question-diagram';
import { PassageReader } from '@/components/learn/passage-reader';
import { StreakScreen } from '@/components/learn/streak-screen';
import { type Question, questionsFor } from '@/data/questions';
import { findTopic } from '@/data/subjects';
import { usePageMeta } from '@/hooks/use-page-meta';
import { currentUser } from '@/lib/auth';
import { pctOf } from '@/lib/format';
import { getDisplayQuestion, hasLongQuestionContent, renderQuestionText } from '@/lib/question-display';
import { renderMathText } from '@/lib/math';
import { loadState, nextHeartInSeconds, recordAttempt, spendHeart } from '@/lib/progress';
import { readPaperCache } from '@/lib/papers';
import { isMuted, playSound, preloadSounds, setMuted } from '@/lib/sounds';
import '@/styles/app.css';
import '@/styles/quiz-player.css';
import styles from './quiz-page.module.css';

const QUESTION_COUNT = 8;
const PASS_PERCENT = 60;
const PROG_PAGE_SIZE = 10;
const BADGES_KEY = 'quizgm-earned-badges';

type Answers = (number | undefined)[];

interface Draft {
    questions: Question[];
    index: number;
    selected: Answers;
    hearts: number;
    wild: { skip: number; half: number };
    savedAt: number;
}

interface Result {
    score: number;
    total: number;
    accuracy: number;
    xpEarned: number;
    passed: boolean;
}

interface Engagement {
    title: string;
    message: string;
    badge: string;
}

const draftKey = (subject: string, quizId: string) => `qx-quiz-draft:${currentUser()?.email ?? 'guest'}:${subject}:${quizId}`;

function readDraft(key: string): Draft | null {
    try {
        return JSON.parse(localStorage.getItem(key) ?? 'null') as Draft | null;
    } catch {
        return null;
    }
}

function streakTitle(streak: number) {
    const titles =
        streak === 3
            ? ['Master streak!', 'Nice run!', 'Three in a row!']
            : streak === 6
              ? ['On fire!', 'Brilliant run!', 'Six straight!']
              : ['Legendary run!', 'Quiz champion!', 'Ten straight!'];
    return titles[Math.floor(Math.random() * titles.length)];
}

function awardBadge(badge: string) {
    try {
        const earned = JSON.parse(localStorage.getItem(BADGES_KEY) ?? '[]') as string[];
        if (!earned.includes(badge)) localStorage.setItem(BADGES_KEY, JSON.stringify([...earned, badge]));
    } catch {
        localStorage.setItem(BADGES_KEY, JSON.stringify([badge]));
    }
}

/** One round of a paper: `size` questions from question number `start` (1-based), in paper order. 0 size means to the end. */
function paperRound(questions: Question[], start: number, size: number): Question[] {
    const from = Math.min(Math.max(start, 1) - 1, questions.length);
    const to = size > 0 ? from + size : questions.length;
    return questions.slice(from, to);
}

/** A heading that fits the score: celebrate high scores, encourage low ones. */
function resultTitle(percent: number) {
    if (percent >= 80) return 'Outstanding!';
    if (percent >= PASS_PERCENT) return 'Nice work';
    if (percent >= 40) return 'Getting there';
    return 'Keep going';
}

// React StrictMode runs state initialisers twice in development. Remember this page load's start,
// so the second run reuses it instead of spending another heart.
const startedThisLoad = new Map<string, ReturnType<typeof startFresh>>();

/** Restores an unfinished quiz, or starts a new one (which uses a heart). */
function startOrResume(key: string, subject: string, source: Question[] | null) {
    const cached = startedThisLoad.get(key);
    if (cached) return cached;
    const value = startFresh(key, subject, source);
    startedThisLoad.set(key, value);
    return value;
}

function startFresh(key: string, subject: string, source: Question[] | null) {
    const draft = readDraft(key);
    // A resumed quiz uses the shared heart pool as it is now, so a heart spent in another quiz is not double counted.
    if (draft && draft.questions.length)
        return { draft: { ...draft, hearts: loadState().hearts }, resumed: true, outOfHearts: false, empty: false };
    if (loadState().hearts <= 0) return { draft: null, resumed: false, outOfHearts: true, empty: false };
    // Build the questions before spending a heart, so a subject with no questions costs nothing.
    const questions = source ?? questionsFor(subject, QUESTION_COUNT);
    if (!questions.length) return { draft: null, resumed: false, outOfHearts: false, empty: true };
    const fresh: Draft = {
        questions,
        index: 0,
        selected: [],
        hearts: spendHeart(),
        wild: { skip: 2, half: 2 },
        savedAt: Date.now(),
    };
    localStorage.setItem(key, JSON.stringify(fresh));
    return { draft: fresh, resumed: false, outOfHearts: false, empty: false };
}

export default function QuizPage() {
    const { subject = '' } = useParams();
    const params = new URLSearchParams(location.search);
    const topic = findTopic(params.get('topic') ?? '');
    const mode = params.get('mode') === 'past-paper' ? 'past-paper' : topic ? 'topic' : 'practice';
    // A past paper plays the questions loaded for the paper the player picked.
    const paperId = params.get('paper') ?? '';
    const paperCache = mode === 'past-paper' && paperId ? readPaperCache(paperId) : null;
    // A round is a run of questions in paper order: `start` is its first question (1-based), `count` its length.
    const roundSize = Number(params.get('count')) || 0;
    const roundStart = Math.max(1, Number(params.get('start')) || 1);
    const roundLength = paperCache ? (roundSize > 0 ? roundSize : paperCache.questions.length) : 0;
    const isRound = paperCache !== null && (roundStart > 1 || (roundSize > 0 && roundSize < paperCache.questions.length));
    const roundTag = isRound ? `-q${roundStart}-n${roundSize}` : '';
    const roundLabel =
        paperCache && isRound
            ? ` · Q${roundStart}–${Math.min(roundStart + roundLength - 1, paperCache.questions.length)}`
            : '';
    const fromTab = params.get('from') === 'quiz' || mode === 'past-paper' ? 'quiz' : 'home';
    const backHref = topic ? `/learn/${subject}?from=${fromTab}` : `/learn?tab=${fromTab}`;
    const backLabel = topic ? 'Back to topics' : 'Back to Learn';
    const title =
        topic?.title ?? (mode === 'past-paper' ? (paperCache ? `Past paper ${paperCache.year}${roundLabel}` : 'Past paper') : 'Practice');
    const key = draftKey(subject, topic?.id ?? (paperCache ? `paper-${paperId}${roundTag}` : mode));
    usePageMeta(`${title} - Quiz Gm`, 'Quiz Gm practice quiz');

    const [start] = useState(() =>
        startOrResume(key, subject, paperCache ? paperRound(paperCache.questions, roundStart, roundSize) : null),
    );
    const [questions, setQuestions] = useState<Question[]>(start.draft?.questions ?? []);
    const [index, setIndex] = useState(start.draft?.index ?? 0);
    const [selected, setSelected] = useState<Answers>(start.draft?.selected ?? []);
    const [hearts, setHearts] = useState(start.draft?.hearts ?? 0);
    const [wild, setWild] = useState(start.draft?.wild ?? { skip: 2, half: 2 });
    const [hidden, setHidden] = useState<Set<number>>(new Set());
    const [outOfHearts, setOutOfHearts] = useState(start.outOfHearts);
    const [empty] = useState(start.empty);
    const [resumeNotice, setResumeNotice] = useState(start.resumed);
    const [muted, setMutedState] = useState(isMuted);
    const [streakRun, setStreakRun] = useState(0);
    const [engagement, setEngagement] = useState<Engagement | null>(null);
    const [result, setResult] = useState<Result | null>(null);
    const [showStreak, setShowStreak] = useState(false);
    const [streakValue, setStreakValue] = useState(0);
    const [confetti, setConfetti] = useState(false);
    const [review, setReview] = useState(false);
    const [exitWarning, setExitWarning] = useState(false);
    const [shareToast, setShareToast] = useState(false);
    const [showPassage, setShowPassage] = useState(false);
    const [showInstructions, setShowInstructions] = useState(false);
    // Index of the question whose "Scroll for more" hint the player has already scrolled past.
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

    // Keep the in-progress quiz saved, so leaving and coming back resumes it.
    useEffect(() => {
        if (result || outOfHearts || !questions.length) return;
        const draft: Draft = { questions, index, selected, hearts, wild, savedAt: Date.now() };
        localStorage.setItem(key, JSON.stringify(draft));
    }, [key, questions, index, selected, hearts, wild, result, outOfHearts]);

    // Out-of-hearts countdown to the next refilled heart.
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
        const score = questions.reduce((n, qq, i) => n + (answers[i] === qq.answer ? 1 : 0), 0);
        const accuracy = pctOf(score, questions.length);
        const passed = accuracy >= PASS_PERCENT;
        const saved = recordAttempt({ subject, topicId: topic?.id, title, mode, score, totalQuestions: questions.length });
        localStorage.removeItem(key);
        setResult({ score, total: questions.length, accuracy, xpEarned: score * 10, passed });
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

    const showEngagement = (run: number) => {
        const badge = `streak-${run}`;
        setEngagement({ title: streakTitle(run), message: `${run} correct answers in a row.`, badge });
        awardBadge(badge);
        later(() => setEngagement(null), 3200);
        // The correct-answer sound plays first; the streak sound is layered on top.
        later(
            () =>
                playSound(
                    run === 3 ? 'streak3' : run === 6 ? 'streak6' : 'streak10',
                    run === 10 ? 0.34 : 0.28,
                    0.96 + Math.random() * 0.08,
                ),
            140,
        );
    };

    const select = (idx: number) => {
        if (answered || gameOver) return;
        const answers = [...selected];
        answers[index] = idx;
        setSelected(answers);
        if (idx === q.answer) {
            const run = streakRun + 1;
            setStreakRun(run);
            playSound('correct');
            if (run === 3 || run === 6 || run === 10) showEngagement(run);
            goNext(answers, 1000);
        } else {
            setStreakRun(0);
            const left = spendHeart();
            setHearts(left);
            playSound('wrong');
            if (left <= 0) later(() => endGame(answers), 1200);
            else goNext(answers, 1200);
        }
    };

    const useSkip = () => {
        if (wild.skip < 1 || answered || gameOver) return;
        setWild({ ...wild, skip: wild.skip - 1 });
        playSound('correct');
        const answers = [...selected];
        answers[index] = q.answer; // a skip is a free pass: it counts as correct
        setSelected(answers);
        goNext(answers, 1000);
    };

    const useHalf = () => {
        if (wild.half < 1 || answered || gameOver) return;
        setWild({ ...wild, half: wild.half - 1 });
        playSound('pop');
        const wrong = q.options.map((_, i) => i).filter((i) => i !== q.answer && !hidden.has(i));
        for (let i = wrong.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [wrong[i], wrong[j]] = [wrong[j], wrong[i]];
        }
        setHidden(new Set([...hidden, ...wrong.slice(0, 2)]));
    };

    const restart = () => {
        if (loadState().hearts <= 0) {
            setResult(null);
            setCountdown(nextHeartInSeconds(loadState()));
            setOutOfHearts(true);
            return;
        }
        // Check the questions before spending a heart, as startFresh does.
        const next = paperCache ? paperRound(paperCache.questions, roundStart, roundSize) : questionsFor(subject, QUESTION_COUNT);
        if (!next.length) return;
        setQuestions(next);
        setHearts(spendHeart());
        setIndex(0);
        setSelected([]);
        setHidden(new Set());
        setWild({ skip: 2, half: 2 });
        setStreakRun(0);
        setEngagement(null);
        setResult(null);
        setReview(false);
    };

    const toggleSound = () => {
        setMuted(!muted);
        setMutedState(!muted);
    };

    const share = async () => {
        const score = result ? `${result.score}/${result.total} (${result.accuracy}%)` : 'a great';
        const subjectName = subject.charAt(0).toUpperCase() + subject.slice(1);
        const text = `I scored ${score} on ${subjectName} Quiz on Quiz GM! Can you beat me?`;
        try {
            if (navigator.share) {
                await navigator.share({ title: 'My Quiz GM result', text, url: location.href });
            } else {
                await navigator.clipboard.writeText(`${text} Play here: ${location.href}`);
                setShareToast(true);
                later(() => setShareToast(false), 2500);
            }
        } catch {
            /* share sheet dismissed */
        }
    };

    const goBack = () => location.replace(backHref);
    const requestGoBack = () => (gameOver || outOfHearts ? goBack() : setExitWarning(true));

    const answerState = (idx: number) => (!answered ? '' : idx === q.answer ? 'correct' : idx === selected[index] ? 'wrong' : '');
    const mistakes = questions
        .map((qq, i) => ({ question: qq, index: i, selectedIndex: selected[i] }))
        .filter((m) => m.selectedIndex !== undefined && m.selectedIndex !== m.question.answer);
    const pageStart = Math.floor(index / PROG_PAGE_SIZE) * PROG_PAGE_SIZE;
    const pageEnd = Math.min(pageStart + PROG_PAGE_SIZE, questions.length);
    const progPercent = pageEnd > pageStart ? Math.round(((index - pageStart + 1) / (pageEnd - pageStart)) * 100) : 0;

    const display = getDisplayQuestion(q ?? null);
    const hasDiagram = Boolean(q?.imageUrl);
    const showScrollHint = Boolean(q) && hasLongQuestionContent(display.text, q?.options ?? [], hasDiagram) && scrollDismissedFor !== index;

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
                            <div className={styles.gameLifelineWrap}>
                                <button
                                    className={`${styles.gameLifelineBtn} ${wild.skip > 0 && !answered ? styles.active : ''}`}
                                    onClick={useSkip}
                                    disabled={wild.skip < 1 || answered || gameOver}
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
                                    disabled={wild.half < 1 || answered || gameOver}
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

                    {!outOfHearts && q && (
                        <>
                            {resumeNotice && (
                                <div className={styles.resumeNotice} role="status" aria-live="polite">
                                    <div>
                                        <strong>Progress restored</strong>
                                        <span>Continue where you left off. Your quiz is still in progress.</span>
                                    </div>
                                    <button
                                        type="button"
                                        aria-label="Dismiss progress restored message"
                                        onClick={() => setResumeNotice(false)}
                                    >
                                        Got it
                                    </button>
                                </div>
                            )}
                            <div className={styles.gameMainContent}>
                                <div className={styles.gameProgWrap}>
                                    {(questions.length > PROG_PAGE_SIZE || display.passage || display.fullDirections) && (
                                        <div className={`${styles.gameProgHeader} game-prog-header`}>
                                            {questions.length > PROG_PAGE_SIZE && (
                                                <div className={styles.gameProgRangeLabel}>
                                                    Questions {pageStart + 1}–{pageEnd} of {questions.length}
                                                </div>
                                            )}
                                            {display.passage && display.fullDirections ? (
                                                <button
                                                    className="question-reader-button"
                                                    type="button"
                                                    aria-label="Read passage and instructions"
                                                    title="Read passage and instructions"
                                                    onClick={() => setShowPassage(true)}
                                                >
                                                    <BookOpen size={15} strokeWidth={2.4} aria-hidden="true" />
                                                    <span className="reader-button-label">Read</span>
                                                </button>
                                            ) : display.passage ? (
                                                <button
                                                    className="question-reader-button"
                                                    type="button"
                                                    aria-label="Read passage"
                                                    title="Read passage"
                                                    onClick={() => setShowPassage(true)}
                                                >
                                                    <BookOpen size={15} strokeWidth={2.4} aria-hidden="true" />
                                                    <span className="reader-button-label">Read passage</span>
                                                </button>
                                            ) : display.fullDirections ? (
                                                <button
                                                    className="question-reader-button"
                                                    type="button"
                                                    aria-label="Read instructions"
                                                    title="Read instructions"
                                                    onClick={() => setShowInstructions(true)}
                                                >
                                                    <BookOpen size={15} strokeWidth={2.4} aria-hidden="true" />
                                                    <span className="reader-button-label">Read instructions</span>
                                                </button>
                                            ) : null}
                                        </div>
                                    )}
                                    <div className={styles.gameProgBar}>
                                        <div
                                            className={styles.gameProgLine}
                                            style={{ '--progress-width': `${progPercent}%` } as CSSProperties}
                                        />
                                        {questions.slice(pageStart, pageEnd).map((qq, k) => {
                                            const i = pageStart + k;
                                            const state =
                                                selected[i] === undefined ? '' : selected[i] === qq.answer ? styles.correct : styles.wrong;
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
                                            {q.options.map((option, idx) => {
                                                const st = answerState(idx);
                                                const isHidden = hidden.has(idx);
                                                return (
                                                    <button
                                                        key={idx}
                                                        className={`${styles.answerBtn} answer-btn ${st === 'correct' ? `${styles.correct} ${styles.shakeLeftRight} shake-left-right correct` : ''} ${st === 'wrong' || isHidden ? `${styles.wrong} ${styles.vibrate} vibrate wrong` : ''}`}
                                                        disabled={answered || isHidden}
                                                        onClick={() => select(idx)}
                                                        aria-label={`Answer ${String.fromCharCode(65 + idx)}: ${option}`}
                                                    >
                                                        <span className={styles.answerCircle} aria-hidden="true" />
                                                        <span
                                                            className={`${styles.answerText} answer-text`}
                                                            dangerouslySetInnerHTML={{ __html: renderMathText(option) }}
                                                        />
                                                    </button>
                                                );
                                            })}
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
                                                        <p className={styles.aiMistakeQuestion}>{getDisplayQuestion(m.question).text}</p>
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
                                            <h2 className={styles.aiResultTitle}>{resultTitle(result.accuracy)}</h2>
                                            <p className={styles.aiResultTopic}>
                                                {subject.charAt(0).toUpperCase() + subject.slice(1)}
                                                {mode === 'past-paper' ? ' · Past paper' : ' practice session'}
                                            </p>
                                        </div>
                                        <HeartBuddy mood={moodForScore(result.accuracy)} size={112} className={styles.aiResultBuddy} />
                                    </div>
                                    <div className={styles.aiScoreLayout}>
                                        <div
                                            className={styles.aiScoreRing}
                                            style={{ '--score': `${result.accuracy}%` } as CSSProperties}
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
                                                {result.passed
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
                                            <button
                                                className={styles.aiResultUtilityButton}
                                                type="button"
                                                onClick={share}
                                                aria-label="Share quiz result"
                                            >
                                                <Share2 className="size-4" /> <span>Share result</span>
                                            </button>
                                            <button
                                                className={styles.aiResultUtilityButton}
                                                type="button"
                                                onClick={goBack}
                                                aria-label={backLabel}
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

                {exitWarning && <ExitQuizDialog onStay={() => setExitWarning(false)} onExit={goBack} />}

                {engagement && (
                    <div className={`${styles.engagementToast} ${styles.engagementMaster}`} role="status" aria-live="polite">
                        <div className={styles.engagementBadge} aria-hidden="true">
                            <Star size={18} fill="currentColor" />
                        </div>
                        <div className={styles.engagementCopy}>
                            <strong>{engagement.title}</strong>
                            <span>{engagement.message}</span>
                            <small>Badge earned: {engagement.badge.replace('streak-', '')} correct run</small>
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
