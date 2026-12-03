import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'outline';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant;
    size?: ButtonSize;
    loading?: boolean;
    leftIcon?: React.ReactNode;
    rightIcon?: React.ReactNode;
    fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
    primary:
        'bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-accent-content)] border border-transparent shadow-sm',
    secondary:
        'bg-[var(--color-bg-secondary)] hover:bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] border border-[var(--color-border)]',
    ghost:
        'bg-transparent hover:bg-[var(--color-bg-secondary)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] border border-transparent',
    danger:
        'bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30',
    success:
        'bg-emerald-600 hover:bg-emerald-500 text-white border border-transparent shadow-sm',
    outline:
        'bg-[var(--color-bg-primary)] hover:bg-[var(--color-bg-secondary)] text-[var(--color-text-primary)] border border-[var(--color-border)] hover:border-[var(--color-accent)]/50',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
    xs: 'px-2.5 py-1 text-xs rounded-lg gap-1',
    sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
    md: 'px-4 py-2.5 text-sm rounded-xl gap-2',
    lg: 'px-5 py-3 text-base rounded-xl gap-2',
    icon: 'w-9 h-9 p-0 rounded-xl justify-center',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    (
        {
            variant = 'primary',
            size = 'md',
            loading = false,
            leftIcon,
            rightIcon,
            fullWidth = false,
            className = '',
            disabled,
            type = 'button',
            children,
            ...props
        },
        ref
    ) => {
        return (
            <button
                ref={ref}
                type={type}
                disabled={disabled || loading}
                className={`inline-flex items-center justify-center font-semibold transition-all select-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
                {...props}
            >
                {loading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : leftIcon}
                {children}
                {!loading && rightIcon}
            </button>
        );
    }
);

Button.displayName = 'Button';

export interface IconButtonProps extends Omit<ButtonProps, 'size' | 'leftIcon' | 'rightIcon'> {
    label: string;
    iconSize?: 'sm' | 'md' | 'lg';
}

const ICON_SIZE_CLASSES = {
    sm: 'w-8 h-8 rounded-lg',
    md: 'w-9 h-9 rounded-xl',
    lg: 'w-10 h-10 rounded-xl',
};

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
    ({ label, iconSize = 'md', variant = 'ghost', className = '', title, children, ...props }, ref) => {
        return (
            <Button
                ref={ref}
                variant={variant}
                size="icon"
                aria-label={label}
                title={title ?? label}
                className={`${ICON_SIZE_CLASSES[iconSize]} ${className}`}
                {...props}
            >
                {children}
            </Button>
        );
    }
);

IconButton.displayName = 'IconButton';
