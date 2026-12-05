import { type ReactNode } from 'react';

export function Scope({ name, children }: { name: string; children: ReactNode }) {
    return <div className={`learn-${name} contents`}>{children}</div>;
}
