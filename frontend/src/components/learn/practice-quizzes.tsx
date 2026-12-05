import { Play, Search, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { DEMO_PRACTICE } from '@/data/practice-quizzes';
import { subjectInfo } from '@/data/subjects';
import { relativeTime } from '@/lib/format';
import styles from './practice-quizzes.module.css';

/** The student's practice quizzes, with search, replay and delete. */
export function PracticeQuizzes() {
    const [query, setQuery] = useState('');
    const [practice, setPractice] = useState(DEMO_PRACTICE);
    const shownPractice = practice.filter((p) => `${p.topic} ${p.subject}`.toLowerCase().includes(query.toLowerCase()));
    return (
        <div className={`${styles.root} contents`}>
            <div id="quiz-history" className={styles.quizHistory} role="region" aria-label="Practice quizzes">
                <div className={styles.quizHistoryHeader}>
                    <div className={styles.sectionTitle}>Practice Quizzes</div>
                    <button
                        className={styles.createPracticeBtn}
                        aria-label="Create practice quiz"
                        onClick={() => location.assign('/learn/science/quiz?from=quiz')}
                    >
                        <Sparkles className="size-4" />
                        <span>Create quiz</span>
                    </button>
                </div>
                <div className={styles.quizHistorySearch}>
                    <Search className="size-4 shrink-0 text-[#98a2b3]" />
                    <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search practice quizzes"
                        aria-label="Search practice quizzes"
                        className={styles.quizHistoryInput}
                    />
                </div>
                {shownPractice.length === 0 ? (
                    <div className={styles.practiceEmptyState}>
                        <div className={styles.practiceEmptyIcon}>
                            <Sparkles className="h-8 w-8 text-[#e86f3f]" strokeWidth={2.5} />
                        </div>
                        <p className="text-sm font-bold text-[#1f2937]">No practice quizzes yet</p>
                        <p className="mx-auto mt-1 max-w-[280px] text-xs text-gray-400">
                            Create your first custom practice quiz using the button above
                        </p>
                    </div>
                ) : (
                    <div className={styles.practiceHistoryList}>
                        {shownPractice.map((item) => {
                            const meta = subjectInfo(item.subject);
                            return (
                                <div key={item.id} className={styles.practiceCard}>
                                    <div className="flex min-w-0 flex-1 items-center gap-3">
                                        <div className={styles.practiceIcon} style={{ background: '#ffffff', border: '1px solid #eee6df' }}>
                                            <Sparkles className="h-5 w-5" strokeWidth={2.5} />
                                        </div>
                                        <div className="min-w-0">
                                            <p className={styles.practiceTitle}>{item.topic}</p>
                                            <p className={styles.practiceMeta}>
                                                <span>{meta.name}</span>
                                                <span>·</span>
                                                <span>{item.questionCount} questions</span>
                                                <span>·</span>
                                                <span>{item.difficulty}</span>
                                                <span>·</span>
                                                <span>{relativeTime(item.createdAt)}</span>
                                            </p>
                                        </div>
                                    </div>
                                    <div className={styles.practiceActions}>
                                        <button
                                            className={styles.replayBtn}
                                            onClick={() => location.assign(`/learn/${item.subject}/quiz?from=quiz`)}
                                        >
                                            <Play className="size-4" />
                                            <span>Replay</span>
                                        </button>
                                        <button
                                            type="button"
                                            className={styles.deleteBtn}
                                            onClick={() => setPractice((p) => p.filter((x) => x.id !== item.id))}
                                            aria-label={`Delete ${item.topic}`}
                                        >
                                            <Trash2 className="size-4" />
                                            <span>Delete</span>
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
