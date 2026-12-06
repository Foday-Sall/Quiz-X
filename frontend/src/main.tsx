import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { NetworkStatus } from '@/components/network-status';
import { Toaster } from '@/components/ui/toaster';
import { errorMessage, isConnectionProblem } from '@/lib/net';
import { toast } from '@/lib/toast';
import { router } from '@/router';
import '@/styles/feedback.css';

// Last safety net: a failed request nobody handled still gets a friendly message instead of failing silently.
window.addEventListener('unhandledrejection', (event) => {
    if (isConnectionProblem(event.reason)) toast.error(errorMessage(event.reason), { id: 'unhandled-network' });
});

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <RouterProvider router={router} />
        <NetworkStatus />
        <Toaster />
    </StrictMode>,
);
