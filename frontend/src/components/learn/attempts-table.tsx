import { FileText } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { subjectInfo } from '@/data/subjects';
import { pctOf } from '@/lib/format';
import { type Attempt } from '@/lib/progress';
import styles from './attempts-table.module.css';

const scorePct = (s: number, t: number) => pctOf(s, t);
const scoreTone = (s: number, t: number) => {
    const p = scorePct(s, t);
    const tone = p >= 80 ? styles.scoreBadgeSuccess : p >= 60 ? styles.scoreBadgeProgress : styles.scoreBadgeRetry;
    return `${styles.scoreBadge} ${tone}`;
};
const fullDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** Past paper results: a table on wider screens, cards on phones. */
export function AttemptsTable({ attempts }: { attempts: Attempt[] }) {
    return (
        <div className={`${styles.root} contents`}>
            <div id="attempts" className={styles.historySection}>
                <div className={styles.historyTitle}>
                    <span className={styles.historyTitleMark} aria-hidden="true" />
                    <span>Your Past Paper Attempts</span>
                </div>
                <div className={styles.historyShell}>
                    {attempts.length > 0 ? (
                        <>
                            <div className="hidden overflow-x-auto sm:block">
                                <div className="min-w-[480px]">
                                    <Table>
                                        <TableHeader>
                                            <TableRow className={`${styles.historyTableHead} hover:bg-transparent`}>
                                                <TableHead className={styles.historyHead}>Subject</TableHead>
                                                <TableHead className={styles.historyHead}>Score</TableHead>
                                                <TableHead className={styles.historyHead}>Date</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {attempts.map((a) => (
                                                <TableRow key={a.id} className={styles.historyRow}>
                                                    <TableCell>
                                                        <span className={styles.historySubject}>[{subjectInfo(a.subject).name}]</span>
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className={styles.scoreCell}>
                                                            <span className={scoreTone(a.score, a.totalQuestions)}>
                                                                {a.score}/{a.totalQuestions}
                                                            </span>
                                                            <span className={styles.scoreProgress}>
                                                                <span style={{ width: `${scorePct(a.score, a.totalQuestions)}%` }} />
                                                            </span>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className={styles.historyDate}>
                                                        <div className="flex items-center justify-end gap-2">
                                                            <span>{fullDate(a.completedAt)}</span>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            </div>
                            <div className={`${styles.historyMobileList} sm:hidden`}>
                                {attempts.map((a) => (
                                    <div key={a.id} className={styles.historyMobileCard}>
                                        <div className="flex items-center justify-between gap-3">
                                            <span className={`${styles.historySubject} truncate`}>[{subjectInfo(a.subject).name}]</span>
                                            <div className={styles.scoreCell}>
                                                <span className={scoreTone(a.score, a.totalQuestions)}>
                                                    {a.score}/{a.totalQuestions}
                                                </span>
                                                <span className={styles.scoreProgress}>
                                                    <span style={{ width: `${scorePct(a.score, a.totalQuestions)}%` }} />
                                                </span>
                                            </div>
                                        </div>
                                        <p className={styles.historyDate}>{fullDate(a.completedAt)}</p>
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : (
                        <div className={styles.historyEmpty}>
                            <FileText className={styles.historyEmptyIcon} strokeWidth={2.2} />
                            <h3>No quiz attempts yet</h3>
                            <p>Take your first quiz to see your results here.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
