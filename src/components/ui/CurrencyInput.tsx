import React, { useState, useEffect, useRef } from 'react';
import { FormField } from './FormField';

export interface CurrencyInputProps {
    label?: React.ReactNode;
    value: number;
    onChange: (value: number) => void;
    min?: number;
    max?: number;
    debounceMs?: number;
    placeholder?: string;
    prefix?: string;
    disabled?: boolean;
    className?: string;
}

export const CurrencyInput: React.FC<CurrencyInputProps> = ({
    label,
    value,
    onChange,
    min = 0,
    max,
    debounceMs = 0,
    placeholder,
    prefix = 'Rp',
    disabled = false,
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

    const handleChange = (raw: string) => {
        setLocalValue(raw);
        if (timerRef.current) clearTimeout(timerRef.current);

        const commit = () => {
            let num = parseInt(raw, 10) || 0;
            if (min !== undefined && num < min) num = min;
            if (max !== undefined && num > max) num = max;
            onChange(num);
        };

        if (debounceMs > 0) {
            timerRef.current = setTimeout(commit, debounceMs);
        } else {
            commit();
        }
    };

    const inputEl = (
        <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)] font-bold select-none pointer-events-none">
                {prefix}
            </span>
            <input
                type="number"
                value={localValue}
                disabled={disabled}
                placeholder={placeholder}
                onChange={(e) => handleChange(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') e.preventDefault();
                }}
                className="w-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] pl-10 pr-4 py-2.5 rounded-xl border border-[var(--color-border)] focus:ring-2 focus:ring-[var(--color-accent)] focus:border-transparent transition-all outline-none font-mono text-lg disabled:opacity-40"
            />
        </div>
    );

    if (!label) {
        return className ? <div className={className}>{inputEl}</div> : inputEl;
    }

    return (
        <FormField label={label} className={className}>
            {inputEl}
        </FormField>
    );
};
