import { memo } from 'react';
import PrayerTimesList from '../PrayerTimes/PrayerTimesList';
import { useLayout } from '../../../contexts/LayoutContext';
import { useRuntimeState, useSettings } from '../../../contexts/AppStateContext';
import { getOppositeHorizontalCorner, resolveActiveSlideshowGroups } from '../../../types/appState';
import { usePrayerTimeData } from '../../../contexts/PrayerTimeContext';
import { AnimatePresence, motion } from 'framer-motion';
import { SlideStagePanel, InfoSidebarWidgets } from './MainLayoutWidgets';
import { isQrSuppressedBySlide } from '../../../utils/fullscreenHudPriority';

/**
 * MainContent - Optimized
 * Uses static/low-frequency contexts so the layout and panels do not re-render every second.
 */
const MainContent = () => {
    const { prayerItems, nextPrayer } = usePrayerTimeData();
    const { currentLayout } = useLayout();
    const { currentState, activeSlideType, activeSlideGroupId } = useRuntimeState();
    const { settings } = useSettings();

    const activeAreaGroups = resolveActiveSlideshowGroups(settings.slideshowGroups, currentState);
    const activeAreaGroup =
        (activeSlideGroupId ? activeAreaGroups.find((g) => g.id === activeSlideGroupId) : undefined) ??
        activeAreaGroups[0] ??
        null;

    const overlayPos = settings.overlayPosition || 'bottom-left';
    const resolvedQrPos = getOppositeHorizontalCorner(overlayPos);
    const qrPositionClass =
        resolvedQrPos === 'top-left'
            ? 'top-6 left-8'
            : resolvedQrPos === 'top-right'
              ? 'top-6 right-8'
              : resolvedQrPos === 'bottom-left'
                ? 'bottom-6 left-8'
                : 'bottom-6 right-8';

    const showFloatingQr =
        !activeAreaGroup?.hudItems &&
        currentState !== 'tartil' &&
        currentState !== 'tarhim' &&
        currentState !== 'live' &&
        !isQrSuppressedBySlide(activeSlideType);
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
                        <SlideStagePanel
                            orientation="horizontal"
                            showFloatingQr={showFloatingQr}
                            qrPositionClass={qrPositionClass}
                            activeAreaGroup={activeAreaGroup}
                            activeSlideType={activeSlideType}
                        />
                        <InfoSidebarWidgets orientation="horizontal" />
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
                            <SlideStagePanel
                                orientation="vertical"
                                showFloatingQr={showFloatingQr}
                                qrPositionClass={qrPositionClass}
                                activeAreaGroup={activeAreaGroup}
                                activeSlideType={activeSlideType}
                            />
                        </div>
                        <InfoSidebarWidgets orientation="vertical" />
                    </main>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default memo(MainContent);
