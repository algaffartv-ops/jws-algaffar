/**
 * ProgressDots Component
 * Visual indicator for the current slide in a sequence.
 */

import React from 'react';

interface ProgressDotsProps {
    total: number;
    current: number;
    accentColor?: string;
}

const ProgressDots: React.FC<ProgressDotsProps> = ({
    total,
    current,
    accentColor = 'emerald'
}) => {
    if (total <= 1) return null;


    return (
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 glass-panel px-6 py-3 rounded-full shadow-huge border-white/5">
            {Array.from({ length: total }).map((_, i) => (
                <div
                    key={i}
                    className={`h-2 rounded-full transition-all duration-700 ${i === current
                            ? `w-12 bg-${accentColor}-400 shadow-[0_0_20px_rgba(255,255,255,0.3)]`
                            : 'w-2 bg-white/10'
                        }`}
                />
            ))}
        </div>
    );
};

export default ProgressDots;
