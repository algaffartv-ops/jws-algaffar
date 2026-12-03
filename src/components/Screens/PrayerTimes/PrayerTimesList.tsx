import { memo, useEffect, useState } from 'react';
import { LayoutPosition } from '../../../types/layout';
import { useSettings } from '../../../contexts/AppStateContext';
import PrayerTimeCard, { PrayerTimeItem } from './PrayerTimeCard';

interface PrayerTimesListProps {
    items: PrayerTimeItem[];
    nextPrayer: { name: string; time: Date } | null;
    layout: LayoutPosition;
}

const TRANSITION_DURATION = 1200; // 1.2s for smoother natural feel

const PrayerTimesList = memo(({ items, nextPrayer, layout }: PrayerTimesListProps) => {
    const { settings } = useSettings();
    const [activeIndex, setActiveIndex] = useState(0);
    const [isTransitioning, setIsTransitioning] = useState(true);

    const isVertical = layout === 'vertical-left' || layout === 'vertical-right';

    // Determine how many items are visible simultaneously
    // Horizontal gets fewer items (4) to make each card wider
    const VISIBLE_ITEMS = 4;

    // Get duration from settings, default to 3 seconds if not set
    // settings.prayerTimeScrollInterval is in seconds
    const scrollInterval = (settings.prayerTimeScrollInterval || 3) * 1000;

    // Create a circular buffer for seamless scrolling.
    // We append the first VISIBLE_ITEMS to the end of the list.
    // Example: A B C D E F G H -> A B C D E F G H [A B C D E]
    const displayItems = [...items, ...items.slice(0, VISIBLE_ITEMS)];

    // Auto-scroll logic
    useEffect(() => {
        // Pause scrolling during snap transition
        if (!isTransitioning || items.length === 0) return;

        const timer = setTimeout(() => {
            setActiveIndex((prev) => prev + 1);
        }, scrollInterval);

        return () => clearTimeout(timer);
    }, [activeIndex, scrollInterval, isTransitioning, items.length]);

    // Handle seamless loop transition
    useEffect(() => {
        if (items.length === 0) return;

        // If we've scrolled past the original list length (i.e., we are viewing the cloned items)
        if (activeIndex >= items.length) {
            // Wait for the transition to finish, then snap back to 0 without transition
            const snapTimeout = setTimeout(() => {
                setIsTransitioning(false);
                setActiveIndex(0);
            }, TRANSITION_DURATION);

            return () => clearTimeout(snapTimeout);
        }

        // Re-enable transition if it was disabled
        if (activeIndex === 0 && !isTransitioning) {
            const rafId = requestAnimationFrame(() => {
                setIsTransitioning(true);
            });
            return () => cancelAnimationFrame(rafId);
        }
    }, [activeIndex, isTransitioning, items.length]);

    // Container classes based on layout
    const containerClass = isVertical
        ? 'h-full w-full overflow-hidden relative'
        : 'w-full h-full overflow-hidden relative';

    // Styles for the sliding track
    const trackStyle: React.CSSProperties = {
        display: 'flex',
        flexDirection: isVertical ? 'column' : 'row',
        height: isVertical ? `${(displayItems.length / VISIBLE_ITEMS) * 100}%` : '100%',
        width: isVertical ? '100%' : `${(displayItems.length / VISIBLE_ITEMS) * 100}%`,
        transform: isVertical
            ? `translateY(-${(activeIndex / displayItems.length) * 100}%)`
            : `translateX(-${(activeIndex / displayItems.length) * 100}%)`,
        transition: isTransitioning ? `transform ${TRANSITION_DURATION}ms cubic-bezier(0.25, 0.1, 0.25, 1.0)` : 'none',
    };

    const jumatEnabled = settings.jumat?.enabled ?? true;

    return (
        <div className={containerClass}>
            <div style={trackStyle}>
                {displayItems.map((item, index) => {
                    const isNext = nextPrayer?.name === item.id;
                    const itemStyle: React.CSSProperties = {
                        flex: `0 0 ${100 / displayItems.length}%`,
                        padding: isVertical ? '4px 0' : '0 4px', // Simulating gap via padding
                        boxSizing: 'border-box',
                    };

                    return (
                        <div
                            key={`${item.id}-${index}`}
                            style={itemStyle}
                            className="flex items-center justify-center"
                        >
                            <PrayerTimeCard
                                item={item}
                                isNext={isNext}
                                jumatEnabled={jumatEnabled}
                            />
                        </div>
                    );
                })}
            </div>
        </div>
    );
});

PrayerTimesList.displayName = 'PrayerTimesList';

export default PrayerTimesList;
