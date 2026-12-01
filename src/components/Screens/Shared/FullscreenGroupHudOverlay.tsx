import { memo, ReactNode, useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import QRCode from 'react-qr-code';
import { AnimatePresence, motion } from 'framer-motion';
import {
    CornerPosition,
    HudItemId,
    SlideshowGroup,
    resolveStateHudConfig,
} from '../../../types/appState';
import { useSettings } from '../../../contexts/AppStateContext';
import { usePrayerTimeData, usePrayerTimeTicker } from '../../../contexts/PrayerTimeContext';
import { getPrayerLabelWithFriday } from '../../../constants';
import { toHijri } from '../../../utils/hijri';
import { QR_SUPPRESSED_SLIDE_TYPES } from '../../../utils/fullscreenHudPriority';
import { ArtisticClock } from '../../Utils/ArtisticClocks';
import PrayerTimesList from '../PrayerTimes/PrayerTimesList';

interface FullscreenGroupHudOverlayProps {
    group: SlideshowGroup | null;
    activeSlideType?: string | null;
    onOpenSettings?: () => void;
    /** Kept for backward compatibility; Brand Simple is controlled directly by hudItems.brand_simple */
    preferBrandFullscreen?: boolean;
    /** When true (e.g. standby area slideshow), uses compact sizing for HUD elements inside the slide panel */
    isArea?: boolean;
    children?: ReactNode;
}

const CORNER_HUD_IDS: HudItemId[] = [
    'brand_simple',
    'date_card',
    'clock_mini',
    'clock_card',
    'next_prayer',
    'qr_infaq',
    'qr_finance',
    'overlay_list',
];

const ALL_CORNERS: CornerPosition[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

/**
 * Modular State Slideshow HUD Overlay.
 * Renders all 9 configurable HUD elements with per-HUD Show/Hide, 4-Corner Position,
 * Priority ordering, and automatic anti-collision shifting (side-by-side or stacked).
 */
const FullscreenGroupHudOverlay = ({
    group,
    activeSlideType,
    onOpenSettings,
    isArea = false,
    children,
}: FullscreenGroupHudOverlayProps) => {
    const { settings } = useSettings();
    const { prayerItems, nextPrayer, prayerSettings } = usePrayerTimeData();
    const { now, countdown } = usePrayerTimeTicker();
    const [overlayIndex, setOverlayIndex] = useState(0);
    const [showFinanceQr, setShowFinanceQr] = useState(false);

    const hud = useMemo(
        () => resolveStateHudConfig(group, !isArea),
        [group, isArea]
    );

    const hideQrDueToSlide = Boolean(activeSlideType && QR_SUPPRESSED_SLIDE_TYPES.has(activeSlideType));
    const canShowInfaqQr = Boolean(hud.qr_infaq?.enabled) && !hideQrDueToSlide && Boolean(settings.masjidQr?.enabled);
    const canShowFinanceQr = Boolean(hud.qr_finance?.enabled) && !hideQrDueToSlide && Boolean(settings.onlineFinance?.enabled);
    const shouldAlternateQr =
        canShowInfaqQr &&
        canShowFinanceQr &&
        hud.qr_infaq.position === hud.qr_finance.position;

    useEffect(() => {
        if (!shouldAlternateQr) {
            setShowFinanceQr(false);
            return;
        }
        const interval = setInterval(() => {
            setShowFinanceQr((prev) => !prev);
        }, 8000);
        return () => clearInterval(interval);
    }, [shouldAlternateQr]);

    // Resolve selected Text Overlay messages
    const activeOverlayMessages = useMemo(() => {
        const list = settings.overlayTextList || [];
        const selectedIds =
            group?.overlayIds ??
            group?.fullscreenExtras?.overlayIds ??
            group?.standbyExtras?.overlayIds;

        if (selectedIds && selectedIds.length > 0) {
            const byId = new Map(list.map((i) => [i.id, i]));
            return selectedIds
                .map((id) => byId.get(id))
                .filter((item): item is NonNullable<typeof item> => Boolean(item && item.content.trim()));
        }
        return list.filter((i) => i.enabled && i.content.trim());
    }, [settings.overlayTextList, group]);

    useEffect(() => {
        if (activeOverlayMessages.length <= 1) {
            setOverlayIndex(0);
            return;
        }
        const durMs = Math.max(3, activeOverlayMessages[overlayIndex % activeOverlayMessages.length]?.duration || 6) * 1000;
        const t = setTimeout(() => setOverlayIndex((prev) => (prev + 1) % activeOverlayMessages.length), durMs);
        return () => clearTimeout(t);
    }, [activeOverlayMessages, overlayIndex]);

    if (!group) {
        return <div className="w-full h-full relative overflow-hidden">{children}</div>;
    }

    const isJumatEnabled = settings.jumat?.enabled ?? true;
    const hijri = toHijri(now, prayerSettings?.hijriAdjustment || 0);
    const masehiText = format(now, 'EEEE, dd MMMM yyyy', { locale: idLocale });
    const hijriText = `${hijri.day} ${hijri.monthName} ${hijri.year} H`;
    const hhmm = format(now, 'HH:mm');
    const ss = format(now, 'ss');

    const nextPrayerLabel = nextPrayer
        ? getPrayerLabelWithFriday(nextPrayer.name, now, isJumatEnabled)
        : '';
    const nextPrayerTimeText = nextPrayer ? format(nextPrayer.time, 'HH:mm') : '';

    const currentOverlay = activeOverlayMessages[overlayIndex % Math.max(1, activeOverlayMessages.length)];
    const financeAny = settings.onlineFinance as { qrLabel?: string; label?: string; title?: string } | undefined;

    // Determine which corner HUDs are eligible to render
    const isHudRenderable = (id: HudItemId): boolean => {
        if (!hud[id]?.enabled) return false;
        switch (id) {
            case 'qr_infaq':
                return canShowInfaqQr && (!shouldAlternateQr || !showFinanceQr);
            case 'qr_finance':
                return canShowFinanceQr && (!shouldAlternateQr || showFinanceQr);
            case 'overlay_list':
                return Boolean(currentOverlay);
            case 'next_prayer':
                return Boolean(nextPrayer);
            default:
                return true;
        }
    };

    // Group active corner HUDs into the 4 corners, sorted by priority ascending (1 = highest priority)
    const cornerBuckets: Record<CornerPosition, HudItemId[]> = {
        'top-left': [],
        'top-right': [],
        'bottom-left': [],
        'bottom-right': [],
    };
    for (const id of CORNER_HUD_IDS) {
        if (isHudRenderable(id)) {
            cornerBuckets[hud[id].position].push(id);
        }
    }
    for (const corner of ALL_CORNERS) {
        cornerBuckets[corner].sort((a, b) => hud[a].priority - hud[b].priority);
    }

    // Render individual HUD card
    const renderHudItem = (id: HudItemId) => {
        switch (id) {
            case 'brand_simple':
                return (
                    <button
                        key={id}
                        type="button"
                        onClick={() => onOpenSettings?.()}
                        className={`pointer-events-auto flex items-center gap-3 rounded-2xl bg-slate-950/85 backdrop-blur-xl border border-white/15 shadow-2xl text-left hover:border-[var(--color-accent)] transition-colors ${
                            isArea ? 'px-3.5 py-2 max-w-[360px]' : 'px-5 py-3 max-w-[520px]'
                        }`}
                        aria-label="Buka Pengaturan"
                    >
                        {settings.brand.logo && (
                            <img
                                src={settings.brand.logo}
                                alt="Logo"
                                className={`${isArea ? 'w-9 h-9' : 'w-12 h-12'} rounded-full object-cover border-2 border-[var(--color-accent)]/70 shrink-0`}
                            />
                        )}
                        <div className={`${isArea ? 'text-base' : 'text-2xl'} font-black text-white leading-tight truncate`}>
                            {settings.brand.name}
                        </div>
                    </button>
                );

            case 'date_card':
                return (
                    <div
                        key={id}
                        className={`flex flex-col justify-center rounded-2xl bg-slate-950/85 backdrop-blur-xl border border-white/15 shadow-2xl ${
                            isArea ? 'px-3.5 py-2' : 'px-5 py-3'
                        }`}
                    >
                        <div className={`${isArea ? 'text-sm' : 'text-xl'} font-extrabold text-white leading-tight whitespace-nowrap`}>
                            {masehiText}
                        </div>
                        <div className={`mt-1 px-2.5 py-0.5 rounded-lg bg-[var(--color-accent)]/20 border border-[var(--color-accent)]/50 ${isArea ? 'text-xs' : 'text-sm'} font-black text-[var(--color-accent)] whitespace-nowrap w-fit`}>
                            {hijriText}
                        </div>
                    </div>
                );

            case 'clock_mini':
                return (
                    <div
                        key={id}
                        className={`flex items-baseline gap-1.5 rounded-2xl bg-slate-950/85 backdrop-blur-xl border border-[var(--color-accent)]/45 shadow-2xl font-mono tabular-nums ${
                            isArea ? 'px-3.5 py-2' : 'px-5 py-2.5'
                        }`}
                    >
                        <span className={`${isArea ? 'text-2xl' : 'text-4xl'} font-black text-white leading-none`}>
                            {hhmm}
                        </span>
                        <span className={`${isArea ? 'text-sm' : 'text-lg'} font-extrabold text-[var(--color-accent)] leading-none`}>
                            :{ss}
                        </span>
                    </div>
                );

            case 'clock_card':
                return (
                    <div
                        key={id}
                        className="flex items-center justify-center origin-center"
                        style={{
                            zoom: isArea ? 0.36 : 0.56,
                        }}
                    >
                        <ArtisticClock
                            now={now}
                            style={settings.clockStyle || 'classic'}
                            variant="header"
                        />
                    </div>
                );

            case 'next_prayer':
                return (
                    <div
                        key={id}
                        className={`bg-slate-950/90 backdrop-blur-xl border-2 border-[var(--color-accent)]/45 rounded-3xl shadow-2xl flex items-center ${
                            isArea ? 'px-4 py-2.5 gap-4' : 'px-7 py-4 gap-6'
                        }`}
                    >
                        <div className="flex flex-col items-center">
                            <span className={`${isArea ? 'text-[10px]' : 'text-xs'} font-extrabold uppercase tracking-[0.22em] text-white/60 leading-none mb-1`}>
                                Menuju
                            </span>
                            <span className={`${isArea ? 'text-lg' : 'text-3xl'} font-black uppercase tracking-wide text-[var(--color-accent)] leading-tight whitespace-nowrap`}>
                                {nextPrayerLabel}
                            </span>
                            <span className={`${isArea ? 'text-sm' : 'text-xl'} font-bold text-white/75 tracking-wider mt-0.5`}>
                                {nextPrayerTimeText}
                            </span>
                        </div>
                        <div className={`${isArea ? 'h-10' : 'h-14'} w-[2px] bg-white/15`} />
                        <div className="flex flex-col items-center">
                            <span className={`${isArea ? 'text-[10px]' : 'text-xs'} font-bold uppercase tracking-widest text-white/50 leading-none mb-1`}>
                                Hitung Mundur
                            </span>
                            <span className={`${isArea ? 'text-2xl' : 'text-5xl'} font-black font-mono text-white tabular-nums tracking-tight leading-none`}>
                                {countdown || '--:--'}
                            </span>
                        </div>
                    </div>
                );

            case 'qr_infaq':
            case 'qr_finance': {
                const isInfaq = id === 'qr_infaq';
                const qrValue = isInfaq
                    ? (settings.masjidQr?.link || 'https://masjidalgaffar.id/infaq')
                    : (settings.onlineFinance?.reportUrl || settings.onlineFinance?.url || 'https://masjidalgaffar.id/keuangan');
                const qrLabel = isInfaq
                    ? (settings.masjidQr?.label || 'INFAQ DIGITAL MASJID')
                    : (financeAny?.qrLabel || financeAny?.label || financeAny?.title || 'INFO KEUANGAN DETAIL');

                return (
                    <motion.div
                        key={id}
                        initial={{ opacity: 0, y: 10, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 1.05 }}
                        transition={{ duration: 0.4 }}
                        className="flex flex-col items-center gap-1.5"
                    >
                        <div
                            className={`relative bg-white p-1.5 rounded-xl shadow-xl border border-white/10 flex items-center justify-center ${
                                isArea ? 'w-20 h-20' : 'w-32 h-32'
                            }`}
                        >
                            <QRCode
                                value={qrValue}
                                size={isArea ? 68 : 116}
                                viewBox="0 0 256 256"
                                style={{ height: '100%', maxWidth: '100%', width: '100%' }}
                                level="M"
                            />
                        </div>
                        <div
                            className={`bg-black/70 backdrop-blur-md rounded-full border border-white/15 shadow-lg text-center ${
                                isArea ? 'px-2.5 py-0.5 max-w-[160px]' : 'px-3 py-1 max-w-[220px]'
                            }`}
                        >
                            <span
                                className={`${
                                    isArea ? 'text-[8px]' : 'text-[10px]'
                                } font-black text-white uppercase tracking-[0.05em] whitespace-nowrap drop-shadow-sm truncate block`}
                            >
                                {qrLabel}
                            </span>
                        </div>
                    </motion.div>
                );
            }

            case 'overlay_list':
                if (!currentOverlay) return null;
                return (
                    <div
                        key={id}
                        className={`bg-[var(--color-accent)] text-[var(--color-accent-content)] font-black rounded-2xl shadow-2xl border border-white/25 tracking-wide flex items-center gap-2.5 ${
                            isArea
                                ? 'text-sm px-4 py-2 max-w-[440px]'
                                : 'text-2xl px-6 py-3 max-w-[780px]'
                        }`}
                    >
                        <span className="w-2.5 h-2.5 rounded-full bg-current opacity-75 shrink-0" />
                        <span className="truncate">{currentOverlay.content}</span>
                    </div>
                );

            default:
                return null;
        }
    };

    const getCornerAnchorClass = (corner: CornerPosition, items: HudItemId[]): string => {
        const useVertical = items.some((id, idx) => idx > 0 && hud[id].shiftDirection === 'vertical');
        const basePos =
            corner === 'top-left'
                ? (isArea ? 'top-3 left-3' : 'top-6 left-6')
                : corner === 'top-right'
                    ? (isArea ? 'top-3 right-3' : 'top-6 right-6')
                    : corner === 'bottom-left'
                        ? (isArea ? 'bottom-3 left-3' : 'bottom-6 left-6')
                        : (isArea ? 'bottom-3 right-3' : 'bottom-6 right-6');

        if (useVertical) {
            const align = corner.endsWith('right') ? 'items-end' : 'items-start';
            const dir = corner.startsWith('bottom') ? 'flex-col-reverse' : 'flex-col';
            return `${basePos} ${dir} ${align}`;
        }

        // Default horizontal shift: Priority 1 stays pinned to the exact corner edge,
        // lower-priority HUDs shift inward (left corners -> shift right, right corners -> shift left)
        const align = corner.startsWith('bottom') ? 'items-end' : 'items-start';
        const dir = corner.endsWith('right') ? 'flex-row-reverse' : 'flex-row';
        return `${basePos} ${dir} ${align}`;
    };

    const showCarousel = Boolean(hud.prayer_carousel?.enabled);
    const isCarouselTop = showCarousel && hud.prayer_carousel.position.startsWith('top');
    const isCarouselBottom = showCarousel && !isCarouselTop;

    const carouselStrip = (
        <div className={`shrink-0 w-full px-4 py-2 z-30 pointer-events-none ${isArea ? 'h-[96px]' : 'h-[155px]'}`}>
            <div className="w-full h-full">
                <PrayerTimesList
                    items={prayerItems}
                    nextPrayer={nextPrayer}
                    layout="horizontal"
                />
            </div>
        </div>
    );

    return (
        <div className="w-full h-full flex flex-col relative overflow-hidden select-none">
            {isCarouselTop && carouselStrip}

            {/* SAFE SLIDE STAGE + 4-CORNER PRIORITY HUD CONTAINERS */}
            <div className="flex-1 min-h-0 relative overflow-hidden">
                <div className="w-full h-full relative">{children}</div>

                {ALL_CORNERS.map((corner) => {
                    const items = cornerBuckets[corner];
                    if (items.length === 0) return null;
                    return (
                        <div
                            key={corner}
                            className={`absolute z-30 pointer-events-none flex gap-3 max-w-[calc(100%-3rem)] ${getCornerAnchorClass(corner, items)}`}
                        >
                            <AnimatePresence mode="popLayout" initial={false}>
                                {items.map((id) => renderHudItem(id))}
                            </AnimatePresence>
                        </div>
                    );
                })}
            </div>

            {isCarouselBottom && carouselStrip}
        </div>
    );
};

export default memo(FullscreenGroupHudOverlay);
