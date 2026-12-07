/**
 * StateCountdownCard Component
 * Single canonical reusable countdown card for all fullscreen states
 * (Adzan, Do'a Setelah Adzan, Pelaksanaan Sholat, Khutbah, Waktu Jum'at,
 * Tarawih, Idul Fitri, Idul Adha, Info Qurban, etc.).
 *
 * Guarantees identical size, proportions, typography, glass surface,
 * and active app theme (--color-accent) across every state without code duplication.
 */

import React, { memo } from 'react';
import { Clock, LucideIcon } from 'lucide-react';

export type StateCountdownPosition = 'top-right' | 'bottom-right' | 'inline';

export interface StateCountdownCardProps {
    countdown: number;
    /** Optional custom time formatter; defaults to MM:SS */
    formatCountdown?: (seconds: number) => string;
    /** Uppercase header label; defaults to 'Sisa Waktu' so card height stays identical across states */
    label?: string;
    icon?: LucideIcon;
    variant?: StateCountdownPosition;
    /** @deprecated Theme automatically follows active app theme (--color-accent) for visual consistency */
    accentColor?: string;
    className?: string;
}

export const formatCountdownMMSS = (seconds: number): string => {
    const totalSeconds = Math.round(Math.abs(seconds));
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

const StateCountdownCard: React.FC<StateCountdownCardProps> = memo(({
    countdown,
    formatCountdown = formatCountdownMMSS,
    label,
    icon: Icon = Clock,
    variant = 'bottom-right',
    className = '',
}) => {
    const resolvedLabel = label?.trim() || 'Sisa Waktu';
    const formattedTime = formatCountdown(countdown);

    const card = (
        <div
            data-testid="state-countdown-card"
            data-countdown-variant={variant}
            style={{
                background:
                    'linear-gradient(135deg, color-mix(in srgb, var(--color-bg-secondary, #1e293b) 72%, var(--color-accent, #3b82f6) 28%) 0%, color-mix(in srgb, var(--color-bg-primary, #0f172a) 82%, var(--color-accent, #3b82f6) 18%) 100%)',
                boxShadow: '0 16px 48px var(--color-accent-shadow, rgba(0, 0, 0, 0.55))',
            }}
            className={`w-fit min-w-[270px] flex items-center gap-5 px-7 py-4 rounded-3xl backdrop-blur-xl border-2 border-[var(--color-accent)]/45 animate-roll-in ${className}`.trim()}
        >
            <div
                className="p-3.5 rounded-2xl border shrink-0"
                style={{
                    backgroundColor: 'color-mix(in srgb, var(--color-accent, #3b82f6) 18%, transparent)',
                    borderColor: 'color-mix(in srgb, var(--color-accent, #3b82f6) 35%, transparent)',
                    color: 'var(--color-accent, #3b82f6)',
                }}
            >
                <Icon className="w-8 h-8" />
            </div>
            <div className="flex flex-col min-w-0">
                <span
                    className="text-[11px] font-extrabold uppercase tracking-[0.25em] leading-none mb-1.5 whitespace-nowrap"
                    style={{ color: 'var(--color-text-secondary, rgba(255, 255, 255, 0.72))' }}
                >
                    {resolvedLabel}
                </span>
                <span
                    className="font-black font-mono text-5xl leading-none tracking-tight tabular-nums drop-shadow-lg whitespace-nowrap"
                    style={{ color: 'var(--color-text-primary, #ffffff)' }}
                >
                    {formattedTime}
                </span>
            </div>
        </div>
    );

    if (variant === 'inline') {
        return card;
    }

    const positionClass = variant === 'top-right' ? 'top-8 right-8' : 'bottom-8 right-8';

    return (
        <div className={`absolute ${positionClass} z-30 pointer-events-none`}>
            {card}
        </div>
    );
});

StateCountdownCard.displayName = 'StateCountdownCard';

export default StateCountdownCard;
