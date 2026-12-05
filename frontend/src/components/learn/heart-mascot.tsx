/** The fluffy heart mascot on the welcome card. */
export function HeartMascot() {
    return (
        <svg viewBox="0 0 100 100" className="h-20 w-20 md:h-24 md:w-24" aria-hidden="true">
            <defs>
                <filter id="fur" x="-20%" y="-20%" width="140%" height="140%">
                    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" />
                    <feDisplacementMap in="SourceGraphic" scale="6" />
                </filter>
            </defs>
            <path
                filter="url(#fur)"
                fill="#ff3e00"
                d="M50 86 C20 64 8 48 8 32 C8 18 19 9 31 9 C40 9 46 14 50 21 C54 14 60 9 69 9 C81 9 92 18 92 32 C92 48 80 64 50 86 Z"
            />
            <circle cx="38" cy="40" r="5" fill="#fff" />
            <circle cx="62" cy="40" r="5" fill="#fff" />
            <circle cx="39" cy="41" r="2.6" fill="#050505" />
            <circle cx="63" cy="41" r="2.6" fill="#050505" />
            <path d="M42 54 Q50 61 58 54" stroke="#050505" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
    );
}
