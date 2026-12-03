import React, { memo } from 'react';
import { motion } from 'framer-motion';
import Slide from './Slide';
import NextPrayer from './NextPrayer';
import InfoRotator from './InfoRotator';
import MasjidQr from '../../Utils/MasjidQr';
import FullscreenGroupHudOverlay from '../Shared/FullscreenGroupHudOverlay';
import { SlideshowGroup } from '../../../types/appState';

export interface SlideStagePanelProps {
    showFloatingQr: boolean;
    qrPositionClass: string;
    orientation: 'horizontal' | 'vertical';
    activeAreaGroup?: SlideshowGroup | null;
    activeSlideType?: string | null;
}

export const SlideStagePanel: React.FC<SlideStagePanelProps> = memo(
    ({ showFloatingQr, qrPositionClass, orientation, activeAreaGroup, activeSlideType }) => (
        <motion.div
            initial={orientation === 'horizontal' ? { opacity: 0, scale: 1.02 } : { opacity: 0, y: -20, scale: 1.02 }}
            animate={orientation === 'horizontal' ? { opacity: 1, scale: 1 } : { opacity: 1, y: 0, scale: 1 }}
            transition={{
                delay: orientation === 'vertical' ? 0.2 : 0,
                duration: orientation === 'horizontal' ? 1 : 0.8,
                ease: [0.4, 0, 0.2, 1],
            }}
            className={`${
                orientation === 'horizontal' ? 'flex-[3]' : 'w-full'
            } bg-[var(--color-panel-bg)] flex items-center justify-center text-white backdrop-blur-[12px] border border-[var(--color-border)] rounded-3xl p-0 h-full overflow-hidden relative shadow-2xl`}
        >
            {activeAreaGroup?.hudItems ? (
                <FullscreenGroupHudOverlay
                    group={activeAreaGroup}
                    activeSlideType={activeSlideType}
                    isArea
                >
                    <Slide />
                </FullscreenGroupHudOverlay>
            ) : (
                <>
                    <Slide />
                    {showFloatingQr && (
                        <div className={`absolute z-50 transition-all duration-700 ${qrPositionClass}`}>
                            <MasjidQr />
                        </div>
                    )}
                </>
            )}
        </motion.div>
    )
);

SlideStagePanel.displayName = 'SlideStagePanel';

export interface InfoSidebarWidgetsProps {
    orientation: 'horizontal' | 'vertical';
}

export const InfoSidebarWidgets: React.FC<InfoSidebarWidgetsProps> = memo(({ orientation }) => {
    const isHorizontal = orientation === 'horizontal';
    const initial = isHorizontal ? { opacity: 0, x: 20 } : { opacity: 0, y: 20 };
    const animate = isHorizontal ? { opacity: 1, x: 0 } : { opacity: 1, y: 0 };
    const baseDelay = isHorizontal ? 0.2 : 0.4;
    const cardBase = isHorizontal
        ? 'flex-1 min-h-0 flex items-center justify-center relative overflow-hidden bg-[var(--color-panel-bg)] backdrop-blur-[12px] border border-[var(--color-border)] rounded-3xl shadow-lg'
        : 'flex-1 min-w-0 flex items-center justify-center relative overflow-hidden bg-[var(--color-panel-bg)] backdrop-blur-[12px] border border-[var(--color-border)] rounded-3xl shadow-lg';

    return (
        <div
            className={
                isHorizontal
                    ? 'flex-1 flex flex-col gap-2 h-full min-w-0 justify-end'
                    : 'flex-1 flex gap-2 min-h-0'
            }
        >
            <motion.div
                initial={initial}
                animate={animate}
                transition={{ delay: baseDelay, duration: 0.5 }}
                className={cardBase}
            >
                <InfoRotator type="settings" />
            </motion.div>
            <motion.div
                initial={initial}
                animate={animate}
                transition={{ delay: baseDelay + 0.1, duration: 0.5 }}
                className={cardBase}
            >
                <InfoRotator type="islamic" />
            </motion.div>
            <motion.div
                initial={initial}
                animate={animate}
                transition={{ delay: baseDelay + 0.2, duration: 0.5 }}
                className={
                    isHorizontal
                        ? 'flex-1 min-h-0 overflow-hidden bg-[var(--color-panel-bg)] flex items-center justify-center text-white backdrop-blur-[12px] border border-[var(--color-border)] rounded-3xl shadow-lg relative'
                        : 'flex-1 bg-[var(--color-panel-bg)] backdrop-blur-[12px] border border-[var(--color-border)] rounded-3xl flex flex-col justify-center items-center text-white shadow-lg relative'
                }
            >
                <NextPrayer />
            </motion.div>
        </div>
    );
});

InfoSidebarWidgets.displayName = 'InfoSidebarWidgets';
