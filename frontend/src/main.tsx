import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import About from './pages/About';
import Landing from './pages/Landing';
import Privacy from './pages/Privacy';

// Plain path routing: every link is a normal <a>, and nginx serves index.html for every path.
const ROUTES: Record<string, () => React.JSX.Element> = { '/': Landing, '/about': About, '/privacy': Privacy };
const path = window.location.pathname.replace(/\/+$/, '') || '/';
const Page = ROUTES[path] ?? Landing;

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <Page />
    </StrictMode>,
);
