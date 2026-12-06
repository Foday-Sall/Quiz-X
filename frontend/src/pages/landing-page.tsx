import { useEffect, useRef } from 'react';
import { FeatureCard } from '@/components/landing/feature-card';
import { LandingLayout } from '@/components/landing/landing-layout';

function ExamAnimation() {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let anim: { destroy: () => void } | undefined;
        let cancelled = false;
        import('lottie-web').then(({ default: lottie }) => {
            if (cancelled || !ref.current) return;
            const a = lottie.loadAnimation({
                container: ref.current,
                renderer: 'canvas',
                loop: true,
                autoplay: true,
                path: '/Exams.json',
                rendererSettings: { preserveAspectRatio: 'xMidYMid meet' },
            });
            a.addEventListener('data_failed', () => console.error('Landing animation failed to load.'));
            anim = a;
        });
        return () => {
            cancelled = true;
            anim?.destroy();
        };
    }, []);

    return <div id="exam-animation" ref={ref} aria-hidden="true"></div>;
}

function Hero() {
    return (
        <section className="hero" aria-label="Introduction">
            <div className="container hero-container">
                <div className="hero-content animated-slide-up">
                    <div className="pill-badge" role="status">
                        <span className="badge-dot"></span>
                        <span className="badge-text">NEXT-GEN STUDY PLATFORM</span>
                    </div>
                    <h1>
                        Master Your <span className="highlight-text">GABECE Exams</span> <br />
                        with AI Study Tools
                    </h1>
                    <p className="hero-subtitle">
                        An AI-powered study platform for Gambian students preparing for the GABECE exam. Generate custom quizzes, access 10+
                        years of past papers, and follow personalized study paths designed for student success. Stop memorizing, start
                        understanding.
                    </p>
                    <div className="hero-ctas">
                        <a href="#features" className="btn-primary-lg">
                            Start Studying for Free <span className="arrow">&rarr;</span>
                        </a>
                        {/* Bug fix: "View Demo" pointed at "#" and did nothing; it now scrolls to the preview card. */}
                        <a href="#features" className="btn-secondary-lg">
                            View Demo
                        </a>
                    </div>
                </div>

                <div className="hero-visual animated-slide-up" style={{ animationDelay: '0.15s' }}>
                    <figure className="card hero-animation-container">
                        <div className="card-pattern-grid"></div>
                        <div className="card-overlay-dots"></div>
                        <div className="bold-pattern">
                            <svg viewBox="0 0 100 100">
                                <path
                                    strokeDasharray="15 10"
                                    strokeWidth="10"
                                    stroke="#000"
                                    fill="none"
                                    d="M0,0 L100,0 L100,100 L0,100 Z"
                                ></path>
                            </svg>
                        </div>
                        <ExamAnimation />
                        <figcaption className="sr-only">Animated study preview showing a student practicing quiz sheets.</figcaption>
                        <div className="corner-slice"></div>
                        <div className="accent-shape"></div>
                    </figure>
                </div>
            </div>
        </section>
    );
}

