import { Check } from 'lucide-react';
import { type KeyboardEvent, useRef } from 'react';

export interface SegmentOption<T extends string> {
    value: T;
    label: string;
}

/** Material 3 segmented button: a single-choice picker with a check mark on the chosen segment. Arrow keys move the choice. */
export function SegmentedButton<T extends string>({
    value,
    onChange,
    options,
    label,
}: {
    value: T;
    onChange: (value: T) => void;
    options: SegmentOption<T>[];
    label: string;
}) {
    const refs = useRef<(HTMLButtonElement | null)[]>([]);

    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const current = options.findIndex((o) => o.value === value);
        const next = (current + (e.key === 'ArrowRight' ? 1 : -1) + options.length) % options.length;
        onChange(options[next].value);
        refs.current[next]?.focus();
    };

    return (
        <div role="radiogroup" aria-label={label} className="qx-seg" onKeyDown={onKeyDown}>
            {options.map((option, i) => {
                const on = option.value === value;
                return (
                    <button
                        key={option.value}
                        ref={(el) => {
                            refs.current[i] = el;
                        }}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        tabIndex={on ? 0 : -1}
                        data-on={on ? '' : undefined}
                        className="qx-seg__btn"
                        onClick={() => onChange(option.value)}
                    >
                        <Check className="qx-seg__check" aria-hidden="true" />
                        <span className="qx-seg__label">{option.label}</span>
                    </button>
                );
            })}
        </div>
    );
}
