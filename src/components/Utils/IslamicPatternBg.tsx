import React, { memo } from 'react';

/**
 * IslamicPatternBg
 * Subtle Islamic geometric 8-pointed star & arabesque watermark overlay
 * matching the theme in the reference design.
 */
export const IslamicPatternBg: React.FC<{ opacity?: string; className?: string }> = memo(({
    opacity = 'opacity-[0.14]',
    className = ''
}) => {
    return (
        <div className={`absolute inset-0 pointer-events-none overflow-hidden ${opacity} ${className}`}>
            <svg
                className="w-full h-full text-cyan-400"
                xmlns="http://www.w3.org/2000/svg"
                width="100%"
                height="100%"
            >
                <defs>
                    <pattern
                        id="islamic-arabesque-star"
                        width="160"
                        height="160"
                        patternUnits="userSpaceOnUse"
                    >
                        {/* 8-pointed Islamic Star in the center */}
                        <polygon
                            points="80,24 94,56 126,56 102,78 114,110 80,90 46,110 58,78 34,56 66,56"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.2"
                            strokeOpacity="0.8"
                        />
                        {/* Secondary concentric star/octagram */}
                        <rect
                            x="45"
                            y="45"
                            width="70"
                            height="70"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="0.8"
                            strokeOpacity="0.6"
                            transform="rotate(45 80 80)"
                        />
                        <rect
                            x="45"
                            y="45"
                            width="70"
                            height="70"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="0.8"
                            strokeOpacity="0.6"
                        />
                        {/* Subtle inner rosette ring */}
                        <circle
                            cx="80"
                            cy="80"
                            r="20"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="0.6"
                            strokeOpacity="0.5"
                        />
                        {/* Interconnecting diagonal tessellation lines */}
                        <line x1="0" y1="0" x2="45" y2="45" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.6" />
                        <line x1="160" y1="0" x2="115" y2="45" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.6" />
                        <line x1="0" y1="160" x2="45" y2="115" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.6" />
                        <line x1="160" y1="160" x2="115" y2="115" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.6" />
                        {/* Outer frame borders for seamless repetition */}
                        <polygon
                            points="0,80 18,62 18,98"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="0.7"
                            strokeOpacity="0.5"
                        />
                        <polygon
                            points="160,80 142,62 142,98"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="0.7"
                            strokeOpacity="0.5"
                        />
                        <polygon
                            points="80,0 62,18 98,18"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="0.7"
                            strokeOpacity="0.5"
                        />
                        <polygon
                            points="80,160 62,142 98,142"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="0.7"
                            strokeOpacity="0.5"
                        />
                    </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#islamic-arabesque-star)" />
            </svg>
        </div>
    );
});

export default IslamicPatternBg;
