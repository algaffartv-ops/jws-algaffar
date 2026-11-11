/**
 * CountdownBadge Component
 * Displays the time remains for current state in fullscreen modes.
 */

import React from 'react';
import { Clock, LucideIcon } from 'lucide-react';

interface CountdownBadgeProps {
    countdown: number;
    formatCountdown: (seconds: number) => string;
    label?: string;
    icon?: LucideIcon;
    variant?: 'top-right' | 'bottom-right';
    accentColor?: string;
}

const CountdownBadge: React.FC<CountdownBadgeProps> = ({
    countdown,
    formatCountdown,
    label,
    icon: Icon = Clock,
    variant = 'bottom-right',
    accentColor = 'emerald'
}) => {
    const positionClass = variant === 'top-right' ? 'top-8 right-8' : 'bottom-8 right-8';

    return (
        <div className={`absolute ${positionClass} z-20`}>
            <div className="flex items-center gap-6 px-8 py-4 glass-panel rounded-[32px] shadow-huge border-white/5 animate-roll-in">
                <div className={`p-3 rounded-2xl bg-${accentColor}-500/20`}>
                    <Icon className={`w-8 h-8 text-${accentColor}-400`} />
                </div>
                <div className="flex flex-col">
                    {label && (
                        <span className="text-[10px] text-white/50 font-black uppercase tracking-[0.3em] mb-1">
                            {label}
                        </span>
                    )}
                    <span className="text-white font-black font-mono text-5xl tracking-tighter tabular-nums drop-shadow-lg">
                        {formatCountdown(countdown)}
                    </span>
                </div>
            </div>
        </div>
    );
};

export default CountdownBadge;
