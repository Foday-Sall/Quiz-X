import { APP_URL } from '../config';
import { type ReactNode, useEffect, useRef, useState } from 'react';

import '../css/landing/index.css';

export function LogoIcon() {
    return (
        <div className="logo-icon">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="3" y="3" width="18" height="18" rx="4" fill="var(--secondary)" stroke="var(--text)" strokeWidth="2" />
                <circle cx="12" cy="12" r="5" fill="var(--bg)" stroke="var(--text)" strokeWidth="2" />
                <circle cx="12" cy="12" r="2" fill="var(--primary)" />
            </svg>
        </div>
    );
}

export function Navbar() {
    // Static landing: no login state yet, so the logged-out buttons always show.
    const user = null as { name?: string; email: string } | null;
    const [menuOpen, setMenuOpen] = useState(false);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const userMenuRef = useRef<HTMLDivElement>(null);

    const userName = user?.name || user?.email || 'User';
    const userInitial = userName.charAt(0).toUpperCase();

    useEffect(() => {
        const onClick = (e: MouseEvent) => {
            if (!userMenuRef.current?.contains(e.target as Node)) setDropdownOpen(false);
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setDropdownOpen(false);
                setMenuOpen(false);
            }
        };
        document.addEventListener('click', onClick);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('click', onClick);
            document.removeEventListener('keydown', onKey);
        };
    }, []);

    // Close the mobile menu after tapping an in-page link (the original left it open).
    const closeMenu = () => setMenuOpen(false);

    return (
        <header className={`navbar animated-fade-in${menuOpen ? ' mobile-menu-open' : ''}`}>
            <div className="container nav-container">
                <a href="/" className="logo" aria-label="Quiz Gm Home">
                    <LogoIcon />
                    <span>quiz.gm</span>
                </a>

                <button
                    type="button"
                    className="nav-toggle"
                    aria-label="Toggle navigation menu"
                    aria-controls="site-navigation"
                    aria-expanded={menuOpen}
                    onClick={() => setMenuOpen((o) => !o)}
                >
                    <span></span>
                    <span></span>
                    <span></span>
                </button>

                <div className="nav-menu-panel" id="site-navigation">
                    <nav className="nav-links" aria-label="Main Navigation">
                        <a href="/#features" className="nav-link-desktop" onClick={closeMenu}>Features</a>
                        <a href="/#past-papers" className="nav-link-desktop" onClick={closeMenu}>Past Papers</a>
                        <a href="/#study-paths" className="nav-link-desktop" onClick={closeMenu}>Study Paths</a>
                        <a href="/#pricing" className="nav-link-desktop" onClick={closeMenu}>Pricing</a>
                        <a href="/about" className="nav-link-mobile">About Us</a>
                        <a href="mailto:support@quiz.gm" className="nav-link-mobile">Contact</a>
                        <a href="/privacy" className="nav-link-mobile">Terms &amp; Privacy</a>
                    </nav>

                    <div className="nav-actions">
                        {user ? (
                            <>
                                <a href={`${APP_URL}/dashboard`} className="btn-dashboard">Dashboard</a>
                                <div className="user-menu" ref={userMenuRef}>
                                    <button
                                        className="user-avatar"
                                        aria-label="User menu"
                                        aria-expanded={dropdownOpen}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setDropdownOpen((o) => !o);
                                        }}
                                    >
                                        <span>{userInitial}</span>
                                    </button>
                                    <div className={`user-dropdown${dropdownOpen ? ' open' : ''}`} role="menu">
                                        <div className="user-info">
                                            <span className="user-name">{userName}</span>
                                            <span className="user-email">{user.email}</span>
                                        </div>
                                        <a href={`${APP_URL}/dashboard`} className="dropdown-item" role="menuitem">Dashboard</a>
                                        <hr className="dropdown-divider" />
                                        <a href={`${APP_URL}/logout`} className="dropdown-item dropdown-signout" role="menuitem">
                                            Sign Out
                                        </a>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <>
                                <a href={`${APP_URL}/login`} className="btn-login">Log In</a>
                                <a href={`${APP_URL}/signup`} className="btn-primary-sm">Get Started</a>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
}

export function Footer() {
    return (
        <footer>
            <div className="container footer-container">
                <div className="footer-brand">
                    <a href="/" className="logo" aria-label="Quiz Gm Home">
                        <LogoIcon />
                        <span>quiz.gm</span>
                    </a>
                    <p className="footer-tagline">Improving GABECE Excellence.</p>
                </div>

                <nav className="footer-nav" aria-label="Footer Navigation">
                    <div className="footer-nav-group">
                        <h4>Platform</h4>
                        <a href="/about">About Us</a>
                        <a href="/privacy#privacy-policy">Privacy Policy</a>
                        <a href="/privacy#terms-of-service">Terms of Service</a>
                    </div>
                    <div className="footer-nav-group">
                        <h4>Contact</h4>
                        <a href="mailto:support@quiz.gm" className="footer-email-link">support@quiz.gm</a>
                        <a href="mailto:info@quiz.gm" className="footer-email-link">info@quiz.gm</a>
                    </div>
                </nav>

                <div className="footer-copyright">
                    <p>&copy; {new Date().getFullYear()} quiz.gm. All rights reserved.</p>
                </div>
            </div>
        </footer>
    );
}

/** Marks <html> as a landing page while mounted, so the landing's html/body rules
 *  (white background, smooth scroll, no sideways scroll) don't leak into the dashboard. */
function useLandingRoot() {
    useEffect(() => {
        const html = document.documentElement;
        html.classList.add('qz-landing-root');
        return () => html.classList.remove('qz-landing-root');
    }, []);
}

export function LandingLayout({ children }: { children: ReactNode }) {
    useLandingRoot();
    return (
        <div className="qz-landing">
            <div className="page-background">
                <div className="grid-overlay"></div>
                <div className="bold-geometric-accent shape-top-right"></div>
                <div className="bold-geometric-accent shape-bottom-left"></div>
            </div>
            <Navbar />
            <main>{children}</main>
            <Footer />
        </div>
    );
}

const BoldPattern = () => (
    <div className="bold-pattern">
        <svg viewBox="0 0 100 100">
            <path strokeDasharray="15 10" strokeWidth="10" stroke="#000" fill="none" d="M0,0 L100,0 L100,100 L0,100 Z"></path>
        </svg>
    </div>
);

const DOTS: [number, number][] = [
    [10, 10], [30, 10], [50, 10], [70, 10], [20, 20], [40, 20], [60, 20], [10, 30], [30, 30], [50, 30], [70, 30],
];

interface FeatureCardProps {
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

export function FeatureCard({ title, description, tag, tagStyle, variant = 'default', id, icon, iconStyle, visual, stamp, stampStyle, children }: FeatureCardProps) {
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
                    style={iconStyle ?? (isCube ? { backgroundColor: 'var(--accent)', borderColor: 'var(--text)' } : { backgroundColor: 'var(--text)' })}
                >
                    {icon}
                </div>
                <h3>{title}</h3>
                <p style={isCube ? { color: 'var(--text)' } : undefined}>{description}</p>
            </div>
            <div className="banner-visual">{visual}</div>
            {stamp && (
                <div className="stamp" style={stampStyle}>
                    <span className="stamp-text" style={isCube ? { color: 'var(--text)' } : undefined}>{stamp}</span>
                </div>
            )}
        </article>
    );
}
