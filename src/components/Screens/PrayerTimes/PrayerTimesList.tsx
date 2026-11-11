import { memo, useEffect, useState } from 'react';
import { format } from 'date-fns';
import { getPrayerLabelWithFriday } from '../../../constants';
import { LayoutPosition } from '../../../types/layout';
import { Sunrise, Sun, Sunset, Moon, CloudSun, MoonStar, SunMedium, SunDim } from 'lucide-react';
import { useSettings } from '../../../contexts/AppStateContext';

interface PrayerTimesListProps {
    items: { id: string; name: string; time: Date }[];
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

    // Card classes based on layout
    const getCardClass = (isNext: boolean) => {
        // Base dimensions: 1/VISIBLE_ITEMS of total space
        // We use flex-basis or percentage width/height on the item wrapper, 
        // but here we style the inner card.
        const baseClass = 'w-full h-full flex flex-col items-center justify-center transition-all duration-500 border relative overflow-hidden';

        // Add padding/margin inside the item wrapper if needed, 
        // to simulate "gap" without actual gap property breaking percentage math easily (optional).
        // Let's rely on padding inside the wrapper for spacing.

        const stateClass = isNext
            ? 'bg-[var(--color-accent)] z-10 border-[var(--color-accent)] animate-pulse-glow shadow-[0_0_20px_rgba(var(--color-accent-rgb),0.3)]' 
            : 'bg-[var(--color-panel-bg)] backdrop-blur-[12px] border-[var(--color-border)] opacity-90';

        return `${baseClass} ${stateClass} rounded-2xl`;
    };

    const getIcon = (id: string, isNext: boolean) => {
        // Dynamic icon size based on layout could be good, but fixed is safe
        const iconClass = `w-12 h-12 ${isNext ? 'text-[var(--color-accent-content)]' : 'text-[var(--color-text-secondary)]'}`;

        switch (id) {
            case 'imsak':
                return <MoonStar className={iconClass} />;
            case 'fajr':
                return <CloudSun className={iconClass} />;
            case 'sunrise':
            case 'syuruq':
                return <Sunrise className={iconClass} />;
            case 'dhuha':
                return <SunMedium className={iconClass} />;
            case 'dhuhr':
                return <Sun className={iconClass} />;
            case 'asr':
                return <SunDim className={iconClass} />;
            case 'maghrib':
                return <Sunset className={iconClass} />;
            case 'isha':
                return <Moon className={iconClass} />;
            default:
                return <MoonStar className={iconClass} />;
        }
    };

    return (
        <div className={containerClass}>
            <div style={trackStyle}>
                {displayItems.map((item, index) => {
                    // Match next prayer by ID
                    const isNext = nextPrayer?.name === item.id;
                    const label = getPrayerLabelWithFriday(item.id, new Date(), settings.jumat?.enabled ?? true);

                    // Item Wrapper Style
                    // Calculates the size of each item to be exactly 1/TotalItems of the TRACK size.
                    // Since track size is (TotalItems/VISIBLE_ITEMS) * 100%,
                    // each item is naturally sized if we use flex: 1 or correct percentage.
                    // But simpler: 
                    // Track Height = (N / 5) * 100% of Container.
                    // Item Height SHOULD be 1 / N of Track Height.
                    const itemStyle: React.CSSProperties = {
                        flex: `0 0 ${100 / displayItems.length}%`,
                        padding: isVertical ? '4px 0' : '0 4px', // Simulating gap via padding
                        boxSizing: 'border-box'
                    };

                    return (
                        <div
                            key={`${item.id}-${index}`}
                            style={itemStyle}
                            className="flex items-center justify-center"
                        >
                            <div className={getCardClass(isNext)}>
                                {/* Icon - Top Left */}
                                <div className="absolute top-2 left-3 opacity-80">
                                    {getIcon(item.id, isNext)}
                                </div>

                                {/* Content Container */}
                                <div className="flex flex-col items-center justify-center h-full w-full">
                                    {/* Label */}
                                    <div
                                        className={`
                                            text-5xl font-bold tracking-widest uppercase mb-0
                                            ${isNext ? 'text-[var(--color-accent-content)]' : 'text-[var(--color-accent)]'}
                                        `}
                                    >
                                        {label}
                                    </div>

                                    {/* Time */}
                                    <span
                                        className={`
                                            text-7xl md:text-8xl font-black tabular-nums 
                                            leading-none mt-1
                                            ${isNext ? 'text-[var(--color-accent-content)]' : 'text-[var(--color-text-primary)]'}
                                        `}
                                    >
                                        {format(item.time, 'HH:mm')}
                                    </span>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
});

export default PrayerTimesList;
