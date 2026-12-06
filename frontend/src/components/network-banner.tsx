import { Gauge, WifiOff } from 'lucide-react';
import { useConnection } from '@/hooks/use-connection';
import styles from './network-banner.module.css';

/** A slim bar at the top of the screen while offline or on a slow connection. Hidden when all is well. */
export function NetworkBanner() {
    const { online, slow } = useConnection();
    if (online && !slow) return null;

    const offline = !online;
    return (
        <div role="status" aria-live="polite" className={`${styles.banner} ${offline ? styles.offline : styles.slow}`}>
            {offline ? <WifiOff className={styles.icon} aria-hidden="true" /> : <Gauge className={styles.icon} aria-hidden="true" />}
            <span>{offline ? "You're offline. Changes will sync when you reconnect." : 'Slow connection. Pages may take a moment.'}</span>
        </div>
    );
}
