import { memo } from 'react';
import Brand from './Brand';
import ClockHeader from './ClockHeader';
import Tanggal from './Tanggal';
import { useAdaptiveClockShift } from '../../../hooks/useAdaptiveClockShift';

interface HeaderProps {
    onOpenSettings: () => void;
    onOpenQuickAccess?: () => void;
}

const Header = memo(({ onOpenSettings, onOpenQuickAccess }: HeaderProps) => {
    const { containerRef, brandRef, clockRef, rightRef, shiftX } = useAdaptiveClockShift({
        minGap: 28,
        rightGap: 24,
    });

    return (
        <div ref={containerRef} className="relative w-full h-full flex justify-between items-start min-h-[160px]">
            {/* Area Logo & Nama Masjid (Left) */}
            <div ref={brandRef} className="z-20 flex-shrink-0 max-w-[65%]">
                <Brand onOpenSettings={onOpenSettings} onOpenQuickAccess={onOpenQuickAccess} />
            </div>

            {/* Area Jam (Centered by default, shifts to the right if Brand widens) */}
            <div
                ref={clockRef}
                className="absolute top-0 left-1/2 z-10 pointer-events-auto transition-transform duration-300 ease-out flex-shrink-0"
                style={{
                    transform: `translateX(calc(-50% + ${shiftX}px))`,
                }}
            >
                <ClockHeader />
            </div>

            {/* Area Tanggal (Right) */}
            <div ref={rightRef} className="z-20 flex-shrink-0">
                <Tanggal />
            </div>
        </div>
    );
});

export default Header;
