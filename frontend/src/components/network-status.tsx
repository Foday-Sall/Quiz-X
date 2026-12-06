import { Gauge, Wifi, WifiOff, X } from 'lucide-react';
import { useState } from 'react';
import { type NetQuality, useNetwork } from '@/lib/net';

/** A small pill at the top of the screen: offline, slow connection, or back online. Mounted once in main.tsx. */
export function NetworkStatus() {
    const { quality, recovered } = useNetwork();
    if (quality === 'offline') {
        return (
            <div className="qx-net qx-net--offline" role="status">
                <WifiOff className="qx-net__icon" aria-hidden="true" />
                <span>
                    <strong>You're offline.</strong> Your progress is saved on this device.
                </span>
            </div>
        );
    }
    if (recovered) {
        return (
            <div className="qx-net qx-net--back" role="status">
                <Wifi className="qx-net__icon" aria-hidden="true" />
                <strong>Back online</strong>
            </div>
        );
    }
    // Keyed by quality so a dismissed "slow" pill comes back if the connection gets slow again later.
    return quality === 'slow' ? <SlowPill key={quality} quality={quality} /> : null;
}

function SlowPill({ quality }: { quality: NetQuality }) {
    const [hidden, setHidden] = useState(false);
    if (hidden || quality !== 'slow') return null;
    return (
        <div className="qx-net qx-net--slow" role="status">
            <Gauge className="qx-net__icon" aria-hidden="true" />
            <span>
                <strong>Slow connection.</strong> Things may take a little longer.
            </span>
            <button type="button" className="qx-net__close" aria-label="Hide" onClick={() => setHidden(true)}>
                <X className="size-4" />
            </button>
        </div>
    );
}
