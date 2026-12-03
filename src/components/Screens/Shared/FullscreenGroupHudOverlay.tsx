import { memo, ReactNode, useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
    AREA_HUD_ITEM_IDS,
    CornerPosition,
    HudItemId,
    SlideshowGroup,
    resolveStateHudConfig,
} from '../../../types/appState';
import { useRuntimeState, useSettings } from '../../../contexts/AppStateContext';
import { usePrayerTimeData } from '../../../contexts/PrayerTimeContext';
import {
    isClockSuppressedBySlide,
    isQrSuppressedBySlide,
} from '../../../utils/fullscreenHudPriority';
import Brand from '../Header/Brand';
import Tanggal from '../Header/Tanggal';
import { OverlayPillBanner } from '../OverlayText/OverlayText';
import OneSlidePrayerTime from '../PrayerTimes/OneSlidePrayerTime';
import {
    ALL_HUD_POSITIONS,
    ANCHORED_HUD_IDS,
    getPositionAnchorClass,
} from './HudCards/hudLayout';
import {
    HudClockCard,
    HudNextPrayerCard,
    HudPrayerCarouselStrip,
    HudQrCard,
} from './HudCards/HudWidgets';

interface FullscreenGroupHudOverlayProps {
    group: SlideshowGroup | null;
    activeSlideType?: string | null;
    onOpenSettings?: () => void;
    onOpenQuickAccess?: () => void;
    /** Kept for backward compatibility */
    preferBrandFullscreen?: boolean;
    /** Kept for backward compatibility */
    isArea?: boolean;
    children?: ReactNode;
}

/**
 * Modular Fullscreen State Slideshow HUD Overlay.
 * Mendukung 6 posisi (Kiri/Tengah/Kanan Atas & Bawah), prioritas & anti-bentrok,
 * serta tampilan UI yang konsisten dengan Layar Utama (Brand, Tanggal, Overlay, Prayer Carousel, One Slide Prayer Time).
 */
