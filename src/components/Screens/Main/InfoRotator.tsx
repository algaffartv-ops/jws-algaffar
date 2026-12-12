import { useState, useEffect, memo, useMemo } from 'react';
import { BookOpen, Moon, Star } from 'lucide-react';
import { useSettings } from '../../../contexts/AppStateContext';
import { usePrayerTimeData } from '../../../contexts/PrayerTimeContext';
import { getFastingInfo, getUpcomingIslamicEvents } from '../../../utils/hijri';
import { InfoItem as SettingsInfoItem, DEFAULT_ISLAMIC_EVENTS } from '../../../types/appState';
import { motion, AnimatePresence } from 'framer-motion';

interface InfoRotatorProps {
    now?: Date;
    type: 'settings' | 'islamic'; // 'settings' for Mosque info, 'islamic' for PHBI/Fasting
}

interface InfoItem {
    title: string;
    content: string;
    subtitle?: string;
    subtitleColor?: string;
    icon: React.ElementType;
    color: string;
    fontScale?: number;
}

const InfoRotator = ({ now: propNow, type }: InfoRotatorProps) => {
    const { settings } = useSettings();
    const { prayerSettings, dateString } = usePrayerTimeData();
    const [currentIndex, setCurrentIndex] = useState(0);

    const items = useMemo(() => {
        const list: InfoItem[] = [];
        const adjustment = prayerSettings?.hijriAdjustment || 0;
        const currentDate = propNow || new Date();

        if (type === 'settings') {
            // Dynamic Info from Settings
            const settingsItems = settings.info?.items || [];
            settingsItems.filter((item: SettingsInfoItem) => item.enabled).forEach((item: SettingsInfoItem) => {
                list.push({
                    title: item.title,
                    content: item.content,
                    subtitle: item.subtitle,
                    subtitleColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
                    icon: BookOpen,
                    color: 'text-cyan-400',
                    fontScale: item.fontScale
                });
            });
        } else if (type === 'islamic') {
            // Islamic Info (Fasting & Configurable PHBI/Agenda)
            const enableSunnahFasting = settings.info?.enableSunnahFasting ?? true;
            const customIslamicEvents = settings.info?.islamicEvents ?? DEFAULT_ISLAMIC_EVENTS;
            const lookaheadDays = settings.info?.lookaheadDays ?? 60;

            if (enableSunnahFasting) {
                const fasting = getFastingInfo(currentDate, adjustment);
                const isRamadhanMode = settings.ramadhan?.isRamadhan;
                const forceShowFasting = fasting?.name.includes('Syawal');

                if (fasting && (!isRamadhanMode || forceShowFasting)) {
                    list.push({
                        title: fasting.type === 'today' ? 'PUASA HARI INI' : 'PUASA BESOK',
                        content: fasting.name,
                        subtitle: fasting.type === 'today' ? 'Sedang Berlangsung' : 'Besok',
                        subtitleColor: fasting.type === 'today' 
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' 
                            : 'bg-amber-500/20 text-amber-300 border-amber-500/30',
                        icon: Moon,
                        color: 'text-emerald-400',
                        fontScale: settings.info?.sunnahFastingFontScale
                    });
                }
            }

            const upcomingEvents = getUpcomingIslamicEvents(currentDate, adjustment, customIslamicEvents, lookaheadDays);
            upcomingEvents.forEach(event => {
                // Skip monthly ramadhan status if it's already fasting or ramadhan is active
                if (event.name.includes('Ramadhan Hari ke-')) return;

                let subtitle = '';
                let color = 'bg-blue-500/20 text-blue-300 border-blue-500/30';
                
                if (event.daysUntil === -1) {
                    subtitle = event.customSubtitle || 'Agenda Masjid';
                    color = 'bg-purple-500/20 text-purple-300 border-purple-500/30';
                } else if (event.daysUntil === 0) {
                    subtitle = 'Hari Ini';
                    color = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
                } else if (event.daysUntil === 1) {
                    subtitle = 'Besok';
                    color = 'bg-amber-500/20 text-amber-300 border-amber-500/30';
                } else {
                    subtitle = `${event.daysUntil} Hari Lagi`;
                    color = 'bg-blue-500/20 text-blue-300 border-blue-500/30';
                }

                list.push({
                    title: event.daysUntil === 0 ? 'INFO TERKINI' : 'AGENDA ISLAMI',
                    content: event.name,
                    subtitle: subtitle,
                    subtitleColor: color,
                    icon: Star,
                    color: 'text-amber-400',
                    fontScale: event.fontScale
                });
            });

            // Fallback so it never shows a blank box
            if (list.length === 0) {
                list.push({
                    title: 'AGENDA ISLAMI',
                    content: 'Tidak ada agenda terdekat',
                    subtitle: 'Bulan ini',
                    subtitleColor: 'bg-gray-500/20 text-gray-300 border-gray-500/30',
                    icon: Star,
                    color: 'text-gray-400'
                });
            }
        }

        return list;
    }, [type, settings.info, settings.ramadhan?.isRamadhan, dateString, propNow, prayerSettings?.hijriAdjustment]);

    useEffect(() => {
        if (items.length <= 1) return;
        const interval = setInterval(() => {
            setCurrentIndex(prev => (prev + 1) % items.length);
        }, 8000);
        return () => clearInterval(interval);
    }, [items.length]);

    if (items.length === 0) return null;

    const currentItem = items[currentIndex % items.length] || items[0];
    const Icon = currentItem.icon;

    const getBaseFontPx = (text: string): number => {
        const len = text.length;
        if (len > 40) return 20;
        if (len > 35) return 24;
        if (len > 20) return 30;
        if (len > 15) return 36;
        return 48;
    };

    const getFontSizeClass = (text: string) => {
        const len = text.length;
        if (len > 40) return 'text-lg md:text-xl';
        if (len > 35) return 'text-xl md:text-2xl';
        if (len > 20) return 'text-2xl md:text-3xl';
        if (len > 15) return 'text-3xl md:text-4xl';
        return 'text-4xl md:text-5xl';
    };

    const resolvedScale = Math.max(60, Math.min(160, currentItem.fontScale ?? 100));
    const customFontStyle = resolvedScale !== 100
        ? { fontSize: `${Math.round(getBaseFontPx(currentItem.content) * (resolvedScale / 100))}px` }
        : undefined;

    return (
        <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center overflow-hidden p-4">
            {/* Background Glow */}
            <motion.div 
                key={`${currentItem.title}-glow`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className={`absolute inset-0 bg-gradient-to-t from-[var(--color-accent)]/10 to-transparent opacity-30`}
            />

            <AnimatePresence mode="wait">
                <motion.div
                    key={`${currentItem.title}-${currentItem.content}`}
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.95 }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                    className="w-full h-full flex flex-col items-center justify-center relative z-10"
                >
                    <div className="absolute top-0 left-0 w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center overflow-hidden">
                        <div className={`absolute inset-0 opacity-20 ${currentItem.color.replace('text-', 'bg-')}`} />
                        <Icon className={`w-6 h-6 ${currentItem.color} drop-shadow-md`} />
                    </div>

                    <div className="w-full flex justify-center mt-4">
                        <p className="text-[var(--color-text-secondary)] text-lg md:text-xl font-black uppercase tracking-[0.25em] truncate opacity-70">
                            {currentItem.title}
                        </p>
                    </div>

                    <div className="w-full flex-1 flex items-center justify-center min-h-[3rem] px-2 text-center">
                        <h2
                            className={`font-black text-white leading-tight tracking-wide drop-shadow-2xl w-full ${resolvedScale === 100 ? getFontSizeClass(currentItem.content) : ''}`}
                            style={customFontStyle}
                        >
                            {currentItem.content}
                        </h2>
                    </div>

                    <div className="mb-2">
                        {currentItem.subtitle && (
                            <div className="w-full flex justify-center min-h-[1.75rem] items-center">
                                <span className={`text-base md:text-lg font-bold px-4 py-1.5 rounded-full border inline-block ${currentItem.subtitleColor || 'bg-white/10 text-gray-300 border-white/10'} uppercase tracking-wider shadow-lg`}>
                                    {currentItem.subtitle}
                                </span>
                            </div>
                        )}
                    </div>
                </motion.div>
            </AnimatePresence>
        </div>
    );
};

export default memo(InfoRotator);
