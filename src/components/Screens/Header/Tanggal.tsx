import { memo, useMemo } from 'react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { toHijri } from '../../../utils/hijri';
import { usePrayerTimeData } from '../../../contexts/PrayerTimeContext';

interface TanggalProps {
    now?: Date;
}

const Tanggal = memo(({ now: propNow }: TanggalProps) => {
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

    return (
        <div className="text-right pt-6">
            <div className="text-fluid-2xl font-medium text-gray-300">
                {gregorianStr}
            </div>
            <div className="text-fluid-xl text-[var(--color-text-secondary)] opacity-90 font-semibold mt-1">
                {hijriStr}
            </div>
        </div>
    );
});

export default Tanggal;
