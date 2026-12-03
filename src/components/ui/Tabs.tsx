import React from 'react';

export interface TabItem<T extends string = string> {
    id: T;
    label: React.ReactNode;
    icon?: React.ReactNode;
    badge?: React.ReactNode;
    disabled?: boolean;
}

export interface TabsProps<T extends string = string> {
    items: TabItem<T>[];
    value: T;
    onChange: (value: T) => void;
    variant?: 'pills' | 'segmented' | 'underline';
    fullWidth?: boolean;
    className?: string;
}

/**
 * TV D-Pad aware Tabs & SegmentedControl.
 * Automatically emits `data-active="true"` on the selected tab so `spatialNavigation.ts`
 * lands initial focus on the active tab.
 */
export function Tabs<T extends string = string>({
    items,
    value,
    onChange,
    variant = 'pills',
    fullWidth = false,
    className = '',
}: TabsProps<T>) {
    if (variant === 'segmented') {
        return (
            <div
                role="tablist"
                className={`inline-flex p-1 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] gap-1 ${
                    fullWidth ? 'w-full' : ''
                } ${className}`}
            >
                {items.map((item) => {
                    const isActive = item.id === value;
                    return (
                        <button
                            key={item.id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            data-active={isActive ? 'true' : undefined}
                            disabled={item.disabled}
                            onClick={() => onChange(item.id)}
                            className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer disabled:opacity-40 ${
                                fullWidth ? 'flex-1' : ''
                            } ${
                                isActive
                                    ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)] shadow-sm'
                                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-secondary)]'
                            }`}
                        >
                            {item.icon}
                            <span>{item.label}</span>
                            {item.badge}
                        </button>
                    );
                })}
            </div>
        );
    }

    if (variant === 'underline') {
        return (
            <div
                role="tablist"
                className={`flex items-center gap-1 border-b border-[var(--color-border)] overflow-x-auto ${className}`}
            >
                {items.map((item) => {
                    const isActive = item.id === value;
                    return (
                        <button
                            key={item.id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            data-active={isActive ? 'true' : undefined}
                            disabled={item.disabled}
                            onClick={() => onChange(item.id)}
                            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-all whitespace-nowrap cursor-pointer disabled:opacity-40 ${
                                isActive
                                    ? 'border-[var(--color-accent)] text-[var(--color-accent)]'
                                    : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                            }`}
                        >
                            {item.icon}
                            <span>{item.label}</span>
                            {item.badge}
                        </button>
                    );
                })}
            </div>
        );
    }

    // Default: 'pills'
    return (
        <div role="tablist" className={`flex flex-wrap gap-2 ${className}`}>
            {items.map((item) => {
                const isActive = item.id === value;
                return (
                    <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        data-active={isActive ? 'true' : undefined}
                        disabled={item.disabled}
                        onClick={() => onChange(item.id)}
                        className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all cursor-pointer disabled:opacity-40 ${
                            fullWidth ? 'flex-1' : ''
                        } ${
                            isActive
                                ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)] shadow-lg'
                                : 'bg-[var(--color-bg-secondary)] text-[var(--color-text-secondary)] border border-[var(--color-border)] hover:text-[var(--color-text-primary)]'
                        }`}
                    >
                        {item.icon}
                        <span>{item.label}</span>
                        {item.badge}
                    </button>
                );
            })}
        </div>
    );
}

export const SegmentedControl = <T extends string = string>(
    props: Omit<TabsProps<T>, 'variant'>
) => <Tabs {...props} variant="segmented" />;
