/**
 * /learn/:subject/quiz — the quiz game.
 *
 * Starting a quiz uses one heart and every wrong answer uses another; at 0 hearts the quiz ends.
 * Two skip and two 50/50 lifelines per quiz. Three, six and ten correct answers in a row show a
 * badge toast. Passing (60%+) plays the win sound with confetti, and the first quiz of a new day
 * shows the day-streak screen. Leaving mid-quiz keeps your progress for next time.
 */
import { Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router';
import { Confetti } from '@/components/learn/quiz/confetti';
import { ExitQuizDialog } from '@/components/learn/quiz/exit-quiz-dialog';
import { OutOfHearts } from '@/components/learn/quiz/out-of-hearts';
import { StreakScreen } from '@/components/learn/quiz/streak-screen';
import { useHeartCountdown } from '@/hooks/use-heart-countdown';
import { useMuted } from '@/hooks/use-muted';
import { usePageMeta } from '@/hooks/use-page-meta';
import { useTimeouts } from '@/hooks/use-timeouts';
import { currentUser } from '@/lib/auth';
import { capitalize } from '@/lib/format';
import { getDisplayQuestion, hasLongQuestionContent } from '@/lib/quiz/display';
import { shareLink } from '@/lib/share';
import '@/styles/app.css';
import '@/styles/quiz-player.css';
import { AnswerOptions } from './answer-options';
import { NoQuestions } from './no-questions';
import { ProgressTrack } from './progress-track';
import { QuestionPanel } from './question-panel';
import { readQuizRoute } from './quiz-route';
import { QuizTopBar } from './quiz-top-bar';
import { QuizResultDialog } from './result/quiz-result-dialog';
import { ResumeNotice } from './resume-notice';
import { ScrollHint } from './scroll-hint';
import { StreakToast } from './streak-toast';
import { useQuizGame } from './use-quiz-game';
import { useScrollHint } from './use-scroll-hint';
import styles from './quiz-page.module.css';

export default function QuizPage() {
    const { subject = '' } = useParams();
    const [route] = useState(() => readQuizRoute(subject, location.search));
    usePageMeta(`${route.title} - Quiz Gm`, 'Quiz Gm practice quiz');

    const game = useQuizGame(route);
    const countdown = useHeartCountdown(game.outOfHearts);
    const [muted, toggleSound] = useMuted();
    const scroll = useScrollHint(game.index);
    const later = useTimeouts();
    const [exitWarning, setExitWarning] = useState(false);
    const [copied, setCopied] = useState(false);

    if (!currentUser()) return null;

    const { question, result } = game;
    const display = getDisplayQuestion(question ?? null);
    const showScrollHint =
        question && !scroll.dismissed && hasLongQuestionContent(display.text, question.options, Boolean(question.imageUrl));

    const goBack = () => location.replace(route.backHref);
    const requestBack = () => (game.finished || game.outOfHearts ? goBack() : setExitWarning(true));

    const share = async () => {
        const score = result ? `${result.score}/${result.total} (${result.accuracy}%)` : 'a great';
        const text = `I scored ${score} on ${capitalize(subject)} Quiz on Quiz GM! Can you beat me?`;
        if ((await shareLink('My Quiz GM result', text, location.href)) !== 'copied') return;
        setCopied(true);
        later(() => setCopied(false), 2500);
    };

    return (
        <div className={`${styles.root} contents`}>
            <div
                ref={scroll.ref}
                onScroll={scroll.onScroll}
                className={`${styles.quizGameScreen} ${styles.themeGreen} quiz-game-screen theme-green`}
            >
                <div className={styles.gameBgTexture} />
                <div className={styles.gameUiWrapper}>
                    <QuizTopBar
                        wild={game.wild}
                        hearts={game.hearts}
                        canAct={game.canAct}
                        onBack={requestBack}
                        onSkip={game.skip}
                        onHalve={game.halve}
                    />

                    {!game.outOfHearts && question && (
                        <>
                            {game.status === 'resumed' && <ResumeNotice />}
                            <div className={styles.gameMainContent}>
                                <ProgressTrack questions={game.questions} index={game.index} selected={game.selected} display={display} />
                                {showScrollHint && <ScrollHint />}
                                <QuestionPanel question={question} display={display}>
                                    <AnswerOptions
                                        key={`${game.questions[0]?.q}-${game.index}`}
                                        question={question}
                                        chosen={game.selected[game.index]}
                                        hidden={game.hidden}
                                        onSelect={game.select}
                                    />
                                </QuestionPanel>
                            </div>
                        </>
                    )}

                    <div className={styles.gameBottomRight}>
                        <button className={styles.gameBtnSquare} onClick={toggleSound} aria-label="Sound">
                            {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
                        </button>
                    </div>
                </div>

                {game.confetti && <Confetti />}

                {result && game.dayStreak === null && (
                    <QuizResultDialog
                        result={result}
                        questions={game.questions}
                        selected={game.selected}
                        subject={subject}
                        isPastPaper={route.isPastPaper}
                        backLabel={route.backLabel}
                        onRestart={game.restart}
                        onShare={share}
                        onBack={goBack}
                    />
                )}

                {exitWarning && <ExitQuizDialog onStay={() => setExitWarning(false)} onExit={goBack} />}
                {game.toast && <StreakToast toast={game.toast} />}
                {game.dayStreak !== null && <StreakScreen streak={game.dayStreak} onNext={game.dismissDayStreak} />}
                {copied && <div className={styles.shareToast}>Link copied!</div>}
                {game.status === 'empty' && <NoQuestions backLabel={route.backLabel} onBack={goBack} />}
                {game.outOfHearts && (
                    <OutOfHearts
                        countdown={countdown}
                        hearts={Math.max(0, game.hearts)}
                        backLabel={route.backLabel}
                        onBack={goBack}
                        onPlay={() => window.location.reload()}
                    />
                )}
            </div>
        </div>
    );
}
