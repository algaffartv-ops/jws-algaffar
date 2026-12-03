import React, { useState, useEffect, useRef } from 'react';
import { FormField } from './FormField';

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
    label?: React.ReactNode;
    hint?: React.ReactNode;
    error?: React.ReactNode;
    value: string;
    onValueChange?: (value: string) => void;
    onChange?: React.ChangeEventHandler<HTMLInputElement>;
    debounceMs?: number;
    leftAddon?: React.ReactNode;
    rightAddon?: React.ReactNode;
    containerClassName?: string;
}

export const Input: React.FC<InputProps> = ({
    label,
    hint,
    error,
    value,
    onValueChange,
    onChange,
    debounceMs = 0,
    leftAddon,
    rightAddon,
    containerClassName = '',
    className = '',
    type = 'text',
    id,
    ...rest
}) => {
    const [localValue, setLocalValue] = useState(value);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        setLocalValue(value);
    }, [value]);

    useEffect(() => {
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const nextVal = e.target.value;
        setLocalValue(nextVal);
        onChange?.(e);

        if (!onValueChange) return;
        if (debounceMs > 0) {
            if (timerRef.current) clearTimeout(timerRef.current);
            timerRef.current = setTimeout(() => {
                onValueChange(nextVal);
            }, debounceMs);
        } else {
            onValueChange(nextVal);
        }
    };

    const inputEl = (
        <div className="relative flex items-center">
            {leftAddon && (
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)] pointer-events-none flex items-center">
                    {leftAddon}
                </div>
            )}
            <input
                id={id}
                type={type}
                value={localValue}
                onChange={handleChange}
                className={`w-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] ${
                    leftAddon ? 'pl-10' : 'px-4'
                } ${
                    rightAddon ? 'pr-10' : 'pr-4'
                } py-2.5 rounded-xl border border-[var(--color-border)] focus:ring-2 focus:ring-[var(--color-accent)] focus:border-transparent transition-all outline-none ${className}`}
                {...rest}
            />
            {rightAddon && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)] flex items-center">
                    {rightAddon}
                </div>
            )}
        </div>
    );

    if (!label && !hint && !error) {
        return containerClassName ? <div className={containerClassName}>{inputEl}</div> : inputEl;
    }

    return (
        <FormField label={label} htmlFor={id} hint={hint} error={error} className={containerClassName}>
            {inputEl}
        </FormField>
    );
};

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    label?: React.ReactNode;
    hint?: React.ReactNode;
    error?: React.ReactNode;
    containerClassName?: string;
}

export const Textarea: React.FC<TextareaProps> = ({
    label,
    hint,
    error,
    containerClassName = '',
    className = '',
    id,
    ...rest
}) => {
    const textareaEl = (
        <textarea
            id={id}
            className={`w-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] px-4 py-3 rounded-xl border border-[var(--color-border)] focus:ring-2 focus:ring-[var(--color-accent)] focus:border-transparent transition-all outline-none resize-y ${className}`}
            {...rest}
        />
    );

    if (!label && !hint && !error) {
        return containerClassName ? <div className={containerClassName}>{textareaEl}</div> : textareaEl;
    }

    return (
        <FormField label={label} htmlFor={id} hint={hint} error={error} className={containerClassName}>
            {textareaEl}
        </FormField>
    );
};
