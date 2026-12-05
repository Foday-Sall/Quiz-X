/**
 * Long question layout (questions with a diagram), ported from the original Quiz app's LongQuestions.svelte.
 * The diagram opens in a full-screen dialog; answers use the same green/red feedback as the grid.
 */
import { Camera, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { renderMathText, isLongCompactFormula } from '@/lib/math';

export type AnswerState = '' | 'correct' | 'wrong';

interface LongQuestionProps {
    questionNumber?: string;
    text: string;
    imageUrl?: string;
    options: string[];
    getAnswerState: (index: number) => AnswerState;
    isAnswerDisabled: (index: number) => boolean;
    onSelect: (index: number) => void;
}

export function LongQuestion({
    questionNumber,
    text,
    imageUrl,
    options,
    getAnswerState,
    isAnswerDisabled,
    onSelect,
}: LongQuestionProps) {
    const [showDiagram, setShowDiagram] = useState(false);

    useEffect(() => {
        if (!showDiagram) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setShowDiagram(false);
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [showDiagram]);

    return (
        <>
            <section className="long-question-view" aria-label="Question with diagram">
                {imageUrl && (
                    <button
                        className="diagram-trigger"
                        type="button"
                        aria-label="View question diagram"
                        aria-haspopup="dialog"
                        onClick={() => setShowDiagram(true)}
                    >
                        <Camera size={18} strokeWidth={2.4} aria-hidden="true" />
                        <span>View diagram</span>
                    </button>
                )}

                <div className="long-question-reading">
                    <p className="long-question-kicker">Question {questionNumber ?? ''}</p>
                    <div className="long-question-text" dangerouslySetInnerHTML={{ __html: renderMathText(text) }} />
                </div>

                <div className="long-question-answers" aria-label="Answer choices">
                    {options.map((option, index) => {
                        const state = getAnswerState(index);
                        const disabled = isAnswerDisabled(index);
                        return (
                            <button
                                key={index}
                                type="button"
                                className={`long-answer-button${state === 'correct' ? ' correct shake-left-right' : ''}${state === 'wrong' ? ' wrong vibrate' : ''}`}
                                disabled={disabled}
                                onClick={() => onSelect(index)}
                                aria-label={`Answer ${String.fromCharCode(65 + index)}: ${option}`}
                            >
                                <span className="long-answer-letter" aria-hidden="true">
                                    {String.fromCharCode(65 + index)}
                                </span>
                                <span
                                    className={`long-answer-text${isLongCompactFormula(option) ? ' compact-formula' : ''}`}
                                    dangerouslySetInnerHTML={{ __html: renderMathText(option, { compact: true }) }}
                                />
                            </button>
                        );
                    })}
                </div>
            </section>

            {showDiagram && imageUrl && (
                <div
                    className="diagram-reader-backdrop"
                    role="presentation"
                    onClick={(e) => e.target === e.currentTarget && setShowDiagram(false)}
                >
                    <section className="diagram-reader" role="dialog" aria-modal="true" aria-label="Question diagram">
                        <header className="diagram-reader-header">
                            <div>
                                <span>Question {questionNumber ?? ''}</span>
                                <strong>Diagram</strong>
                            </div>
                            <button
                                className="diagram-reader-close"
                                type="button"
                                aria-label="Close diagram"
                                onClick={() => setShowDiagram(false)}
                            >
                                <X size={20} aria-hidden="true" />
                            </button>
                        </header>
                        <div className="diagram-reader-body">
                            <div className="long-question-media full-size">
                                <img src={imageUrl} alt="Question illustration" loading="eager" decoding="async" />
                            </div>
                        </div>
                    </section>
                </div>
            )}
        </>
    );
}
