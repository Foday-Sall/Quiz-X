import { useEffect, useState } from 'react';
import { type Question, questionsFor } from '@/data/questions';
import { useTimeouts } from '@/hooks/use-timeouts';
import { pctOf } from '@/lib/format';
import { loadState, PASS_PERCENT, recordAttempt, spendHeart, XP_PER_CORRECT } from '@/lib/progress';
import {
    type Answers,
    awardBadge,
    clearDraft,
    countCorrect,
    forgetStart,
    freshLifelines,
    QUESTION_COUNT,
    saveDraftProgress,
    saveDraftQuestions,
    startOrResume,
    STREAK_MILESTONES,
} from '@/lib/quiz';
import { shuffle } from '@/lib/shuffle';
import { playSound, preloadSounds } from '@/lib/sounds';
import type { QuizRoute } from './quiz-route';

export interface QuizResult {
    score: number;
    total: number;
    accuracy: number;
    xpEarned: number;
    passed: boolean;
}

export interface StreakToast {
    title: string;
    run: number;
}

const NEXT_AFTER_CORRECT_MS = 1000;
const NEXT_AFTER_WRONG_MS = 1200;
const TOAST_MS = 3200;
const CONFETTI_MS = 4000;

const pick = <T>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)];

/** All quiz rules and state: answering, lifelines, hearts, streaks, saving and the result. */
export function useQuizGame(route: QuizRoute) {
    const later = useTimeouts();
    const [start] = useState(() => startOrResume(route.draftKey, route.subject, route.source));
    const draft = 'draft' in start ? start.draft : undefined;

    const [questions, setQuestions] = useState<Question[]>(draft?.questions ?? []);
    const [index, setIndex] = useState(draft?.index ?? 0);
    const [selected, setSelected] = useState<Answers>(draft?.selected ?? []);
    const [hearts, setHearts] = useState(draft?.hearts ?? 0);
    const [wild, setWild] = useState(draft?.wild ?? freshLifelines());
    const [hidden, setHidden] = useState<ReadonlySet<number>>(new Set());
    const [outOfHearts, setOutOfHearts] = useState(start.status === 'out-of-hearts');
    const [streakRun, setStreakRun] = useState(0);
    const [toast, setToast] = useState<StreakToast | null>(null);
    const [result, setResult] = useState<QuizResult | null>(null);
    const [dayStreak, setDayStreak] = useState<number | null>(null);
    const [confetti, setConfetti] = useState(false);

    useEffect(preloadSounds, []);
    useEffect(() => () => forgetStart(route.draftKey), [route.draftKey]);

    useEffect(() => {
        if (result || outOfHearts || !questions.length) return;
        saveDraftProgress(route.draftKey, { index, selected, hearts, wild, savedAt: Date.now() });
    }, [route.draftKey, questions.length, index, selected, hearts, wild, result, outOfHearts]);

    const question: Question | undefined = questions[index];
    const answered = selected[index] !== undefined;
    const finished = result !== null;
    const canAct = Boolean(question) && !answered && !finished;

    const finish = (answers: Answers) => {
        const score = countCorrect(questions, answers);
        const total = questions.length;
        const accuracy = pctOf(score, total);
        const passed = accuracy >= PASS_PERCENT;
        const saved = recordAttempt({
            subject: route.subject,
            topicId: route.topic?.id,
            title: route.title,
            mode: route.mode,
            score,
            totalQuestions: total,
        });
        clearDraft(route.draftKey);
        setResult({ score, total, accuracy, xpEarned: score * XP_PER_CORRECT, passed });
        if (saved.streakIncreased) setDayStreak(saved.state.streak);
        if (passed) {
            playSound('win', 0.4);
            setConfetti(true);
            later(() => setConfetti(false), CONFETTI_MS);
        }
    };

    const advance = (answers: Answers, delay: number) => {
        later(() => {
            if (index + 1 >= questions.length) return finish(answers);
            setIndex(index + 1);
            setHidden(new Set());
        }, delay);
    };

    const answer = (choice: number) => {
        const answers = [...selected];
        answers[index] = choice;
        setSelected(answers);
        return answers;
    };

    const celebrate = (run: number) => {
        const { sound, volume, titles } = STREAK_MILESTONES[run];
        awardBadge(`streak-${run}`);
        setToast({ title: pick(titles), run });
        later(() => setToast(null), TOAST_MS);
        // Layered just after the correct-answer sound.
        later(() => playSound(sound, volume, 0.96 + Math.random() * 0.08), 140);
    };

    // A quiz closed in the moment between answering and the next question comes back already answered.
    // Nothing would move it on, so the screen would stay frozen on that question.
    useEffect(() => {
        if (start.status !== 'resumed' || !question || selected[index] === undefined) return;
        const wrong = selected[index] !== question.answer;
        if (wrong && hearts <= 0) later(() => finish(selected), NEXT_AFTER_WRONG_MS);
        else advance(selected, wrong ? NEXT_AFTER_WRONG_MS : NEXT_AFTER_CORRECT_MS);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const select = (choice: number) => {
        if (!canAct || !question) return;
        const answers = answer(choice);
        if (choice === question.answer) {
            const run = streakRun + 1;
            setStreakRun(run);
            playSound('correct');
            if (run in STREAK_MILESTONES) celebrate(run);
            advance(answers, NEXT_AFTER_CORRECT_MS);
            return;
        }
        setStreakRun(0);
        const left = spendHeart();
        setHearts(left);
        playSound('wrong');
        if (left <= 0) later(() => finish(answers), NEXT_AFTER_WRONG_MS);
        else advance(answers, NEXT_AFTER_WRONG_MS);
    };

    const skip = () => {
        if (!canAct || !question || wild.skip < 1) return;
        setWild({ ...wild, skip: wild.skip - 1 });
        playSound('correct');
        advance(answer(question.answer), NEXT_AFTER_CORRECT_MS);
    };

    const halve = () => {
        if (!canAct || !question || wild.half < 1) return;
        setWild({ ...wild, half: wild.half - 1 });
        playSound('pop');
        const wrong = question.options.map((_, i) => i).filter((i) => i !== question.answer && !hidden.has(i));
        setHidden(new Set([...hidden, ...shuffle(wrong).slice(0, 2)]));
    };

    const restart = () => {
        if (loadState().hearts <= 0) {
            setResult(null);
            setOutOfHearts(true);
            return;
        }
        const next = route.source ?? questionsFor(route.subject, QUESTION_COUNT);
        if (!next.length) return;
        saveDraftQuestions(route.draftKey, next);
        setQuestions(next);
        setHearts(spendHeart());
        setIndex(0);
        setSelected([]);
        setHidden(new Set());
        setWild(freshLifelines());
        setStreakRun(0);
        setToast(null);
        setResult(null);
    };

    return {
        status: start.status,
        questions,
        index,
        question,
        selected,
        answered,
        finished,
        hearts,
        wild,
        hidden,
        canAct,
        outOfHearts,
        toast,
        result,
        dayStreak,
        dismissDayStreak: () => setDayStreak(null),
        confetti,
        select,
        skip,
        halve,
        restart,
    };
}
