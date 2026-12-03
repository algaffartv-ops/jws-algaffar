import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

export type NumberStepperVariant = 'row' | 'compact' | 'stacked';

export interface NumberStepperProps {
    value: number;
    onChange: (value: number) => void;
    label?: React.ReactNode;
    unit?: string;
    icon?: React.ReactNode;
    min?: number;
    max?: number;
    step?: number;
    precision?: number;
    debounceMs?: number;
    variant?: NumberStepperVariant;
    colorizeSigned?: boolean;
    disabled?: boolean;
    placeholder?: string;
    showStepButtons?: boolean;
    className?: string;
}

const clampValue = (val: number, min?: number, max?: number, precision = 0): number => {
    let next = val;
    if (min !== undefined && next < min) next = min;
    if (max !== undefined && next > max) next = max;
    if (precision > 0) {
        const factor = Math.pow(10, precision);
        next = Math.round(next * factor) / factor;
    }
    return next;
};

export const NumberStepper: React.FC<NumberStepperProps> = ({
    value,
    onChange,
    label,
    unit,
    icon,
    min,
    max,
    step = 1,
    precision = 0,
    debounceMs = 0,
    variant = 'row',
    colorizeSigned = false,
    disabled = false,
    placeholder,
    showStepButtons = true,
    className = '',
}) => {
    const [localValue, setLocalValue] = useState<string | number>(value);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        setLocalValue(value);
    }, [value]);

    useEffect(() => {
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, []);

    const parseNumeric = (raw: string | number): number => {
        if (typeof raw === 'number') return raw;
        const parsed = precision > 0 ? parseFloat(raw) : parseInt(raw, 10);
        return Number.isNaN(parsed) ? 0 : parsed;
    };

    const currentNumeric = parseNumeric(localValue);

    const handleStep = (delta: number) => {
        if (disabled) return;
        const next = clampValue(currentNumeric + delta, min, max, precision);
        setLocalValue(next);
        if (timerRef.current) clearTimeout(timerRef.current);
        onChange(next);
    };

    const handleInputChange = (raw: string) => {
        setLocalValue(raw);
        if (timerRef.current) clearTimeout(timerRef.current);

        const commit = () => {
            const parsed = precision > 0 ? parseFloat(raw) : parseInt(raw, 10);
            if (Number.isNaN(parsed)) {
                if (raw.trim() === '') onChange(clampValue(0, min, max, precision));
                return;
            }
            onChange(clampValue(parsed, min, max, precision));
        };

        if (debounceMs > 0) {
            timerRef.current = setTimeout(commit, debounceMs);
        } else {
            commit();
        }
    };

    const signedTextColor = colorizeSigned
        ? currentNumeric > 0
            ? 'text-green-500'
            : currentNumeric < 0
              ? 'text-red-500'
              : 'text-[var(--color-text-primary)]'
        : 'text-[var(--color-text-primary)]';

    if (variant === 'compact') {
        return (
            <div
                className={`inline-flex items-center gap-2 bg-[var(--color-bg-primary)] px-3 py-1.5 rounded-xl border border-[var(--color-border)] shadow-sm shrink-0 ${
                    disabled ? 'opacity-50 pointer-events-none' : ''
                } ${className}`}
            >
                {icon}
                {label && (
                    <span className="text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider whitespace-nowrap">
                        {label}:
                    </span>
                )}
                <div className="flex items-center gap-1 bg-[var(--color-bg-secondary)] rounded-lg p-0.5 border border-[var(--color-border)]">
                    <button
                        type="button"
                        onClick={() => handleStep(-step)}
                        disabled={disabled || (min !== undefined && currentNumeric <= min)}
                        className="w-7 h-7 rounded-md bg-[var(--color-bg-primary)] hover:bg-[var(--color-accent)] hover:text-white text-[var(--color-text-primary)] flex items-center justify-center font-bold text-sm transition-all disabled:opacity-20 disabled:cursor-not-allowed active:scale-95 border border-[var(--color-border)] select-none shrink-0"
                        title="Kurangi"
                    >
                        -
                    </button>
                    <input
                        type="number"
                        value={localValue}
                        step={step}
                        min={min}
                        max={max}
                        disabled={disabled}
                        onChange={(e) => handleInputChange(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') e.preventDefault();
                        }}
                        className="w-12 text-center font-mono font-black text-sm text-[var(--color-text-primary)] bg-transparent outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <button
                        type="button"
                        onClick={() => handleStep(step)}
                        disabled={disabled || (max !== undefined && currentNumeric >= max)}
                        className="w-7 h-7 rounded-md bg-[var(--color-bg-primary)] hover:bg-[var(--color-accent)] hover:text-white text-[var(--color-text-primary)] flex items-center justify-center font-bold text-sm transition-all disabled:opacity-20 disabled:cursor-not-allowed active:scale-95 border border-[var(--color-border)] select-none shrink-0"
                        title="Tambah"
                    >
                        +
                    </button>
                </div>
                {unit && (
                    <span className="text-xs font-bold text-[var(--color-text-secondary)] whitespace-nowrap pl-0.5 select-none">
                        {unit}
                    </span>
                )}
            </div>
        );
    }

    if (variant === 'stacked') {
        return (
            <div className={`space-y-1 ${disabled ? 'opacity-50 pointer-events-none' : ''} ${className}`}>
                {label && (
                    <label className="text-xs text-[var(--color-text-secondary)] uppercase font-semibold tracking-wider">
                        {label}
                    </label>
                )}
                <div className="relative flex items-center gap-2">
                    {showStepButtons && (
                        <button
                            type="button"
                            onClick={() => handleStep(-step)}
                            disabled={disabled || (min !== undefined && currentNumeric <= min)}
                            className="w-10 h-10 flex items-center justify-center rounded-xl bg-[var(--color-bg-secondary)] hover:bg-[var(--color-accent)] hover:text-white text-[var(--color-text-primary)] border border-[var(--color-border)] disabled:opacity-30 disabled:pointer-events-none transition-all font-bold text-lg select-none shrink-0 active:scale-95"
                            title="Kurangi"
                        >
                            -
                        </button>
                    )}
                    <input
                        type="number"
                        value={localValue}
                        step={step}
                        min={min}
                        max={max}
                        disabled={disabled}
                        placeholder={placeholder}
                        onChange={(e) => handleInputChange(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') e.preventDefault();
                        }}
                        className="w-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] px-4 py-2.5 rounded-xl border border-[var(--color-border)] focus:ring-2 focus:ring-[var(--color-accent)] focus:border-transparent transition-all outline-none font-mono"
                    />
                    {showStepButtons && (
                        <button
                            type="button"
                            onClick={() => handleStep(step)}
                            disabled={disabled || (max !== undefined && currentNumeric >= max)}
                            className="w-10 h-10 flex items-center justify-center rounded-xl bg-[var(--color-bg-secondary)] hover:bg-[var(--color-accent)] hover:text-white text-[var(--color-text-primary)] border border-[var(--color-border)] disabled:opacity-30 disabled:pointer-events-none transition-all font-bold text-lg select-none shrink-0 active:scale-95"
                            title="Tambah"
                        >
                            +
                        </button>
                    )}
                    {unit && (
                        <span className="text-sm font-bold text-[var(--color-text-secondary)] whitespace-nowrap">
                            {unit}
                        </span>
                    )}
                </div>
            </div>
        );
    }

    // Default: 'row' variant (horizontal label + chevron/step controls)
    return (
        <div
            className={`flex items-center justify-between gap-2 bg-[var(--color-bg-primary)] rounded-xl p-2.5 border border-[var(--color-border)] transition-opacity ${
                disabled ? 'opacity-50 pointer-events-none' : ''
            } ${className}`}
        >
            <div className="flex items-center gap-2 min-w-0">
                {icon}
                {label && <span className="text-sm font-medium text-[var(--color-text-secondary)] truncate">{label}</span>}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
                <button
                    type="button"
                    onClick={() => handleStep(-step)}
                    disabled={disabled || (min !== undefined && currentNumeric <= min)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg bg-[var(--color-bg-secondary)] border border-[var(--color-border)] text-[var(--color-text-primary)] hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-content)] transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                    title="Kurangi"
                >
                    <ChevronDown className="w-4 h-4" />
                </button>
                <input
                    type="number"
                    value={localValue}
                    step={step}
                    min={min}
                    max={max}
                    disabled={disabled}
                    onChange={(e) => handleInputChange(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') e.preventDefault();
                    }}
                    className={`${
                        precision > 0 ? 'w-28 font-mono' : 'w-14'
                    } text-center text-sm font-bold bg-transparent border-b border-[var(--color-border)] focus:border-[var(--color-accent)] outline-none ${signedTextColor}`}
                />
                {unit && <span className="text-xs text-[var(--color-text-secondary)]">{unit}</span>}
                <button
                    type="button"
                    onClick={() => handleStep(step)}
                    disabled={disabled || (max !== undefined && currentNumeric >= max)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg bg-[var(--color-bg-secondary)] border border-[var(--color-border)] text-[var(--color-text-primary)] hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-content)] transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                    title="Tambah"
                >
                    <ChevronUp className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
};
