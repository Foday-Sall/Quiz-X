/**
 * Shown while a page's code downloads. Pure CSS timing, so it costs nothing on fast connections:
 * the top bar appears after 150 ms, the spinner after 600 ms, and a "slow connection" hint after 4 s.
 */
export function PageLoader() {
    return (
        <div className="qx-loader" role="progressbar" aria-busy="true" aria-label="Loading page">
            <div className="qx-loader__bar" />
            <div className="qx-loader__center">
                <span className="qx-loader__spinner" aria-hidden="true" />
                <p className="qx-loader__slow">Still loading. Your connection seems slow, hang on…</p>
            </div>
        </div>
    );
}