const FullscreenGroupHudOverlay = ({
    group,
    activeSlideType,
    onOpenSettings,
    onOpenQuickAccess,
    isArea = false,
    children,
}: FullscreenGroupHudOverlayProps) => {
    const { settings } = useSettings();
    const { activeSlideType: runtimeActiveSlideType } = useRuntimeState();
    const { prayerItems, nextPrayer } = usePrayerTimeData();
    const [overlayIndex, setOverlayIndex] = useState(0);
    const [showFinanceQr, setShowFinanceQr] = useState(false);

    const hud = useMemo(
        () => resolveStateHudConfig(group, !isArea),
        [group, isArea]
    );

    const effectiveSlideType = activeSlideType !== undefined ? activeSlideType : runtimeActiveSlideType;
    // Aturan wajib:
    // 1. Jika yang tampil slide Jam Analog -> Card Jam Digital otomatis hide
    // 2. Jika slide QR Infaq / QR Finance tayang -> Card QR Infaq / QR Finance otomatis hide
    const hideClockDueToSlide = isClockSuppressedBySlide(effectiveSlideType);
    const hideQrDueToSlide = isQrSuppressedBySlide(effectiveSlideType);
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

    const currentOverlay = activeOverlayMessages[overlayIndex % Math.max(1, activeOverlayMessages.length)];
    const financeAny = settings.onlineFinance as { qrLabel?: string; label?: string; title?: string } | undefined;

    const isHudRenderable = (id: HudItemId): boolean => {
        if (isArea && !AREA_HUD_ITEM_IDS.has(id)) return false;
        if (!hud[id]?.enabled) return false;
        switch (id) {
            case 'clock_card':
                return !hideClockDueToSlide;
            case 'qr_infaq':
                return canShowInfaqQr && (!shouldAlternateQr || !showFinanceQr);
            case 'qr_finance':
                return canShowFinanceQr && (!shouldAlternateQr || showFinanceQr);
            case 'overlay_list':
                return Boolean(currentOverlay);
            case 'next_prayer':
                return Boolean(nextPrayer);
            case 'one_slide_prayer_time':
                return prayerItems.length > 0;
            default:
                return true;
        }
    };

    // Group active HUDs into the 6 positions, sorted by priority ascending (1 = highest priority)
    const positionBuckets: Record<CornerPosition, HudItemId[]> = {
        'top-left': [],
        'top-center': [],
        'top-right': [],
        'bottom-left': [],
        'bottom-center': [],
        'bottom-right': [],
    };
    for (const id of ANCHORED_HUD_IDS) {
        if (isHudRenderable(id)) {
            const pos = hud[id].position;
            const targetPos: CornerPosition = pos in positionBuckets ? pos : 'top-left';
            positionBuckets[targetPos].push(id);
        }
    }
    for (const pos of ALL_HUD_POSITIONS) {
        positionBuckets[pos].sort((a, b) => hud[a].priority - hud[b].priority);
    }

    const showCarousel = !isArea && Boolean(hud.prayer_carousel?.enabled);
    const isCarouselTop = showCarousel && hud.prayer_carousel.position.startsWith('top');
    const isCarouselBottom = showCarousel && !isCarouselTop;

    const renderHudItem = (
        id: HudItemId,
        position: CornerPosition,
        indexInBucket: number,
        isVerticalStack: boolean
    ) => {
        switch (id) {
            case 'brand': {
                const isFlushTop =
                    position.startsWith('top') &&
                    !isCarouselTop &&
                    (!isVerticalStack || indexInBucket === 0);
                return (
                    <div
                        key={id}
                        className={`pointer-events-auto shrink-0 ${isFlushTop ? '-mt-6' : ''}`.trim()}
                    >
                        <Brand
                            onOpenSettings={() => onOpenSettings?.()}
                            onOpenQuickAccess={onOpenQuickAccess}
                        />
                    </div>
                );
            }

            case 'date_card': {
                const align = position.endsWith('left')
                    ? 'left'
                    : position.endsWith('center')
                        ? 'center'
                        : 'right';
                return (
                    <div key={id} data-testid="hud-date-card" className="shrink-0">
                        <Tanggal
                            align={align}
                            className="pt-0 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
                        />
                    </div>
                );
            }

            case 'clock_card': {
                const isFlushTop =
                    position.startsWith('top') &&
                    !isCarouselTop &&
                    (!isVerticalStack || indexInBucket === 0);
                return <HudClockCard key={id} flushTop={isFlushTop} />;
            }

            case 'next_prayer':
                if (!nextPrayer) return null;
                return <HudNextPrayerCard key={id} nextPrayer={nextPrayer} />;

            case 'one_slide_prayer_time':
                if (prayerItems.length === 0) return null;
                return (
                    <div key={id} className="shrink-0">
                        <OneSlidePrayerTime
                            items={prayerItems}
                            nextPrayer={nextPrayer}
                        />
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
                    <HudQrCard
                        key={id}
                        qrValue={qrValue}
                        qrLabel={qrLabel}
                        testId={`hud-${id.replace('_', '-')}`}
                    />
                );
            }

            case 'overlay_list': {
                if (!currentOverlay) return null;
                const isAtEdge = isVerticalStack || indexInBucket === 0;
                const isLeftEdge = position.endsWith('left') && isAtEdge;
                const isRightEdge = position.endsWith('right') && isAtEdge;
                const edge: 'left' | 'right' | 'center' = isLeftEdge
                    ? 'left'
                    : isRightEdge
                        ? 'right'
                        : 'center';
                const edgeFlushClass = isLeftEdge ? '-ml-6' : isRightEdge ? '-mr-6' : '';

                return (
                    <div key={id} className={`max-w-[1380px] ${edgeFlushClass}`.trim()}>
                        <OverlayPillBanner
                            message={currentOverlay.content}
                            animationKey={overlayIndex}
                            edge={edge}
                        />
                    </div>
                );
            }

            default:
                return null;
        }
    };

    return (
        <div className="w-full h-full relative overflow-hidden select-none">
            {/* FULL-BLEED SLIDE LAYER (100% layar penuh termasuk di belakang Carousel Prayer Times) */}
            <div data-testid="hud-slide-layer" className="absolute inset-0 w-full h-full overflow-hidden">
                {children}
            </div>

            {/* TRANSPARENT HUD OVERLAY LAYER (6-POSITION PRIORITY HUD + TRANSPARENT CAROUSEL STRIP) */}
            <div className="absolute inset-0 z-30 flex flex-col pointer-events-none bg-transparent">
                {isCarouselTop && (
                    <HudPrayerCarouselStrip prayerItems={prayerItems} nextPrayer={nextPrayer} />
                )}

                <div className="flex-1 min-h-0 relative overflow-visible pointer-events-none">
                    {ALL_HUD_POSITIONS.map((pos) => {
                        const items = positionBuckets[pos];
                        if (items.length === 0) return null;
                        const { className: anchorClass, isVertical } = getPositionAnchorClass(
                            pos,
                            items,
                            hud,
                            isCarouselTop,
                            isCarouselBottom
                        );
                        const hasBrand = items.includes('brand');
                        return (
                            <div
                                key={pos}
                                data-hud-position={pos}
                                className={`absolute ${hasBrand ? 'z-40' : 'z-30'} pointer-events-none flex gap-3 ${anchorClass}`}
                            >
                                <AnimatePresence mode="popLayout" initial={false}>
                                    {items.map((id, idx) => renderHudItem(id, pos, idx, isVertical))}
                                </AnimatePresence>
                            </div>
                        );
                    })}
                </div>

                {isCarouselBottom && (
                    <HudPrayerCarouselStrip prayerItems={prayerItems} nextPrayer={nextPrayer} />
                )}
            </div>
        </div>
    );
};

export default memo(FullscreenGroupHudOverlay);
