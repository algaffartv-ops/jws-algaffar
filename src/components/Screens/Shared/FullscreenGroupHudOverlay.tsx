import { memo, ReactNode, useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import QRCode from 'react-qr-code';
import {
    CornerPosition,
    DEFAULT_SLIDESHOW_OVERLAY_SETTINGS,
    SlideshowGroup,
    getOppositeHorizontalCorner,
} from '../../../types/appState';
import { useSettings } from '../../../contexts/AppStateContext';
import { usePrayerTimeData, usePrayerTimeTicker } from '../../../contexts/PrayerTimeContext';
import { getPrayerLabelWithFriday } from '../../../constants';
import { toHijri } from '../../../utils/hijri';
import {
    QR_SUPPRESSED_SLIDE_TYPES,
    overlayPillPositionClass,
    resolveGroupCornerHudLayout,
    resolveIdentityHudWinner,
    stageCornerPositionClass,
} from '../../../utils/fullscreenHudPriority';
import Brand from '../Header/Brand';
import PrayerTimesList from '../PrayerTimes/PrayerTimesList';

interface FullscreenGroupHudOverlayProps {
    group: SlideshowGroup | null;
    activeSlideType?: string | null;
    onOpenSettings?: () => void;
    /** Priority 1: Brand Fullscreen (default true). Set false to fall back to Priority 2 (Card Identitas Simple). */
    preferBrandFullscreen?: boolean;
    children?: ReactNode;
}

/**
 * Modular Fullscreen Layout & HUD Shell mirroring alGaffar_tv's FullscreenGroupHudOverlay.
 * Uses a 3-row safe-area flex structure (Top HUD Bar -> Flex Slide Stage -> Bottom Prayer Carousel)
 * so slides (such as BigAnalogClock, Welcome, Finance, Images) and corner overlays NEVER overlap
 * the header bar or bottom prayer carousel.
 */
const FullscreenGroupHudOverlay = ({
    group,
    activeSlideType,
    onOpenSettings,
    preferBrandFullscreen = true,
    children,
}: FullscreenGroupHudOverlayProps) => {
    const { settings } = useSettings();
    const { prayerItems, nextPrayer, prayerSettings } = usePrayerTimeData();
    const { now, countdown } = usePrayerTimeTicker();
    const [overlayIndex, setOverlayIndex] = useState(0);
    const [qrIndex, setQrIndex] = useState(0);

    const extras = group?.fullscreenExtras || DEFAULT_SLIDESHOW_OVERLAY_SETTINGS;

    // Resolve selected Text Overlay messages
    const activeOverlayMessages = useMemo(() => {
        const list = settings.overlayTextList || [];
        if (!extras.overlayIds || extras.overlayIds.length === 0) return [];
        const byId = new Map(list.map((i) => [i.id, i]));
        return extras.overlayIds
            .map((id) => byId.get(id))
            .filter((item): item is NonNullable<typeof item> => Boolean(item && item.content.trim()));
    }, [settings.overlayTextList, extras.overlayIds]);

    useEffect(() => {
        if (activeOverlayMessages.length <= 1) {
            setOverlayIndex(0);
            return;
        }
        const durMs = Math.max(3, activeOverlayMessages[overlayIndex % activeOverlayMessages.length]?.duration || 6) * 1000;
        const t = setTimeout(() => setOverlayIndex((prev) => (prev + 1) % activeOverlayMessages.length), durMs);
        return () => clearTimeout(t);
    }, [activeOverlayMessages, overlayIndex]);

    // Resolve rotating QR cards (QR Infaq & QR Keuangan)
    const qrCards = useMemo(() => {
        const cards: Array<{ id: string; badge: string; label: string; link: string; accent: string }> = [];
        const wanted = extras.qrContentIds || [];
        if (wanted.includes('qr_infaq') && settings.masjidQr?.enabled) {
            cards.push({
                id: 'qr_infaq',
                badge: 'QR INFAQ MASJID',
                label: settings.masjidQr.label || 'Infaq & Sedekah Digital',
                link: settings.masjidQr.link || 'https://masjidalgaffar.id/infaq',
                accent: 'border-emerald-400/60 text-emerald-300',
            });
        }
        if (wanted.includes('qr_finance') && settings.onlineFinance?.enabled) {
            const financeAny = settings.onlineFinance as { qrLabel?: string; label?: string; title?: string };
            cards.push({
                id: 'qr_finance',
                badge: 'QR KAS ONLINE',
                label: financeAny.qrLabel || financeAny.label || financeAny.title || 'Laporan Keuangan Online',
                link: settings.onlineFinance.reportUrl || settings.onlineFinance.url || 'https://masjidalgaffar.id/keuangan',
                accent: 'border-sky-400/60 text-sky-300',
            });
        }
        return cards;
    }, [extras.qrContentIds, settings.masjidQr, settings.onlineFinance]);

    useEffect(() => {
        if (qrCards.length <= 1) {
            setQrIndex(0);
            return;
        }
        const t = setInterval(() => setQrIndex((prev) => (prev + 1) % qrCards.length), 8000);
        return () => clearInterval(t);
    }, [qrCards.length]);

    // No active SlideshowGroup: just render children directly
    if (!group) {
        return <div className="w-full h-full relative overflow-hidden">{children}</div>;
    }

    const identityWinner = resolveIdentityHudWinner(
        preferBrandFullscreen,
        Boolean(group.showIdentitySimple)
    );
    const hasHeaderHud = Boolean(identityWinner) || group.showDateCard || group.showClockCard;
    const isHeaderReversed = group.hudHeaderPosition === 'top-reversed';
    const isJumatEnabled = settings.jumat?.enabled ?? true;

    const hijri = toHijri(now, prayerSettings?.hijriAdjustment || 0);
    const masehiText = format(now, 'EEEE, dd MMMM yyyy', { locale: idLocale });
    const hijriText = `${hijri.day} ${hijri.monthName} ${hijri.year} H`;
    const hhmm = format(now, 'HH:mm');
    const ss = format(now, 'ss');

    const preferredOverlayPos: CornerPosition = extras.overlayPosition || 'bottom-left';
    const preferredQrPos: CornerPosition =
        extras.qrPositionMode === 'auto_opposite' || !extras.qrPositionMode
            ? getOppositeHorizontalCorner(preferredOverlayPos)
            : extras.qrPositionMode;

    // Card Next Prayer appears only when entering threshold (default 30 min before Adzan)
    const preferredNextPrayerPos: CornerPosition = group.nextPrayerPosition || 'bottom-right';
    const thresholdMinutes = settings.standbySlideshow?.nextPrayerThresholdMinutes ?? 30;
    const secondsUntilNextPrayer = nextPrayer?.time
        ? Math.floor((nextPrayer.time.getTime() - now.getTime()) / 1000)
        : Number.POSITIVE_INFINITY;
    const isNextPrayerEligible =
        Boolean(group.showNextPrayerCard) &&
        Boolean(nextPrayer) &&
        secondsUntilNextPrayer > 0 &&
        secondsUntilNextPrayer <= thresholdMinutes * 60;

    const hideQrDueToSlide = Boolean(activeSlideType && QR_SUPPRESSED_SLIDE_TYPES.has(activeSlideType));
    const isQrEligible = !hideQrDueToSlide && qrCards.length > 0;
    const isOverlayEligible = activeOverlayMessages.length > 0;

    // Strict priority & anti-collision corner allocation:
    // Priority 1: Next Prayer Card -> Priority 2: Floating QR Card -> Priority 3: Text Overlay Pill
    const resolvedCorners = resolveGroupCornerHudLayout({
        hasNextPrayer: isNextPrayerEligible,
        preferredNextPrayerPos,
        hasQr: isQrEligible,
        preferredQrPos,
        hasOverlay: isOverlayEligible,
        preferredOverlayPos,
    });

    const resolvedOverlayPos = resolvedCorners.overlayPos;
    const resolvedQrCorner = resolvedCorners.qrPos;
    const resolvedNextPrayerCorner = resolvedCorners.nextPrayerPos;
    const isOverlayRight = resolvedOverlayPos === 'bottom-right' || resolvedOverlayPos === 'top-right';

    const currentOverlay = resolvedOverlayPos
        ? activeOverlayMessages[overlayIndex % Math.max(1, activeOverlayMessages.length)]
        : undefined;
    const currentQr = resolvedQrCorner
        ? qrCards[qrIndex % Math.max(1, qrCards.length)]
        : undefined;
    const hasBottomCarousel = Boolean(group.showPrayerCarousel);

    const nextPrayerLabel = nextPrayer
        ? getPrayerLabelWithFriday(nextPrayer.name, now, isJumatEnabled)
        : '';
    const nextPrayerTimeText = nextPrayer ? format(nextPrayer.time, 'HH:mm') : '';

    const identityCard = identityWinner === 'brand_fullscreen' ? (
        <div className="pointer-events-auto">
            <Brand
                onOpenSettings={() => onOpenSettings?.()}
                variant="fullscreen"
            />
        </div>
    ) : identityWinner === 'identity_simple' ? (
        <button
            type="button"
            onClick={() => onOpenSettings?.()}
            className="pointer-events-auto h-[84px] flex items-center gap-3.5 px-5 rounded-2xl bg-slate-950/80 backdrop-blur-xl border border-white/15 shadow-2xl text-left hover:border-[var(--color-accent)] transition-colors max-w-[580px]"
            aria-label="Buka Pengaturan"
        >
            {settings.brand.logo && (
                <img
                    src={settings.brand.logo}
                    alt="Logo"
                    className="w-12 h-12 rounded-full object-cover border-2 border-[var(--color-accent)]/70 shrink-0"
                />
            )}
            <div className="min-w-0">
                <div className="text-2xl font-black text-white leading-tight truncate">
                    {settings.brand.name}
                </div>
                {settings.brand.address && (
                    <div className="text-sm text-slate-300 truncate mt-0.5">
                        {settings.brand.address}
                    </div>
                )}
            </div>
        </button>
    ) : null;

    const dateCard = group.showDateCard ? (
        <div
            className={`h-[84px] flex flex-col justify-center px-5 rounded-2xl bg-slate-950/80 backdrop-blur-xl border border-white/15 shadow-2xl ${
                isHeaderReversed ? 'items-end' : 'items-center'
            }`}
        >
            <div className="text-xl font-extrabold text-white leading-tight whitespace-nowrap">
                {masehiText}
            </div>
            <div className="mt-1 px-3 py-0.5 rounded-lg bg-[var(--color-accent)]/20 border border-[var(--color-accent)]/50 text-sm font-black text-[var(--color-accent)] whitespace-nowrap">
                {hijriText}
            </div>
        </div>
    ) : null;

    const clockCard = group.showClockCard ? (
        <div className="h-[84px] flex items-center gap-3 px-6 rounded-2xl bg-slate-950/85 backdrop-blur-xl border border-[var(--color-accent)]/45 shadow-2xl">
            <span className="text-6xl font-black font-mono tabular-nums tracking-tight text-white leading-none">
                {hhmm}
            </span>
            <span className="px-2.5 py-1 rounded-xl bg-[var(--color-accent)]/20 border border-[var(--color-accent)]/45 text-2xl font-black font-mono tabular-nums text-[var(--color-accent)] leading-none">
                {ss}
            </span>
        </div>
    ) : null;

    return (
        <div className="w-full h-full flex flex-col relative overflow-hidden select-none">
            {/* ROW 1: TOP HUD BAR (Reserved safe height so slides never collide with header; z-40 keeps Brand menu above stage) */}
            {hasHeaderHud && (
                <div className="shrink-0 w-full px-6 pt-3 pb-2 z-40 pointer-events-none">
                    <div className="w-full flex items-center justify-between gap-4">
                        {isHeaderReversed ? (
                            <>
                                <div className="flex items-center gap-4 min-w-0">
                                    {clockCard}
                                </div>
                                <div className="flex items-center justify-center min-w-0">
                                    {dateCard}
                                </div>
                                <div className="flex items-center justify-end gap-4 min-w-0">
                                    {identityCard}
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="flex items-center gap-4 min-w-0">
                                    {identityCard}
                                </div>
                                <div className="flex items-center justify-center min-w-0">
                                    {dateCard}
                                </div>
                                <div className="flex items-center justify-end gap-4 min-w-0">
                                    {clockCard}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* ROW 2: MAIN SLIDE STAGE (Fills exact safe area between Top HUD & Bottom Carousel) */}
            <div className="flex-1 min-h-0 w-full relative overflow-hidden">
                {children}

                {/* Corner Overlays scoped strictly inside the safe Slide Stage (auto-anchors above Carousel when ON, or screen bottom when OFF) */}
                <div className="absolute inset-0 z-30 pointer-events-none select-none overflow-hidden">
                    {/* TEXT OVERLAY PILL */}
                    {currentOverlay && resolvedOverlayPos && (
                        <div
                            className={`absolute ${overlayPillPositionClass(
                                resolvedOverlayPos,
                                hasHeaderHud,
                                hasBottomCarousel
                            )} max-w-[58%]`}
                        >
                            <div
                                className={`bg-[var(--color-accent)] text-[var(--color-accent-content)] py-3 shadow-2xl flex items-center gap-3.5 ${
                                    isOverlayRight
                                        ? 'rounded-l-full pl-7 pr-6 flex-row-reverse'
                                        : 'rounded-r-full pl-6 pr-7 flex-row'
                                }`}
                            >
                                <span className="text-2xl font-extrabold uppercase tracking-wider leading-tight">
                                    {currentOverlay.content}
                                </span>
                                <span className="w-3.5 h-3.5 rounded-full bg-[var(--color-accent-content)] animate-pulse shrink-0" />
                            </div>
                        </div>
                    )}

                    {/* FLOATING ROTATING QR CARD (QR INFAQ / QR KEUANGAN) */}
                    {currentQr && resolvedQrCorner && (
                        <div
                            className={`absolute ${stageCornerPositionClass(
                                resolvedQrCorner,
                                hasHeaderHud,
                                hasBottomCarousel
                            )}`}
                        >
                            <div className={`flex items-center gap-3.5 p-3.5 rounded-2xl bg-slate-950/88 backdrop-blur-xl border-2 shadow-2xl ${currentQr.accent}`}>
                                <div className="bg-white p-2 rounded-xl shrink-0">
                                    <QRCode value={currentQr.link} size={92} />
                                </div>
                                <div className="max-w-[190px] pr-1">
                                    <div className="text-[10px] font-black tracking-[0.18em] uppercase opacity-80">
                                        {currentQr.badge}
                                    </div>
                                    <div className="text-sm font-black text-white leading-snug mt-0.5 line-clamp-2">
                                        {currentQr.label}
                                    </div>
                                    <div className="text-[10px] text-slate-300 mt-1">Scan QRIS / Kamera HP</div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* COMPACT NEXT PRAYER CARD (shown within threshold minutes before Adzan, default 30m) */}
                    {resolvedNextPrayerCorner && (
                        <div
                            className={`absolute ${stageCornerPositionClass(
                                resolvedNextPrayerCorner,
                                hasHeaderHud,
                                hasBottomCarousel
                            )}`}
                        >
                            <div className="bg-slate-950/90 backdrop-blur-xl border-2 border-[var(--color-accent)]/55 rounded-2xl px-6 py-3.5 shadow-2xl flex items-center gap-6">
                                <div className="flex flex-col items-start">
                                    <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-white/60 leading-none">
                                        Menuju
                                    </span>
                                    <span className="text-2xl font-black uppercase tracking-wider text-[var(--color-accent)] leading-tight mt-1">
                                        {nextPrayerLabel}
                                    </span>
                                    <span className="text-base font-bold text-white/75 tabular-nums leading-none mt-1">
                                        {nextPrayerTimeText}
                                    </span>
                                </div>
                                <div className="h-14 w-[1.5px] bg-white/15" />
                                <div className="flex flex-col items-end">
                                    <span className="text-[11px] font-bold uppercase tracking-widest text-white/55 leading-none">
                                        Hitung Mundur
                                    </span>
                                    <span className="text-4xl font-black font-mono text-white tabular-nums tracking-tight leading-none mt-1.5">
                                        {countdown || '--:--'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* ROW 3: BOTTOM PRAYER TIMES CAROUSEL (196px = ~18% of 1080p, matching Standby & Tartil) */}
            {group.showPrayerCarousel && (
                <div className="shrink-0 w-full h-[196px] px-5 pt-2 pb-3 z-30 pointer-events-none">
                    <PrayerTimesList
                        items={prayerItems}
                        nextPrayer={nextPrayer}
                        layout="horizontal"
                    />
                </div>
            )}
        </div>
    );
};

export default memo(FullscreenGroupHudOverlay);
