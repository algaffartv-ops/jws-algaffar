import React from 'react';
import { ToggleLeft, ToggleRight } from 'lucide-react';

export type ToggleSwitchVariant = 'switch' | 'row' | 'pill';
export type ToggleSwitchSize = 'sm' | 'md';

export interface ToggleSwitchProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label?: React.ReactNode;
    description?: React.ReactNode;
    variant?: ToggleSwitchVariant;
    size?: ToggleSwitchSize;
    activeText?: string;
    inactiveText?: string;
    accentColor?: 'accent' | 'emerald' | 'amber';
    disabled?: boolean;
    className?: string;
    ariaLabel?: string;
}

const ACTIVE_BG: Record<NonNullable<ToggleSwitchProps['accentColor']>, string> = {
    accent: 'bg-[var(--color-accent)]',
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
};

/**
 * Semantic, TV D-Pad focusable toggle switch unifying all 4 legacy toggle styles.
 * Always renders a native <button type="button" role="switch"> so spatialNavigation.ts
 * and Golden Amber focus rings work consistently.
 */
export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
    checked,
    onChange,
    label,
    description,
    variant = 'switch',
    size = 'md',
    activeText = 'AKTIF',
    inactiveText = 'NONAKTIF',
    accentColor = 'emerald',
    disabled = false,
    className = '',
    ariaLabel,
}) => {
    if (variant === 'pill') {
        return (
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                aria-label={ariaLabel || (typeof label === 'string' ? label : undefined)}
                disabled={disabled}
                onClick={() => onChange(!checked)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    checked
                        ? `${ACTIVE_BG[accentColor]} text-white shadow-sm`
                        : 'bg-[var(--color-bg-secondary)] text-[var(--color-text-secondary)] border border-[var(--color-border)] hover:text-[var(--color-text-primary)]'
                } ${className}`}
            >
                {label ?? (checked ? activeText : inactiveText)}
            </button>
        );
    }

    if (variant === 'row') {
        return (
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                aria-label={ariaLabel || (typeof label === 'string' ? label : undefined)}
                disabled={disabled}
                onClick={() => onChange(!checked)}
                className={`flex items-center gap-3 w-full p-3 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] hover:bg-[var(--color-bg-secondary)] transition-all text-left cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${className}`}
            >
                {checked ? (
                    <ToggleRight className="w-8 h-8 text-emerald-500 shrink-0" />
                ) : (
                    <ToggleLeft className="w-8 h-8 text-[var(--color-text-secondary)] shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                    {label && (
                        <span
                            className={`block font-medium ${
                                checked
                                    ? 'text-[var(--color-text-primary)]'
                                    : 'text-[var(--color-text-secondary)]'
                            }`}
                        >
                            {label}
                        </span>
                    )}
                    {description && (
                        <span className="block text-xs text-[var(--color-text-secondary)] mt-0.5">
                            {description}
                        </span>
                    )}
                </div>
            </button>
        );
    }

    // Default: tactile sliding knob switch (always focusable <button>)
    const trackClass = size === 'sm' ? 'w-9 h-5 p-0.5' : 'w-12 h-6 p-1';
    const knobClass = size === 'sm' ? 'w-4 h-4' : 'w-4 h-4';
    const knobTranslate = size === 'sm' ? (checked ? 'translate-x-4' : 'translate-x-0') : checked ? 'translate-x-6' : 'translate-x-0';

    const switchButton = (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={ariaLabel || (typeof label === 'string' ? label : 'Toggle')}
            disabled={disabled}
            onClick={() => onChange(!checked)}
            className={`relative inline-flex items-center rounded-full transition-colors cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed ${trackClass} ${
                checked ? ACTIVE_BG[accentColor] : 'bg-[var(--color-border)]'
            } ${!label && !description ? className : ''}`}
        >
            <span
                className={`block rounded-full bg-white shadow transition-transform ${knobClass} ${knobTranslate}`}
            />
        </button>
    );

    if (!label && !description) {
        return switchButton;
    }

    return (
        <div className={`flex items-center justify-between gap-4 ${className}`}>
            <div className="min-w-0">
                {label && <div className="font-medium text-[var(--color-text-primary)]">{label}</div>}
                {description && <div className="text-sm text-[var(--color-text-secondary)]">{description}</div>}
            </div>
            {switchButton}
        </div>
    );
};