export default function LandingPage() {
    return (
        <LandingLayout>
            <Hero />

            <section id="features" className="features-section" aria-label="Key Features">
                <div className="container">
                    <div className="section-header">
                        <h2>Everything you need to excel</h2>
                        <p>Powerful tools designed specifically for the West African academic curriculum.</p>
                    </div>

                    <div className="features-grid">
                        <FeatureCard
                            title="GABECE Revision"
                            tag="Preview only"
                            tagStyle={{ background: 'var(--primary)' }}
                            description="See how QuizGM creates a custom practice sheet. Sign in to create a real one."
                        >
                            <div
                                className="card-preview-panel"
                                role="img"
                                aria-label="Preview only. Sign in to create a custom GABECE practice sheet."
                            >
                                <span className="card-preview-label">PREVIEW ONLY</span>
                                <p>
                                    Choose a topic like <strong>Fractions</strong> and your custom practice sheet appears in your account.
                                </p>
                                <span className="card-preview-hint">Sign in to try it</span>
                            </div>
                        </FeatureCard>

                        <FeatureCard
                            id="past-papers"
                            title="Past Papers"
                            tag="Library"
                            tagStyle={{ background: 'var(--secondary)' }}
                            description="Massive database of verified past papers with comprehensive, detailed step-by-step calculations and grammar explanations."
                        >
                            <div className="feature-grid">
                                <div className="feature-item">
                                    <div className="feature-icon" style={{ background: 'var(--accent)' }}>
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--text)" strokeWidth="2">
                                            <path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253" />
                                        </svg>
                                    </div>
                                    <span className="feature-text">Verified Papers</span>
                                </div>
                                <div className="feature-item">
                                    <div className="feature-icon" style={{ background: 'var(--primary)' }}>
                                        <svg viewBox="0 0 24 24">
                                            <path d="M12,17.56L16.07,16.43L16.62,10.33H9.38L9.2,8.3H16.8L17,6.31H7L7.56,12.32H14.45L14.22,14.9L12,15.5L9.78,14.9L9.64,13.24H7.64L7.93,16.43L12,17.56M4.07,3H19.93L18.5,19.2L12,21L5.5,19.2L4.07,3Z"></path>
                                        </svg>
                                    </div>
                                    <span className="feature-text">Step-by-step</span>
                                </div>
                            </div>
                            <div className="card-actions" style={{ marginTop: '0.5rem', paddingTop: '0.8rem' }}>
                                <div className="price">
                                    <span className="price-currency"></span>Free
                                    <span className="price-period">to start</span>
                                </div>
                                {/* Bug fix: "Browse Library" pointed at "#"; it now opens sign-up. */}
                                <a href="/signup" className="card-button" style={{ textDecoration: 'none' }}>
                                    Browse Library
                                </a>
                            </div>
                        </FeatureCard>

                        <FeatureCard
                            id="study-paths"
                            title="Smart Study Paths"
                            description="AI-driven roadmaps that adapt to your strengths and weaknesses. Focus your time exactly where it's needed most to maximize your grade potential."
                            variant="study-paths"
                            iconStyle={{ backgroundColor: 'var(--text)' }}
                            icon={
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--bg)" strokeWidth="3">
                                    <path d="M9 18l6-6-6-6" />
                                </svg>
                            }
                            visual={
                                <div className="banner-visual">
                                    <div className="progress-panel-ui">
                                        <div className="progress-row">
                                            <span className="progress-title">Algebraic Processes</span>
                                            <span className="progress-percent">78%</span>
                                        </div>
                                        <div className="bar-background">
                                            <div className="bar-fill" style={{ width: '78%' }}></div>
                                        </div>
                                        <div className="progress-row">
                                            <span className="progress-sub">Status: Accelerating</span>
                                            <span className="progress-badge">+12 pts</span>
                                        </div>
                                    </div>
                                </div>
                            }
                        />

                        <FeatureCard
                            id="core-subjects"
                            title="AI-Assisted Core Learning"
                            description={
                                <>
                                    Conquer <strong>Maths, English, Science, and SES</strong> through guided mock tests. Whenever you are
                                    stuck, <strong>ask our smart AI tutor</strong> to break down the answers and help you study faster.
                                </>
                            }
                            variant="subject-cube"
                            iconStyle={{ backgroundColor: 'var(--accent)', borderColor: 'var(--text)' }}
                            stamp="AI Smart"
                            stampStyle={{ borderColor: 'rgba(0, 0, 0, 0.3)' }}
                            icon={
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--text)" strokeWidth="2.5">
                                    <path d="M12 2a2 2 0 0 1 2 2c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2zm0 18a2 2 0 0 1-2-2c0-1.1.9-2 2-2s2 .9 2 2-.9 2-2 2zM5.5 10A2.5 2.5 0 0 1 8 7.5h8A2.5 2.5 0 0 1 18.5 10v4A2.5 2.5 0 0 1 16 16.5H8A2.5 2.5 0 0 1 5.5 14v-4z" />
                                </svg>
                            }
                            visual={
                                <div className="banner-visual">
                                    <iframe
                                        src="/3dcube.html"
                                        className="cube-iframe"
                                        title="3D Subjects Cube"
                                        style={{ overflow: 'hidden' }}
                                    ></iframe>
                                </div>
                            }
                        />
                    </div>
                </div>
            </section>

            <section className="cta-banner-section" id="pricing">
                <div className="container text-center">
                    <h2>Ready to ace your exams?</h2>
                    <p>Join thousands of students excelling in their exams with smarter, data-driven study tools.</p>
                    <a href="/signup" className="btn-primary-lg">
                        Get Started for Free
                    </a>
                </div>
            </section>
        </LandingLayout>
    );
}
