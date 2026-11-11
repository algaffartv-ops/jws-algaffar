/**
 * Audio Visualizer Component
 * Mic icon with animated sound waves
 */

import { Mic } from 'lucide-react';

const AudioVisualizer = () => {
    const bars = [4, 6, 3, 7, 5, 8, 4];

    return (
        <div className="flex items-center gap-4">
            {/* Left Waves (Mirrored) */}
            <div className="flex items-center gap-[3px] scale-x-[-1]">
                {bars.map((h, i) => (
                    <div
                        key={`l-${i}`}
                        className="w-[6px] bg-[var(--color-accent)] rounded-full animate-music-bar"
                        style={{
                            height: `${h * 7}px`,
                            opacity: 0.7 + (i * 0.05),
                            animationDuration: `${0.8 + (i * 0.1)}s`
                        }}
                    />
                ))}
            </div>

            {/* Center Mic Icon */}
            <div className="relative z-10">
                <div className="absolute inset-0 bg-[var(--color-accent)] blur-xl opacity-30 rounded-full animate-pulse" />
                <Mic className="w-14 h-14 text-[var(--color-accent)] drop-shadow-[0_0_15px_rgba(255,165,0,0.6)]" />
            </div>

            {/* Right Waves */}
            <div className="flex items-center gap-[3px]">
                {bars.map((h, i) => (
                    <div
                        key={`r-${i}`}
                        className="w-[6px] bg-[var(--color-accent)] rounded-full animate-music-bar"
                        style={{
                            height: `${h * 7}px`,
                            opacity: 0.7 + (i * 0.05),
                            animationDuration: `${0.8 + (i * 0.1)}s`
                        }}
                    />
                ))}
            </div>
        </div>
    );
};

export default AudioVisualizer;
