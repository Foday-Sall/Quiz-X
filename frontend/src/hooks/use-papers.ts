import { useEffect, useState } from 'react';
import { userMessage } from '@/lib/network';
import { fetchPapers, type PaperSummary } from '@/lib/papers';

export function usePapers(slug: string) {
    const [papers, setPapers] = useState<PaperSummary[] | null>(null);
    const [error, setError] = useState('');
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let alive = true;
        fetchPapers(slug)
            .then((rows) => alive && setPapers(rows))
            .catch((e: unknown) => alive && setError(userMessage(e)));
        return () => {
            alive = false;
        };
    }, [slug, attempt]);

    const retry = () => {
        setError('');
        setPapers(null);
        setAttempt((n) => n + 1);
    };

    return { papers, error, retry };
}
