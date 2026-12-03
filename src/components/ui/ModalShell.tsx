import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export type ModalZTier = 'base' | 'nested' | 'confirm' | 'critical';

const Z_TIER_CLASS: Record<ModalZTier, string> = {
    base: 'z-[9999]',
    nested: 'z-[10000]',
    confirm: 'z-[10001]',
    critical: 'z-[10002]',
};

export interface ModalShellProps {
    isOpen?: boolean;
    onClose?: () => void;
    zTier?: ModalZTier;
    title?: React.ReactNode;
    subtitle?: React.ReactNode;
    headerExtra?: React.ReactNode;
    footer?: React.ReactNode;
    maxWidthClassName?: string;
    panelClassName?: string;
    backdropClassName?: string;
    closeOnBackdrop?: boolean;
    closeOnEscape?: boolean;
    showCloseButton?: boolean;
    /** Render custom inner layout without default header/panel chrome. */
    bare?: boolean;
    ariaLabel?: string;
    children: React.ReactNode;
}

/**
 * Spatial-navigation compatible modal overlay shell.
 * Always includes `fixed inset-0`, `role="dialog"`, `aria-modal="true"`, `data-modal="true"`,
 * and `z-index >= 9999` so `getActiveModalContainer()` in `spatialNavigation.ts` constrains
 * TV D-Pad focus cleanly inside the topmost modal.
 */
export const ModalShell: React.FC<ModalShellProps> = ({
    isOpen = true,
    onClose,
    zTier = 'base',
    title,
    subtitle,
    headerExtra,
    footer,
    maxWidthClassName = 'max-w-lg',
    panelClassName = '',
    backdropClassName = 'bg-black/80 backdrop-blur-sm',
    closeOnBackdrop = false,
    closeOnEscape = false,
    showCloseButton = true,
    bare = false,
    ariaLabel,
    children,
}) => {
    useEffect(() => {
        if (!isOpen || !closeOnEscape || !onClose) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, closeOnEscape, onClose]);

    if (!isOpen) return null;

    const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (closeOnBackdrop && onClose && e.target === e.currentTarget) {
            onClose();
        }
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel || (typeof title === 'string' ? title : undefined)}
            data-modal="true"
            onClick={handleBackdropClick}
            className={`fixed inset-0 ${Z_TIER_CLASS[zTier]} flex items-center justify-center ${backdropClassName}`}
        >
            {bare ? (
                children
            ) : (
                <div
                    className={`bg-[var(--color-bg-secondary)] rounded-2xl border border-[var(--color-border)] shadow-2xl w-full ${maxWidthClassName} max-h-[90vh] flex flex-col overflow-hidden ${panelClassName}`}
                >
                    {(title || subtitle || headerExtra || (showCloseButton && onClose)) && (
                        <div className="flex items-center justify-between gap-3 p-5 border-b border-[var(--color-border)] shrink-0">
                            <div className="min-w-0">
                                {title && (
                                    <h3 className="font-bold text-[var(--color-text-primary)] text-lg leading-tight">
                                        {title}
                                    </h3>
                                )}
                                {subtitle && (
                                    <div className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                                        {subtitle}
                                    </div>
                                )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                {headerExtra}
                                {showCloseButton && onClose && (
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        aria-label="Tutup"
                                        className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400 transition-all cursor-pointer"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                    <div className="flex-1 overflow-y-auto">{children}</div>
                    {footer && (
                        <div className="p-4 border-t border-[var(--color-border)] shrink-0">{footer}</div>
                    )}
                </div>
            )}
        </div>
    );
};
