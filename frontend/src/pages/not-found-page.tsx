import { Link } from 'react-router';
import { usePageMeta } from '@/hooks/use-page-meta';
import '@/styles/pages/not-found.css';

export default function NotFoundPage() {
    usePageMeta('404 - Page Not Found | Quiz Gm', "The page you're looking for doesn't exist or has been moved.");
    return (
        <div className="not-found-page">
            <div className="error-page">
                <div className="error-card">
                    <h1 className="error-number">404</h1>
                    <h2 className="error-title">Path Not Found</h2>
                    <p className="error-subtitle">The page you're looking for doesn't exist or has been moved.</p>
                    <Link to="/" className="btn-primary-lg">
                        Go Back Home
                    </Link>
                </div>
            </div>
        </div>
    );
}
