import { lazy, type ReactNode, Suspense } from 'react';
import { createBrowserRouter } from 'react-router';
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

const page = (element: ReactNode) => <Suspense fallback={null}>{element}</Suspense>;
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
    { path: '/learn/:subject/quiz', element: authed(<QuizPage />) },
    { path: '*', element: page(<NotFoundPage />) },
];

export const router = createBrowserRouter(routes.map((route) => ({ ...route, errorElement: <RouteError /> })));
