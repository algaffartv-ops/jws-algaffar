import { memo } from 'react';
import Slide from './Slide';
import NextPrayer from './NextPrayer';
import InfoRotator from './InfoRotator';
import PrayerTimesList from '../PrayerTimes/PrayerTimesList';
import MasjidQr from '../../Utils/MasjidQr';
import FullscreenGroupHudOverlay from '../Shared/FullscreenGroupHudOverlay';
import { useLayout } from '../../../contexts/LayoutContext';
import { useRuntimeState, useSettings } from '../../../contexts/AppStateContext';
import { getOppositeHorizontalCorner, resolveActiveSlideshowGroup } from '../../../types/appState';
import { usePrayerTimeData } from '../../../contexts/PrayerTimeContext';
import { AnimatePresence, motion } from 'framer-motion';

/**
 * MainContent - Optimized
 * Uses static/low-frequency contexts so the layout and panels do not re-render every second.
 */
const MainContent = () => {
    const { prayerItems, nextPrayer } = usePrayerTimeData();
    const { currentLayout } = useLayout();
    const { currentState, activeSlideType } = useRuntimeState();
    const { settings } = useSettings();

    // Resolve active Standby SlideshowGroup HUD settings (Mode 1: Area Slideshow)
    const activeStandbyGroup = resolveActiveSlideshowGroup(settings.slideshowGroups, currentState);
    const standbyExtras = activeStandbyGroup?.standbyExtras;
    const allowFloatingQr = activeStandbyGroup && standbyExtras
        ? (standbyExtras.qrContentIds?.length || 0) > 0
        : true;

    const overlayPos = standbyExtras?.overlayPosition || settings.overlayPosition || 'bottom-left';
    const resolvedQrPos =
        standbyExtras?.qrPositionMode && standbyExtras.qrPositionMode !== 'auto_opposite'
            ? standbyExtras.qrPositionMode
            : getOppositeHorizontalCorner(overlayPos);
    const qrPositionClass =
        resolvedQrPos === 'top-left'
            ? 'top-6 left-8'
            : resolvedQrPos === 'top-right'
            ? 'top-6 right-8'
            : resolvedQrPos === 'bottom-left'
            ? 'bottom-6 left-8'
            : 'bottom-6 right-8';
    
    const isLive = currentState === 'live' || activeSlideType === 'live';
    const isQrSlide = ['qr_infaq', 'qr_finance', 'qr_jumat', 'online_finance'].includes(activeSlideType || '');
    const isHorizontal = currentLayout === 'horizontal';
    const isVerticalRight = currentLayout === 'vertical-right';

    return (
        <AnimatePresence mode="wait">
            {isHorizontal ? (
                <motion.div 
                    key="horizontal"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.8 }}
                    className="size-full flex flex-col gap-2"
                >
                    <div className="flex-[3] flex gap-2 min-h-0">
                        <motion.div
                            initial={{ opacity: 0, scale: 1.02 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 1, ease: [0.4, 0, 0.2, 1] }}
                            className="flex-[3] bg-[var(--color-panel-bg)] flex items-center justify-center text-white backdrop-blur-[12px] border border-[var(--color-border)] rounded-3xl p-0 h-full overflow-hidden relative shadow-2xl"
                        >
                            {activeStandbyGroup?.hudItems ? (
                                <FullscreenGroupHudOverlay
                                    group={activeStandbyGroup}
                                    activeSlideType={activeSlideType}
                                    isArea
                                >
                                    <Slide />
                                </FullscreenGroupHudOverlay>
                            ) : (
                                <>
                                    <Slide />
                                    {(allowFloatingQr && currentState !== 'tartil' && currentState !== 'tarhim' && !isLive && !isQrSlide) && (
                                        <div className={`absolute z-50 transition-all duration-700 ${qrPositionClass}`}>
                                            <MasjidQr />
                                        </div>
                                    )}
                                </>
                            )}
                        </motion.div>

                        <div className="flex-1 flex flex-col gap-2 h-full min-w-0 justify-end">
                            <motion.div
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.2, duration: 0.5 }}
                                className="flex-1 min-h-0 flex items-center justify-center relative overflow-hidden bg-[var(--color-panel-bg)] backdrop-blur-[12px] border border-[var(--color-border)] rounded-3xl shadow-lg"
                            >
                                <InfoRotator type="settings" />
                            </motion.div>
                            <motion.div
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.3, duration: 0.5 }}
                                className="flex-1 min-h-0 flex items-center justify-center relative overflow-hidden bg-[var(--color-panel-bg)] backdrop-blur-[12px] border border-[var(--color-border)] rounded-3xl shadow-lg"
                            >
                                <InfoRotator type="islamic" />
                            </motion.div>
                            <motion.div
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.4, duration: 0.5 }}
                                className="flex-1 min-h-0 overflow-hidden bg-[var(--color-panel-bg)] flex items-center justify-center text-white backdrop-blur-[12px] border border-[var(--color-border)] rounded-3xl shadow-lg relative"
                            >
                                <NextPrayer />
                            </motion.div>
                        </div>
                    </div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5, duration: 0.5 }}
                        className="flex-1 min-h-0"
                    >
                        <PrayerTimesList items={prayerItems} nextPrayer={nextPrayer} layout={currentLayout} />
                    </motion.div>
                </motion.div>
            ) : (
                <motion.div 
                    key="vertical"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.8 }}
                    className={`size-full flex gap-2 ${isVerticalRight ? 'flex-row-reverse' : 'flex-row'}`}
                >
                    <motion.aside
                        initial={{ opacity: 0, x: isVerticalRight ? 20 : -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.6 }}
                        className="w-[25%] h-full flex flex-col overflow-hidden"
                    >
                        <PrayerTimesList items={prayerItems} nextPrayer={nextPrayer} layout={currentLayout} />
                    </motion.aside>

                    <main className="flex-1 flex flex-col gap-2 min-w-0">
                        <div className="flex-[3] min-h-0">
                            <motion.div
                                initial={{ opacity: 0, y: -20, scale: 1.02 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                transition={{ delay: 0.2, duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
                                className="w-full bg-[var(--color-panel-bg)] flex items-center justify-center text-white backdrop-blur-[12px] border border-[var(--color-border)] rounded-3xl p-0 h-full overflow-hidden relative shadow-2xl"
                            >
                                {activeStandbyGroup?.hudItems ? (
                                    <FullscreenGroupHudOverlay
                                        group={activeStandbyGroup}
                                        activeSlideType={activeSlideType}
                                        isArea
                                    >
                                        <Slide />
                                    </FullscreenGroupHudOverlay>
                                ) : (
                                    <>
                                        <Slide />
                                        {(allowFloatingQr && currentState !== 'tartil' && currentState !== 'tarhim' && !isLive && !isQrSlide) && (
                                            <div className={`absolute z-50 transition-all duration-700 ${qrPositionClass}`}>
                                                <MasjidQr />
                                            </div>
                                        )}
                                    </>
                                )}
                            </motion.div>
                        </div>

                        <div className="flex-1 flex gap-2 min-h-0">
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.4, duration: 0.5 }}
                                className="flex-1 min-w-0 flex items-center justify-center relative overflow-hidden bg-[var(--color-panel-bg)] backdrop-blur-[12px] border border-[var(--color-border)] rounded-3xl shadow-lg"
                            >
                                <InfoRotator type="settings" />
                            </motion.div>
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.5, duration: 0.5 }}
                                className="flex-1 min-w-0 flex items-center justify-center relative overflow-hidden bg-[var(--color-panel-bg)] backdrop-blur-[12px] border border-[var(--color-border)] rounded-3xl shadow-lg"
                            >
                                <InfoRotator type="islamic" />
                            </motion.div>
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.6, duration: 0.5 }}
                                className="flex-1 bg-[var(--color-panel-bg)] backdrop-blur-[12px] border border-[var(--color-border)] rounded-3xl flex flex-col justify-center items-center text-white shadow-lg relative"
                            >
                                <NextPrayer />
                            </motion.div>
                        </div>
                    </main>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default memo(MainContent);
