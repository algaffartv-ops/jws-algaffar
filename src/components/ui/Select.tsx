import React from 'react';
import { FormField } from './FormField';

export interface SelectOption {
    value: string | number;
    label: string;
    disabled?: boolean;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    label?: React.ReactNode;
    hint?: React.ReactNode;
    error?: React.ReactNode;
    options?: SelectOption[];
    containerClassName?: string;
}

export const Select: React.FC<SelectProps> = ({
    label,
    hint,
    error,
    options,
    containerClassName = '',
    className = '',
    id,
    children,
    ...rest
}) => {
    const selectEl = (
        <select
            id={id}
            className={`w-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] rounded-xl border border-[var(--color-border)] py-2.5 pl-3 pr-9 text-sm transition-all outline-none ${className}`}
            {...rest}
        >
            {options
                ? options.map((opt) => (
                      <option key={String(opt.value)} value={opt.value} disabled={opt.disabled}>
                          {opt.label}
                      </option>
                  ))
                : children}
        </select>
    );

    if (!label && !hint && !error) {
        return containerClassName ? <div className={containerClassName}>{selectEl}</div> : selectEl;
    }

    return (
        <FormField label={label} htmlFor={id} hint={hint} error={error} className={containerClassName}>
            {selectEl}
        </FormField>
    );
};
