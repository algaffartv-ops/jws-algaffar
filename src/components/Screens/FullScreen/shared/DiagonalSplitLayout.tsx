import React from 'react';
import { LucideIcon } from 'lucide-react';
import Brand from '../../Header/Brand';
import ClockHeader from '../../Header/ClockHeader';

export interface DiagonalSplitGeometry {
    rightAreaWidthPct: number;
    leftPanelWidthPct: number;
    outerTopPct: number;
    outerBottomPct: number;
    middleTopPct: number;
    middleBottomPct: number;
    primaryTopPct: number;
    primaryBottomPct: number;
}

export const SIMPLE_STATE_SPLIT_GEOMETRY: DiagonalSplitGeometry = {
    rightAreaWidthPct: 64,
    leftPanelWidthPct: 54,
    outerTopPct: 57.5,
    outerBottomPct: 49.5,
    middleTopPct: 56.2,
    middleBottomPct: 44.5,
    primaryTopPct: 54.5,
    primaryBottomPct: 39.5,
};

export const QR_SPLIT_GEOMETRY: DiagonalSplitGeometry = {
    rightAreaWidthPct: 58,
    leftPanelWidthPct: 49,
    outerTopPct: 54.5,
    outerBottomPct: 48.5,
    middleTopPct: 53.0,
    middleBottomPct: 45.5,
    primaryTopPct: 51.5,
    primaryBottomPct: 42.5,
};

interface DiagonalSplitLayoutProps {
    geometry?: DiagonalSplitGeometry;
    accentHex?: string;
    badgeLabel: string;
    badgeIcon: LucideIcon;
    rightBackgroundImage?: string;
    isCompactSlide?: boolean;
    showClock?: boolean;
    onOpenSettings?: () => void;
    onOpenQuickAccess?: () => void;
    middleContent: React.ReactNode;
    bottomLeftContent: React.ReactNode;
    rightOverlayContent?: React.ReactNode;
}

const DiagonalSplitLayout: React.FC<DiagonalSplitLayoutProps> = ({
    geometry = SIMPLE_STATE_SPLIT_GEOMETRY,
    accentHex = '#10B981',
    badgeLabel,
    badgeIcon: _BadgeIcon,
    rightBackgroundImage,
    isCompactSlide = false,
    showClock = true,
    onOpenSettings,
    onOpenQuickAccess,
    middleContent,
    bottomLeftContent,
    rightOverlayContent,
}) => {
    const gradIdSuffix = React.useId().replace(/:/g, '');

    return (
        <div
            className="w-full h-full relative overflow-hidden font-sans select-none"
            style={{
                background: 'linear-gradient(180deg, var(--color-bg-primary, #0f172a) 0%, var(--color-bg-secondary, #1e293b) 55%, #020617 100%)',
            }}
        >
            {/* 1. Right-Side Media or Subtle Dot-Matrix Ambient Area */}
            <div
                className="absolute top-0 bottom-0 right-0 overflow-hidden"
                style={{ width: `${geometry.rightAreaWidthPct}%` }}
            >
                {rightBackgroundImage ? (
                    <>
                        <img
                            src={rightBackgroundImage}
                            alt={badgeLabel}
                            className="w-full h-full object-cover"
                        />
                        <div
                            className="absolute inset-0"
                            style={{
                                background:
                                    'linear-gradient(90deg, color-mix(in srgb, var(--color-bg-primary, #0f172a) 55%, transparent) 0%, transparent 55%, rgba(0,0,0,0.28) 100%)',
                            }}
                        />
                    </>
                ) : (
                    <div className="w-full h-full relative">
                        <div
                            className="absolute inset-0 animate-pulse"
                            style={{
                                background: `radial-gradient(circle at 60% 50%, ${accentHex}24 0%, transparent 62%)`,
                            }}
                        />
                        <div
                            className="absolute inset-0 opacity-10"
                            style={{
                                backgroundImage: 'radial-gradient(var(--color-text-primary, #ffffff) 1.5px, transparent 1.5px)',
                                backgroundSize: '52px 52px',
                            }}
                        />
                    </div>
                )}
            </div>

            {/* 2. Diagonal 3-Layer Geometric Split */}
            <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none z-10"
            >
                <defs>
                    <linearGradient id={`outer-${gradIdSuffix}`} x1="0.4" y1="0" x2="0.55" y2="1">
                        <stop offset="0%" stopColor="var(--color-accent, #fbbf24)" stopOpacity="0.92" />
                        <stop offset="100%" stopColor={accentHex} stopOpacity="0.88" />
                    </linearGradient>
                    <linearGradient id={`middle-${gradIdSuffix}`} x1="0.36" y1="0" x2="0.5" y2="1">
                        <stop offset="0%" stopColor={accentHex} stopOpacity="0.94" />
                        <stop offset="100%" stopColor="var(--color-bg-secondary, #1e293b)" stopOpacity="0.96" />
                    </linearGradient>
                    <linearGradient id={`primary-${gradIdSuffix}`} x1="0" y1="0" x2="0.5" y2="1">
                        <stop offset="0%" stopColor="var(--color-bg-primary, #0f172a)" stopOpacity="1" />
                        <stop offset="55%" stopColor="var(--color-bg-secondary, #1e293b)" stopOpacity="0.99" />
                        <stop offset="100%" stopColor="var(--color-bg-primary, #0f172a)" stopOpacity="0.98" />
                    </linearGradient>
                </defs>
                <polygon
                    points={`0,0 ${geometry.outerTopPct},0 ${geometry.outerBottomPct},100 0,100`}
                    fill={`url(#outer-${gradIdSuffix})`}
                />
                <polygon
                    points={`0,0 ${geometry.middleTopPct},0 ${geometry.middleBottomPct},100 0,100`}
                    fill={`url(#middle-${gradIdSuffix})`}
                />
                <polygon
                    points={`0,0 ${geometry.primaryTopPct},0 ${geometry.primaryBottomPct},100 0,100`}
                    fill={`url(#primary-${gradIdSuffix})`}
                />
            </svg>

            {/* 3. Left Panel Content (Brand, Badge, Middle, Bottom-Left) */}
            <div
                className={`relative z-20 h-full flex flex-col justify-between items-start ${
                    isCompactSlide ? 'px-8 py-6' : 'pl-12 pr-8 pt-7 pb-8'
                }`}
                style={{ width: `${geometry.leftPanelWidthPct}%` }}
            >
                {/* Top: Brand */}
                <div className="flex flex-col items-start gap-3">
                    {!isCompactSlide && onOpenSettings && (
                        <Brand
                            variant="fullscreen"
                            onOpenSettings={onOpenSettings}
                            onOpenQuickAccess={onOpenQuickAccess}
                        />
                    )}
                </div>

                {/* Middle */}
                <div className="w-full">{middleContent}</div>

                {/* Bottom-Left */}
                <div className="w-full">{bottomLeftContent}</div>
            </div>

            {/* 4. Top-Right Clock Card */}
            {!isCompactSlide && showClock && (
                <div className="absolute top-6 right-8 z-20">
                    <ClockHeader />
                </div>
            )}

            {/* 5. Right-Side Overlay (Officer Pills or QR Frame) */}
            {rightOverlayContent}
        </div>
    );
};

export default DiagonalSplitLayout;
