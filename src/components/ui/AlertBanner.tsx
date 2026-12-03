import React from 'react';
import { Info, AlertTriangle, CheckCircle2, AlertCircle } from 'lucide-react';

export type AlertBannerVariant = 'info' | 'warning' | 'success' | 'danger';

export interface AlertBannerProps {
    variant?: AlertBannerVariant;
    title?: React.ReactNode;
    icon?: React.ReactNode;
    action?: React.ReactNode;
    className?: string;
    children: React.ReactNode;
}

const STYLES: Record<AlertBannerVariant, { container: string; iconColor: string; defaultIcon: React.ReactNode }> = {
    info: {
        container: 'bg-blue-500/10 border-blue-500/30 text-blue-200',
        iconColor: 'text-blue-400',
        defaultIcon: <Info className="w-5 h-5" />,
    },
    warning: {
        container: 'bg-amber-500/10 border-amber-500/30 text-amber-200',
        iconColor: 'text-amber-400',
        defaultIcon: <AlertTriangle className="w-5 h-5" />,
    },
    success: {
        container: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200',
        iconColor: 'text-emerald-400',
        defaultIcon: <CheckCircle2 className="w-5 h-5" />,
    },
    danger: {
        container: 'bg-red-500/10 border-red-500/30 text-red-200',
        iconColor: 'text-red-400',
        defaultIcon: <AlertCircle className="w-5 h-5" />,
    },
};

export const AlertBanner: React.FC<AlertBannerProps> = ({
    variant = 'info',
    title,
    icon,
    action,
    className = '',
    children,
}) => {
    const style = STYLES[variant];
    return (
        <div
            role={variant === 'danger' || variant === 'warning' ? 'alert' : 'status'}
            className={`flex items-start gap-3 p-4 rounded-xl border text-sm ${style.container} ${className}`}
        >
            <div className={`shrink-0 mt-0.5 ${style.iconColor}`}>{icon ?? style.defaultIcon}</div>
            <div className="flex-1 min-w-0 space-y-0.5">
                {title && <div className="font-bold text-[var(--color-text-primary)]">{title}</div>}
                <div className="text-xs leading-relaxed opacity-95">{children}</div>
            </div>
            {action && <div className="shrink-0">{action}</div>}
        </div>
    );
};
