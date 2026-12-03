import { memo, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useSettings } from '../../../contexts/AppStateContext';
import PrayerTimeCard, { PrayerTimeItem } from './PrayerTimeCard';

export type OneSlidePrayerTimeItem = PrayerTimeItem;

export interface OneSlidePrayerTimeProps {
    items: OneSlidePrayerTimeItem[];
    nextPrayer: { name: string; time: Date } | null;
    className?: string;
    intervalMs?: number;
}

/**
 * One Slide Prayer Time
 * Menampilkan 1 kartu waktu sholat dari 8 waktu secara bergantian
 * dengan animasi halus dan bersih bergulir dari bawah ke atas,
 * memakai komponen kartu tunggal PrayerTimeCard yang sama dengan PrayerTimesList.
 */
const OneSlidePrayerTime = memo(({
    items,
    nextPrayer,
    className = 'w-[420px] h-[204px]',
    intervalMs,
}: OneSlidePrayerTimeProps) => {
    const { settings } = useSettings();
    const [activeIndex, setActiveIndex] = useState(0);

    const scrollInterval = intervalMs ?? (settings.prayerTimeScrollInterval || 3) * 1000;

    // Reset indeks secara aman jika jumlah item berubah
    useEffect(() => {
        if (items.length === 0) {
            setActiveIndex(0);
        } else if (activeIndex >= items.length) {
            setActiveIndex(0);
        }
    }, [items.length, activeIndex]);

    // Rotasi otomatis bergantian antar seluruh 8 waktu sholat
    useEffect(() => {
        if (items.length <= 1) return;

        const timer = setInterval(() => {
            setActiveIndex((prev) => (prev + 1) % items.length);
        }, scrollInterval);

        return () => clearInterval(timer);
    }, [items.length, scrollInterval]);

    if (items.length === 0) return null;

    const safeIndex = activeIndex % items.length;
    const item = items[safeIndex];
    const isNext = nextPrayer?.name === item.id;
    const jumatEnabled = settings.jumat?.enabled ?? true;

    return (
        <div
            className={`relative overflow-hidden rounded-2xl ${className}`}
            data-testid="one-slide-prayer-time"
        >
            <AnimatePresence initial={false} mode="sync">
                <motion.div
                    key={`${item.id}-${safeIndex}`}
                    initial={{ y: '104%', opacity: 0.25 }}
                    animate={{ y: '0%', opacity: 1 }}
                    exit={{ y: '-104%', opacity: 0.25 }}
                    transition={{
                        duration: 0.85,
                        ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{ willChange: 'transform, opacity' }}
                    className="absolute inset-0 w-full h-full"
                >
                    <PrayerTimeCard
                        item={item}
                        isNext={isNext}
                        jumatEnabled={jumatEnabled}
                        contentClassName="px-4"
                    />
                </motion.div>
            </AnimatePresence>
        </div>
    );
});

OneSlidePrayerTime.displayName = 'OneSlidePrayerTime';

export default OneSlidePrayerTime;
