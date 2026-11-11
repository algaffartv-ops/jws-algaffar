/**
 * SlideHeader Component
 * Unified header for different slide types in fullscreen modes.
 */

import React from 'react';
import { LucideIcon } from 'lucide-react';

interface SlideHeaderProps {
    icon: LucideIcon;
    title: string;
    subtitle?: string;
    accentColor?: string; // e.g., 'emerald', 'amber', 'teal'
}

const SlideHeader: React.FC<SlideHeaderProps> = ({
    icon: Icon,
    title,
    subtitle,
    accentColor = 'emerald'
}) => {


    return (
        <div className="text-center mb-6 xl:mb-10 relative z-10 animate-slide-up">
            <h2 className="text-6xl xl:text-8xl font-black text-white drop-shadow-[0_10px_30px_rgba(0,0,0,0.5)] mb-4 xl:mb-6 uppercase tracking-tighter leading-none">
                {title}
            </h2>
            <div className="inline-flex items-center gap-4 xl:gap-6 px-10 py-4 xl:px-14 xl:py-6 rounded-full glass-panel-accent shadow-huge border-white/5">
                <div className={`p-2 rounded-xl bg-${accentColor}-500/20`}>
                    <Icon className={`w-10 h-10 xl:w-12 xl:h-12 text-${accentColor}-400`} />
                </div>
                {subtitle && (
                    <span className={`text-4xl xl:text-5xl font-black text-${accentColor}-300 uppercase tracking-[0.2em] drop-shadow-md`}>
                        {subtitle}
                    </span>
                )}
            </div>
        </div>
    );
};

export default SlideHeader;
