import { useEffect, useState } from 'react';

type NetworkInfo = { effectiveType?: string; saveData?: boolean; addEventListener?: (type: string, fn: () => void) => void; removeEventListener?: (type: string, fn: () => void) => void };

function readSlow(): boolean {
    const connection = (navigator as Navigator & { connection?: NetworkInfo }).connection;
    if (!connection) return false;
    return connection.saveData === true || ['slow-2g', '2g', '3g'].includes(connection.effectiveType ?? '');
}

/** Whether the browser is online, and whether the connection looks slow (2G/3G or data saver). */
export function useConnection() {
    const [online, setOnline] = useState(() => navigator.onLine);
    const [slow, setSlow] = useState(readSlow);

    useEffect(() => {
        const update = () => {
            setOnline(navigator.onLine);
            setSlow(readSlow());
        };
        const connection = (navigator as Navigator & { connection?: NetworkInfo }).connection;
        window.addEventListener('online', update);
        window.addEventListener('offline', update);
        connection?.addEventListener?.('change', update);
        return () => {
            window.removeEventListener('online', update);
            window.removeEventListener('offline', update);
            connection?.removeEventListener?.('change', update);
        };
    }, []);

    return { online, slow };
}
