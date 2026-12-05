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
            className={`w-fit min-w-[270px] flex items-center gap-5 px-7 py-4 rounded-3xl bg-slate-950/85 backdrop-blur-xl border-2 border-[var(--color-accent)]/45 shadow-[0_16px_48px_rgba(0,0,0,0.55)] animate-roll-in ${className}`.trim()}
        >
            <div className="p-3.5 rounded-2xl bg-[var(--color-accent)]/15 border border-[var(--color-accent)]/30 text-[var(--color-accent)] shrink-0">
                <Icon className="w-8 h-8" />
            </div>
            <div className="flex flex-col min-w-0">
                <span className="text-[11px] text-white/65 font-extrabold uppercase tracking-[0.25em] leading-none mb-1.5 whitespace-nowrap">
                    {resolvedLabel}
                </span>
                <span className="text-white font-black font-mono text-5xl leading-none tracking-tight tabular-nums drop-shadow-lg whitespace-nowrap">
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
