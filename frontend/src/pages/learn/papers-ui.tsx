export const PAGE = "min-h-screen bg-[#f8f9fb] font-['Google_Sans','Roboto',system-ui,sans-serif] text-[#202124]";
export const CARD = 'rounded-2xl border border-[#dadce0] bg-white shadow-[0_1px_2px_rgba(60,64,67,0.08)]';
export const HOVER_CARD = 'transition hover:shadow-[0_2px_8px_rgba(60,64,67,0.16)] active:scale-[0.99] disabled:opacity-60';
export const TEXT_BUTTON = 'text-sm font-medium text-[#1a73e8] hover:underline';

const PRIMARY_BUTTON =
    'rounded-full bg-[#1a73e8] px-6 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#1765cc]';
const GHOST_BUTTON = 'rounded-full px-6 py-2.5 text-sm font-medium text-[#1a73e8] transition hover:bg-[#e8f0fe]';

export function ComingSoon({ title = 'Theory papers are coming soon', onBack }: { title?: string; onBack: () => void }) {
    return (
        <section className={`${CARD} p-8 text-center`}>
            <p className="text-base font-medium text-[#202124]">{title}</p>
            <p className="mt-1 text-sm text-[#5f6368]">Practise the WASSCE objective papers for now.</p>
            <button type="button" onClick={onBack} className={`mt-5 ${PRIMARY_BUTTON}`}>
                Back
            </button>
        </section>
    );
}

export function Notice({ text, onBack, onRetry }: { text: string; onBack: () => void; onRetry?: () => void }) {
    return (
        <section className={`${CARD} p-8 text-center`} role="alert">
            <p className="text-sm text-[#5f6368]">{text}</p>
            <div className="mt-5 flex items-center justify-center gap-3">
                {onRetry && (
                    <button type="button" onClick={onRetry} className={PRIMARY_BUTTON}>
                        Try again
                    </button>
                )}
                <button type="button" onClick={onBack} className={GHOST_BUTTON}>
                    Back
                </button>
            </div>
        </section>
    );
}

export function Loading() {
    return (
        <div className="grid grid-cols-2 gap-3" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-2xl bg-[#e8eaed]" />
            ))}
        </div>
    );
}
