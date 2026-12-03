import React, { memo } from 'react';

export interface MosqueSilhouetteProps {
    color?: string;
    className?: string;
    variant?: 'detailed' | 'minimal';
}

/**
 * Shared SVG mosque dome & minaret silhouette used in AdzanContent and DoaAdzanContent.
 */
export const MosqueSilhouette: React.FC<MosqueSilhouetteProps> = memo(
    ({ color, className = 'w-full h-32 md:h-44', variant = 'detailed' }) => {
        if (variant === 'minimal') {
            return (
                <svg
                    viewBox="0 0 1200 180"
                    className={className}
                    preserveAspectRatio="xMidYMax meet"
                    fill={color}
                    aria-hidden="true"
                >
                    <path d="M0,180 L0,145 L100,145 L100,90 L112,60 L124,90 L124,145 L240,145 C265,95 315,75 360,75 C405,75 455,95 480,145 L540,145 C565,70 600,25 600,25 C600,25 635,70 660,145 L720,145 C745,95 795,75 840,75 C885,75 935,95 960,145 L1076,145 L1076,90 L1088,60 L1100,90 L1100,145 L1200,145 L1200,180 Z" />
                </svg>
            );
        }

        return (
            <svg
                viewBox="0 0 1440 220"
                className={className}
                preserveAspectRatio="xMidYMax meet"
                fill={color}
                aria-hidden="true"
            >
                <rect x="70" y="70" width="18" height="150" />
                <polygon points="79,30 65,70 93,70" />
                <rect x="64" y="95" width="30" height="8" rx="2" />

                <rect x="260" y="90" width="14" height="130" />
                <polygon points="267,55 256,90 278,90" />

                <path d="M 320 220 L 320 150 Q 430 70 540 150 L 540 220 Z" />
                <path d="M 520 220 L 520 130 Q 720 10 920 130 L 920 220 Z" />
                <path d="M 900 220 L 900 150 Q 1010 70 1120 150 L 1120 220 Z" />

                <circle cx="720" cy="22" r="7" />
                <rect x="718" y="25" width="4" height="22" />

                <rect x="1166" y="90" width="14" height="130" />
                <polygon points="1173,55 1162,90 1184,90" />

                <rect x="1352" y="70" width="18" height="150" />
                <polygon points="1361,30 1347,70 1375,70" />
                <rect x="1346" y="95" width="30" height="8" rx="2" />

                <rect x="0" y="175" width="1440" height="45" />
            </svg>
        );
    }
);

MosqueSilhouette.displayName = 'MosqueSilhouette';

export default MosqueSilhouette;
