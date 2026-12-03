import { memo, useEffect } from 'react';
import Brand from './Brand';
import ClockHeader from './ClockHeader';
import Tanggal from './Tanggal';
import { useAdaptiveClockShift } from '../../../hooks/useAdaptiveClockShift';
import { useRuntimeState } from '../../../contexts/AppStateContext';
import { isClockSuppressedBySlide } from '../../../utils/fullscreenHudPriority';

interface HeaderProps {
    onOpenSettings: () => void;
    onOpenQuickAccess?: () => void;
}

const Header = memo(({ onOpenSettings, onOpenQuickAccess }: HeaderProps) => {
    const { activeSlideType } = useRuntimeState();
    const hideDigitalClock = isClockSuppressedBySlide(activeSlideType);
    const { containerRef, brandRef, clockRef, rightRef, shiftX, calculateShift } = useAdaptiveClockShift({
        minGap: 28,
        rightGap: 24,
    });

    useEffect(() => {
        if (!hideDigitalClock) {
            calculateShift();
        }
    }, [hideDigitalClock, calculateShift]);

    return (
        <div ref={containerRef} className="relative w-full h-full flex justify-between items-start">
            {/* Area Logo & Nama Masjid (Left) */}
            <div ref={brandRef} className="z-40 flex-shrink-0 max-w-[65%]">
                <Brand onOpenSettings={onOpenSettings} onOpenQuickAccess={onOpenQuickAccess} />
            </div>

            {/* Area Jam (Centered by default, shifts to the right if Brand widens; hidden when Analog Clock slide is active) */}
            <div
                ref={clockRef}
                data-testid="header-clock-slot"
                className={`absolute top-0 left-1/2 z-30 transition-transform duration-300 ease-out flex-shrink-0 ${
                    hideDigitalClock ? 'pointer-events-none' : 'pointer-events-auto'
                }`}
                style={{
                    transform: `translateX(calc(-50% + ${shiftX}px))`,
                }}
            >
                {!hideDigitalClock && <ClockHeader />}
            </div>

            {/* Area Tanggal (Right) */}
            <div ref={rightRef} className="z-20 flex-shrink-0">
                <Tanggal />
            </div>
        </div>
    );
});

export default Header;
