import { useEffect, useState } from 'react';
import { Spinner } from '@/components/ui/spinner';
import { completeGoogleSignIn } from '@/lib/auth';

/** Google sign-in lands here with a one-time code. We trade it for the login token, then go to the app. */
export default function GoogleCallbackPage() {
    const [error, setError] = useState('');

    useEffect(() => {
        const code = new URLSearchParams(window.location.search).get('code') ?? '';
        if (!/^[a-f0-9]{48}$/.test(code)) {
            window.location.replace('/login?error=google');
            return;
        }
        completeGoogleSignIn(code).then((err) => {
            if (err) {
                setError(err);
                window.setTimeout(() => window.location.replace('/login?error=google'), 1500);
                return;
            }
            window.location.replace('/learn');
        });
    }, []);

    return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-6 text-center">
            <Spinner />
            <p className="text-sm text-gray-600">{error || 'Signing you in with Google...'}</p>
        </div>
    );
}
