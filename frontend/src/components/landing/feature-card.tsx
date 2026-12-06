import { type ReactNode } from 'react';

const BoldPattern = () => (
    <div className="bold-pattern">
        <svg viewBox="0 0 100 100">
            <path strokeDasharray="15 10" strokeWidth="10" stroke="#000" fill="none" d="M0,0 L100,0 L100,100 L0,100 Z"></path>
        </svg>
    </div>
);

const DOTS: [number, number][] = [
    [10, 10],
    [30, 10],
    [50, 10],
    [70, 10],
    [20, 20],
    [40, 20],
    [60, 20],
    [10, 30],
    [30, 30],
    [50, 30],
    [70, 30],
];

export interface FeatureCardProps {
    title: string;
    description: ReactNode;
    tag?: string;
    tagStyle?: React.CSSProperties;
    variant?: 'default' | 'feature-card-white' | 'study-paths' | 'subject-cube';
    id?: string;
    icon?: ReactNode;
    iconStyle?: React.CSSProperties;
    visual?: ReactNode;
    stamp?: string;
    stampStyle?: React.CSSProperties;
    children?: ReactNode;
}

export function FeatureCard({
    title,
    description,
    tag,
    tagStyle,
    variant = 'default',
    id,
    icon,
    iconStyle,
    visual,
    stamp,
    stampStyle,
    children,
}: FeatureCardProps) {
    if (variant === 'default' || variant === 'feature-card-white') {
        const cls = variant === 'default' ? 'card card-neo-brutal' : 'card feature-card-white';
        const defaultBg = variant === 'default' ? 'var(--primary)' : 'var(--secondary)';
        return (
            <article className={cls} id={id}>
                <div className="card-pattern-grid"></div>
                <div className="card-overlay-dots"></div>
                <BoldPattern />
                <div className="card-title-area" style={tagStyle ?? { background: defaultBg }}>
                    <span>{title}</span>
                    {tag && <span className="card-tag">{tag}</span>}
                </div>
                <div className="card-body">
                    <p className="card-description">{description}</p>
                    {children}
                </div>
                <div className="dots-pattern">
                    <svg viewBox="0 0 80 40">
                        {DOTS.map(([cx, cy]) => (
                            <circle key={`${cx}-${cy}`} fill="#000" r="3" cy={cy} cx={cx}></circle>
                        ))}
                    </svg>
                </div>
                <div className="accent-shape"></div>
                <div className="corner-slice"></div>
            </article>
        );
    }

    const isCube = variant === 'subject-cube';
    return (
        <article className={`card ${isCube ? 'subject-cube-banner' : 'study-paths-banner'}`} id={id}>
            <div className="card-pattern-grid"></div>
            <div className="card-overlay-dots"></div>
            <BoldPattern />
            <div className="banner-content" style={isCube ? { color: 'var(--text)' } : undefined}>
                <div
                    className="banner-icon-wrapper"
                    style={
                        iconStyle ??
                        (isCube ? { backgroundColor: 'var(--accent)', borderColor: 'var(--text)' } : { backgroundColor: 'var(--text)' })
                    }
                >
                    {icon}
                </div>
                <h3>{title}</h3>
                <p style={isCube ? { color: 'var(--text)' } : undefined}>{description}</p>
            </div>
            <div className="banner-visual">{visual}</div>
            {stamp && (
                <div className="stamp" style={stampStyle}>
                    <span className="stamp-text" style={isCube ? { color: 'var(--text)' } : undefined}>
                        {stamp}
                    </span>
                </div>
            )}
        </article>
    );
}
