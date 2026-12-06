import { useEffect } from 'react';
import { signOut } from '@/lib/auth';

export default function LogoutPage() {
    useEffect(() => {
        signOut();
        window.location.replace('/');
    }, []);
    return null;
}
