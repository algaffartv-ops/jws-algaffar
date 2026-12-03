import React from 'react';

export type CardVariant = 'default' | 'inner' | 'accent' | 'glass';
export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
    variant?: CardVariant;
    padding?: CardPadding;
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
    default: 'bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-2xl',
    inner: 'bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-xl',
    accent: 'bg-[var(--color-accent)]/10 border border-[var(--color-accent)]/30 rounded-2xl',
    glass: 'glass-panel rounded-2xl',
};

const PADDING_CLASSES: Record<CardPadding, string> = {
    none: '',
    sm: 'p-3',
    md: 'p-4',
    lg: 'p-6',
};

export const Card: React.FC<CardProps> = ({
    variant = 'default',
    padding = 'md',
    className = '',
    children,
    ...rest
}) => {
    return (
        <div className={`${VARIANT_CLASSES[variant]} ${PADDING_CLASSES[padding]} ${className}`} {...rest}>
            {children}
        </div>
    );
};
