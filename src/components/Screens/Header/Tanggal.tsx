import { memo, useMemo } from 'react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { toHijri } from '../../../utils/hijri';
import { usePrayerTimeData } from '../../../contexts/PrayerTimeContext';

export interface TanggalProps {
    now?: Date;
    align?: 'left' | 'center' | 'right';
    showHijri?: boolean;
    variant?: 'default' | 'subtle';
    className?: string;
}

const Tanggal = memo(({
    now: propNow,
    align = 'right',
    showHijri = true,
    variant = 'default',
    className = 'pt-6',
}: TanggalProps) => {
    const { prayerSettings, prayerItems, nextPrayer, dateString } = usePrayerTimeData();

    const { gregorianStr, hijriStr } = useMemo(() => {
        const currentDate = propNow || new Date();
        const maghrib = prayerItems.find(p => p.id === 'maghrib')?.time;
        const isPastMaghrib = Boolean(maghrib && currentDate >= maghrib);
        const totalAdjustment = (prayerSettings.hijriAdjustment || 0) + (isPastMaghrib ? 1 : 0);
        const hj = toHijri(currentDate, totalAdjustment);

        return {
            gregorianStr: format(currentDate, 'EEEE, d MMMM yyyy', { locale: id }),
            hijriStr: `${hj.day} ${hj.monthName} ${hj.year} H`
        };
    }, [propNow, prayerItems, nextPrayer, dateString, prayerSettings.hijriAdjustment]);

    const alignClass =
        align === 'left' ? 'text-left' : align === 'center' ? 'text-center' : 'text-right';

    const gregorianClass =
        variant === 'subtle'
            ? 'text-2xl text-white/50 font-medium tracking-wide whitespace-nowrap'
            : 'text-fluid-2xl font-medium text-gray-300 whitespace-nowrap';

    const hijriClass =
        variant === 'subtle'
            ? 'text-lg text-white/35 font-medium mt-1 whitespace-nowrap'
            : 'text-fluid-xl text-[var(--color-text-secondary)] opacity-90 font-semibold mt-1 whitespace-nowrap';

    return (
        <div className={`${alignClass} ${className}`.trim()}>
            <div className={gregorianClass}>
                {gregorianStr}
            </div>
            {showHijri && (
                <div className={hijriClass}>
                    {hijriStr}
                </div>
            )}
        </div>
    );
});

Tanggal.displayName = 'Tanggal';

export default Tanggal;
