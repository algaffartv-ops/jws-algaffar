import React from 'react';

export interface FormFieldProps {
    label?: React.ReactNode;
    htmlFor?: string;
    hint?: React.ReactNode;
    error?: React.ReactNode;
    required?: boolean;
    className?: string;
    children: React.ReactNode;
}

export const FormField: React.FC<FormFieldProps> = ({
    label,
    htmlFor,
    hint,
    error,
    required = false,
    className = '',
    children,
}) => {
    return (
        <div className={`space-y-1.5 ${className}`}>
            {label && (
                <label
                    htmlFor={htmlFor}
                    className="block text-xs text-[var(--color-text-secondary)] uppercase font-semibold tracking-wider"
                >
                    {label}
                    {required && <span className="text-red-400 ml-1">*</span>}
                </label>
            )}
            {children}
            {error ? (
                <p className="text-xs text-red-400">{error}</p>
            ) : hint ? (
                <p className="text-xs text-[var(--color-text-secondary)]">{hint}</p>
            ) : null}
        </div>
    );
};
