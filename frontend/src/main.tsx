import { lazy, StrictMode, Suspense, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { signOut } from './lib/demo-auth';

// Plain path routing: links are normal <a> tags and nginx serves index.html for every path.
// Each page is its own chunk, so its CSS loads only on that page.
const ROUTES: Record<string, () => Promise<{ default: ComponentType<Record<string, unknown>> }>> = {
    '/': () => import('./pages/Landing'),
    '/about': () => import('./pages/About'),
    '/privacy': () => import('./pages/Privacy'),
    '/login': () => import('./pages/auth/Login'),
    '/signup': () => import('./pages/auth/Signup'),
    '/forgot-password': () => import('./pages/auth/ForgotPassword'),
    '/learn': () => import('./pages/learn/Learn'),
};

const path = window.location.pathname.replace(/\/+$/, '') || '/';

if (path === '/logout') {
    signOut();
    window.location.replace('/');
} else {
    // /learn/:subject and /learn/:subject/quiz
    const learnMatch = path.match(/^\/learn\/([a-z-]+)(\/quiz)?$/);
    const props: Record<string, unknown> = learnMatch ? { subject: learnMatch[1] } : {};
    const loader = learnMatch
        ? learnMatch[2]
            ? () => import('./pages/learn/QuizPlay')
            : () => import('./pages/learn/Subject')
        : (ROUTES[path] ?? ROUTES['/']);
    const Page = lazy(loader as (typeof ROUTES)[string]);

    createRoot(document.getElementById('root')!).render(
        <StrictMode>
            <Suspense fallback={null}>
                <Page {...props} />
            </Suspense>
        </StrictMode>,
    );
}
