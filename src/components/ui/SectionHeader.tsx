import React from 'react';

export interface SectionHeaderProps {
    icon?: React.ReactNode;
    iconBoxClassName?: string;
    title: React.ReactNode;
    subtitle?: React.ReactNode;
    action?: React.ReactNode;
    size?: 'sm' | 'md' | 'lg';
    className?: string;
}

const TITLE_SIZE: Record<NonNullable<SectionHeaderProps['size']>, string> = {
    sm: 'text-sm font-bold',
    md: 'text-base font-bold',
    lg: 'text-xl font-bold',
};

export const SectionHeader: React.FC<SectionHeaderProps> = ({
    icon,
    iconBoxClassName = 'p-2 rounded-lg bg-[var(--color-accent)]/15 text-[var(--color-accent)]',
    title,
    subtitle,
    action,
    size = 'md',
    className = '',
}) => {
    return (
        <div className={`flex items-center justify-between gap-3 ${className}`}>
            <div className="flex items-center gap-3 min-w-0">
                {icon && <div className={`shrink-0 flex items-center justify-center ${iconBoxClassName}`}>{icon}</div>}
                <div className="min-w-0">
                    <h3 className={`${TITLE_SIZE[size]} text-[var(--color-text-primary)] leading-tight`}>{title}</h3>
                    {subtitle && (
                        <p className="text-xs text-[var(--color-text-secondary)] mt-0.5 leading-snug">{subtitle}</p>
                    )}
                </div>
            </div>
            {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
        </div>
    );
};
