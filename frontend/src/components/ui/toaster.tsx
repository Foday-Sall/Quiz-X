import { AlertTriangle, CheckCircle2, Info, Loader2, OctagonAlert, X } from 'lucide-react';
import { toast, type ToastTone, useToasts } from '@/lib/toast';

const ICONS: Record<ToastTone, typeof Info> = {
    info: Info,
    success: CheckCircle2,
    warning: AlertTriangle,
    error: OctagonAlert,
    loading: Loader2,
};

/** Material-style snackbars. Mounted once in main.tsx; show one with toast.success(...) etc. */
export function Toaster() {
    const items = useToasts();
    return (
        <div className="qx-toaster" aria-live="polite" aria-relevant="additions">
            {items.map((item) => {
                const Icon = ICONS[item.tone];
                return (
                    <div key={item.id} role={item.tone === 'error' ? 'alert' : 'status'} className={`qx-toast qx-toast--${item.tone}`}>
                        <Icon className={`qx-toast__icon ${item.tone === 'loading' ? 'animate-spin' : ''}`} aria-hidden="true" />
                        <div className="qx-toast__text">
                            <p className="qx-toast__title">{item.title}</p>
                            {item.description && <p className="qx-toast__desc">{item.description}</p>}
                        </div>
                        {item.action && (
                            <button
                                type="button"
                                className="qx-toast__action"
                                onClick={() => {
                                    toast.dismiss(item.id);
                                    item.action?.onClick();
                                }}
                            >
                                {item.action.label}
                            </button>
                        )}
                        {item.tone !== 'loading' && (
                            <button type="button" className="qx-toast__close" aria-label="Dismiss" onClick={() => toast.dismiss(item.id)}>
                                <X className="size-4" />
                            </button>
                        )}
                    </div>
                );
            })}
        </div>
    );
}
