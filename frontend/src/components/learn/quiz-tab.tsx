import { AttemptsTable } from '@/components/learn/attempts-table';
import { FlashcardsSection } from '@/components/learn/flashcards-section';
import { PastPapersSection } from '@/components/learn/past-papers-section';
import { PracticeQuizzes } from '@/components/learn/practice-quizzes';
import { type LearnState } from '@/lib/progress';

/** Quiz tab: past papers, past paper results, flashcards and practice quizzes. */
export function QuizTab({ state }: { state: LearnState }) {
    return (
        <div className="w-full min-w-0 max-w-full space-y-6 overflow-x-clip">
            <PastPapersSection examSystem={state.examSystem} />
            <AttemptsTable attempts={state.attempts.filter((a) => a.mode === 'past-paper')} />
            <FlashcardsSection />
            <PracticeQuizzes />
        </div>
    );
}
