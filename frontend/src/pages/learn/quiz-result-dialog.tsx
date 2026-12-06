import { ArrowLeft, BookOpen, Share2, Trophy, X } from 'lucide-react';
import { type CSSProperties, useState } from 'react';
import { HeartBuddy, moodForScore } from '@/components/learn/heart-buddy';
import { capitalize, optionLetter } from '@/lib/format';
import { getDisplayQuestion } from '@/lib/question-display';
import { type Mistake, PASS_PERCENT } from '@/lib/quiz-session';
import styles from './quiz-page.module.css';

export interface QuizResult {
    score: number;
    total: number;
    accuracy: number;
    xpEarned: number;
    passed: boolean;
}

interface Props {
    result: QuizResult;
    mistakes: Mistake[];
    subject: string;
    isPastPaper: boolean;
    backLabel: string;
    onRestart: () => void;
    onShare: () => void;
    onBack: () => void;
}

function resultTitle(percent: number) {
    if (percent >= 80) return 'Outstanding!';
    if (percent >= PASS_PERCENT) return 'Nice work';
    if (percent >= 40) return 'Getting there';
    return 'Keep going';
}

export function QuizResultDialog(props: Props) {
    const [reviewing, setReviewing] = useState(false);
    const close = () => setReviewing(false);

    return (
        <dialog open className={styles.goModal}>
            <div className={`${styles.goModalContent} ${styles.aiResultContent}`}>
                {reviewing ? <MistakeReview mistakes={props.mistakes} onClose={close} /> : <Summary {...props} onReview={() => setReviewing(true)} />}
            </div>
        </dialog>
    );
}

function MistakeReview({ mistakes, onClose }: { mistakes: Mistake[]; onClose: () => void }) {
    return (
        <>
            <div className={styles.aiResultHeading}>
                <div>
                    <span className={styles.aiResultKicker}>REVIEW MISTAKES</span>
                    <h2 className={styles.aiResultTitle}>Learn from this round</h2>
                </div>
                <button className={styles.aiResultClose} type="button" aria-label="Back to result summary" onClick={onClose}>
                    <X className="size-5" />
                </button>
            </div>
            <p className={styles.aiResultReviewIntro}>Here are the questions that need another look.</p>
            <div className={styles.aiMistakeList}>
                {mistakes.length ? (
                    mistakes.map(({ index, question, chosen }) => (
                        <article key={index} className={styles.aiMistakeItem}>
                            <div className={styles.aiMistakeNumber}>{index + 1}</div>
                            <div className={styles.aiMistakeBody}>
                                <p className={styles.aiMistakeQuestion}>{getDisplayQuestion(question).text}</p>
                                <div className={`${styles.aiAnswerRow} ${styles.aiAnswerWrong}`}>
                                    <span>Your answer</span>
                                    <strong>
                                        {optionLetter(chosen)}. {question.options[chosen]}
                                    </strong>
                                </div>
                                <div className={`${styles.aiAnswerRow} ${styles.aiAnswerCorrect}`}>
                                    <span>Correct answer</span>
                                    <strong>
                                        {optionLetter(question.answer)}. {question.options[question.answer]}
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
            <button className={styles.aiResultSecondary} type="button" onClick={onClose}>
                Back to summary
            </button>
        </>
    );
}

function Summary({ result, mistakes, subject, isPastPaper, backLabel, onRestart, onShare, onBack, onReview }: Props & { onReview: () => void }) {
    return (
        <>
            <div className={styles.aiResultHeading}>
                <div>
                    <span className={styles.aiResultKicker}>QUIZ COMPLETE</span>
                    <h2 className={styles.aiResultTitle}>{resultTitle(result.accuracy)}</h2>
                    <p className={styles.aiResultTopic}>
                        {capitalize(subject)}
                        {isPastPaper ? ' · Past paper' : ' practice session'}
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
                        {result.passed ? 'Your answers are saved and ready to review.' : 'Your answers are saved. Every mistake is a clue.'}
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
                <button className={styles.aiResultPrimary} type="button" onClick={onReview}>
                    <BookOpen className="size-5" /> Review mistakes
                </button>
                <button className={styles.aiResultSecondary} type="button" onClick={onRestart}>
                    Play again
                </button>
                <div className={styles.aiResultUtilityActions}>
                    <button className={styles.aiResultUtilityButton} type="button" onClick={onShare} aria-label="Share quiz result">
                        <Share2 className="size-4" /> <span>Share result</span>
                    </button>
                    <button className={styles.aiResultUtilityButton} type="button" onClick={onBack} aria-label={backLabel}>
                        <ArrowLeft className="size-4" /> <span>{backLabel}</span>
                    </button>
                </div>
            </div>
        </>
    );
}
