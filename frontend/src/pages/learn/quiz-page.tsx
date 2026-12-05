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
import '@/styles/learn/index.css';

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
        <div className="learn-quiz-game contents">
            <div className="quiz-game-screen theme-green">
                <div className="game-bg-texture" />
                <div className="game-ui-wrapper">
                    <div className="game-top-left">
                        <button className="game-btn-square" onClick={requestGoBack} aria-label="Back">
                            <ArrowLeft className="size-5" />
                        </button>
                    </div>
                    <div className="game-top-right">
                        <div className="game-lifelines-box">
                            <div className="game-lifeline-wrap">
                                <button
                                    className={`game-lifeline-btn ${wild.skip > 0 && !answered ? 'active' : ''}`}
                                    onClick={useSkip}
                                    disabled={wild.skip < 1 || answered || !!result}
                                    aria-label="Skip lifeline"
                                >
                                    <SkipForward className="size-5" />
                                </button>
                                <span className="game-badge">x{wild.skip}</span>
                            </div>
                            <div className="game-lifeline-wrap">
                                <button
                                    className={`game-lifeline-btn ${wild.half > 0 && !answered ? 'active' : ''}`}
                                    onClick={useHalf}
                                    disabled={wild.half < 1 || answered || !!result}
                                    aria-label="50/50 lifeline"
                                >
                                    <span>50</span>
                                </button>
                                <span className="game-badge">x{wild.half}</span>
                            </div>
                            <div className="game-lifeline-wrap">
                                <span className="game-lifeline-btn lives-display">
                                    <Heart className="size-6" />
                                </span>
                                <span className="game-badge">x{hearts}</span>
                            </div>
                        </div>
                    </div>

                    {startHearts > 0 && q && (
                        <div className={`game-main-content ${mode === 'past-paper' ? 'past-paper-quiz' : ''}`}>
                            <div className="game-prog-wrap">
                                <div className="game-prog-bar">
                                    <div className="game-prog-line" style={{ ['--progress-width' as string]: `${progPercent}%` }} />
                                    {questions.map((qq, i) => (
                                        <button
                                            key={i}
                                            className={`prog-node ${selected[i] !== undefined ? (selected[i] === qq.answer ? 'correct' : 'wrong') : ''} ${i === index ? 'current' : ''}`}
                                            disabled={i > index && selected[i] === undefined}
                                        >
                                            {i + 1}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="question-content-layout">
                                <div className="cloze-question-column">
                                    <div className="game-q-box">
                                        <div className="question-text">{q.q}</div>
                                    </div>
                                    <div key={`${round}-${index}`} className="game-answers-grid">
                                        {q.options.map((option, idx) => {
                                            const st = answerState(idx);
                                            const isHidden = hidden.has(idx);
                                            return (
                                                <button
                                                    key={idx}
                                                    className={`answer-btn ${st === 'correct' ? 'correct shake-left-right' : ''} ${st === 'wrong' || isHidden ? 'wrong vibrate' : ''}`}
                                                    disabled={answered || isHidden}
                                                    onClick={() => select(idx)}
                                                    aria-label={`Answer ${String.fromCharCode(65 + idx)}: ${option}`}
                                                >
                                                    <span className="answer-circle" aria-hidden="true" />
                                                    <span className="answer-text">{option}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="game-bottom-right">
                        <button className="game-btn-square" onClick={() => setMuted(!muted)} aria-label="Sound">
                            {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
                        </button>
                    </div>
                </div>

                {result?.won && <Confetti />}

                {result && (
                    <dialog open className="go-modal">
                        <div className="go-modal-content ai-result-content">
                            {review ? (
                                <>
                                    <div className="ai-result-heading">
                                        <div>
                                            <span className="ai-result-kicker">REVIEW MISTAKES</span>
                                            <h2 className="ai-result-title">Learn from this round</h2>
                                        </div>
                                        <button
                                            className="ai-result-close"
                                            type="button"
                                            aria-label="Back to result summary"
                                            onClick={() => setReview(false)}
                                        >
                                            <X className="size-5" />
                                        </button>
                                    </div>
                                    <p className="ai-result-review-intro">Here are the questions that need another look.</p>
                                    <div className="ai-mistake-list">
                                        {mistakes.length ? (
                                            mistakes.map((m) => (
                                                <article key={m.index} className="ai-mistake-item">
                                                    <div className="ai-mistake-number">{m.index + 1}</div>
                                                    <div className="ai-mistake-body">
                                                        <p className="ai-mistake-question">{m.question.q}</p>
                                                        <div className="ai-answer-row ai-answer-wrong">
                                                            <span>Your answer</span>
                                                            <strong>
                                                                {String.fromCharCode(65 + m.selectedIndex!)}.{' '}
                                                                {m.question.options[m.selectedIndex!]}
                                                            </strong>
                                                        </div>
                                                        <div className="ai-answer-row ai-answer-correct">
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
                                            <div className="ai-no-mistakes">
                                                <Trophy className="size-8" />
                                                <strong>No incorrect answers to review.</strong>
                                                <span>That was a clean round.</span>
                                            </div>
                                        )}
                                    </div>
                                    <button className="ai-result-secondary" type="button" onClick={() => setReview(false)}>
                                        Back to summary
                                    </button>
                                </>
                            ) : (
                                <>
                                    <div className="ai-result-heading">
                                        <div>
                                            <span className="ai-result-kicker">QUIZ COMPLETE</span>
                                            <h2 className="ai-result-title">{result.won ? 'Nice work' : 'Keep going'}</h2>
                                            <p className="ai-result-topic">
                                                {subject.charAt(0).toUpperCase() + subject.slice(1)}
                                                {mode === 'past-paper'
                                                    ? ' · Past paper'
                                                    : topic
                                                      ? ` · ${topic.title}`
                                                      : ' practice session'}
                                            </p>
                                        </div>
                                        <Trophy className={`ai-result-trophy${result.won ? '' : ' ai-result-trophy-muted'}`} />
                                    </div>
                                    <div className="ai-score-layout">
                                        <div
                                            className="ai-score-ring"
                                            style={{ ['--score' as string]: `${result.accuracy}%` }}
                                            role="img"
                                            aria-label={`Score ${result.accuracy} percent`}
                                        >
                                            <div className="ai-score-ring-inner">
                                                <strong>{result.accuracy}%</strong>
                                                <span>score</span>
                                            </div>
                                        </div>
                                        <div className="ai-score-copy">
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
                                    <div className="ai-result-stats" aria-label="Quiz performance">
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
                                    <div className="ai-result-actions">
                                        <button className="ai-result-primary" type="button" onClick={() => setReview(true)}>
                                            <BookOpen className="size-5" /> Review mistakes
                                        </button>
                                        <button className="ai-result-secondary" type="button" onClick={restart}>
                                            Play again
                                        </button>
                                        <div className="ai-result-utility-actions">
                                            <button className="ai-result-utility-button" type="button" onClick={share}>
                                                <Share2 className="size-4" /> <span>Share result</span>
                                            </button>
                                            <button
                                                className="ai-result-utility-button"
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
                    <div className="out-of-hearts-screen" role="presentation">
                        <div className="ooh-card" role="alertdialog" aria-modal="true">
                            <Heart className="size-10 text-[#ff3e00]" fill="#ff3e00" />
                            <h2>Leave this quiz?</h2>
                            <p>Your progress in this quiz will be lost.</p>
                            <p className="ooh-sub">
                                Wrong answers you already made have used hearts. Hearts refill one at a time every 30 minutes.
                            </p>
                            <button className="btn-3d btn-blue" onClick={() => setExitWarning(false)}>
                                Continue Quiz
                            </button>
                            <button className="ooh-back" onClick={() => location.assign(backHref)}>
                                Exit Quiz
                            </button>
                        </div>
                    </div>
                )}

                {startHearts <= 0 && !result && (
                    <div className="out-of-hearts-screen">
                        <div className="ooh-card">
                            <Heart className="size-10 text-[#ff3e00]" fill="#ff3e00" />
                            <h2>You're out of hearts!</h2>
                            <p>Hearts are refilling...</p>
                            <p className="ooh-sub">
                                Wait for a refill (1 heart every 30 min) or go Pro for unlimited hearts. In this demo you can refill from
                                the Home tab.
                            </p>
                            <a className="btn-3d btn-blue" href="/learn">
                                Refill on Home
                            </a>
                            <button className="ooh-back" onClick={() => location.assign(backHref)}>
                                <ArrowLeft className="size-4" /> {backLabel}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
