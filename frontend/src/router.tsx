import { lazy, type ReactNode, Suspense } from 'react';
import { createBrowserRouter, Navigate, useParams, useSearchParams } from 'react-router';
import { readPaperCache } from '@/lib/papers';
import { PageLoader } from '@/components/page-loader';
import { RequireAuth } from '@/components/require-auth';
import { RouteError } from '@/components/route-error';

// Each page is its own chunk, so a page's CSS only loads when that page is visited.
const LandingPage = lazy(() => import('@/pages/landing-page'));
const AboutPage = lazy(() => import('@/pages/about-page'));
const PrivacyPage = lazy(() => import('@/pages/privacy-page'));
const NotFoundPage = lazy(() => import('@/pages/not-found-page'));
const LogoutPage = lazy(() => import('@/pages/logout-page'));
const LoginPage = lazy(() => import('@/pages/auth/login-page'));
const SignupPage = lazy(() => import('@/pages/auth/signup-page'));
const ForgotPasswordPage = lazy(() => import('@/pages/auth/forgot-password-page'));
const LearnPage = lazy(() => import('@/pages/learn/learn-page'));
const SubjectPage = lazy(() => import('@/pages/learn/subject-page'));
const QuizPage = lazy(() => import('@/pages/learn/quiz-page'));
const PapersPage = lazy(() => import('@/pages/learn/papers-page'));

// A past paper plays in the original quiz once a paper is picked; without one, send the player to the chooser.
function QuizEntry() {
    const { subject = '' } = useParams();
    const [search] = useSearchParams();
    const paperId = search.get('paper') ?? '';
    if (search.get('mode') === 'past-paper' && !(paperId && readPaperCache(paperId))) {
        return <Navigate to={`/learn/papers/${subject}`} replace />;
    }
    return <QuizPage />;
}

// While a page downloads (slow connections), show a progress bar instead of a blank screen.
const page = (element: ReactNode) => <Suspense fallback={<PageLoader />}>{element}</Suspense>;
const authed = (element: ReactNode) => page(<RequireAuth>{element}</RequireAuth>);

const routes = [
    { path: '/', element: page(<LandingPage />) },
    { path: '/about', element: page(<AboutPage />) },
    { path: '/privacy', element: page(<PrivacyPage />) },
    { path: '/login', element: page(<LoginPage />) },
    { path: '/signup', element: page(<SignupPage />) },
    { path: '/forgot-password', element: page(<ForgotPasswordPage />) },
    { path: '/logout', element: page(<LogoutPage />) },
    { path: '/learn', element: authed(<LearnPage />) },
    { path: '/learn/:subject', element: authed(<SubjectPage />) },
    { path: '/learn/:subject/quiz', element: authed(<QuizEntry />) },
    { path: '/learn/papers/:subject', element: authed(<PapersPage />) },
    { path: '*', element: page(<NotFoundPage />) },
];

export const router = createBrowserRouter(routes.map((route) => ({ ...route, errorElement: <RouteError /> })));
