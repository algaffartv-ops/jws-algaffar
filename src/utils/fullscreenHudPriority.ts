import {
    AppState,
    CornerPosition,
    SlideshowGroup,
    getOppositeHorizontalCorner,
} from '../types/appState';

/**
 * Functional HUD Priority & Anti-Collision Policy for Fullscreen modes.
 *
 * Guarantees two invariants:
 * 1. No two HUDs with the same function (or competing for the same bar) ever render together:
 *    - Identity: `<Brand variant="fullscreen" />` is Priority 1; `Card Identitas Simple` is Priority 2 (fallback)
 *    - Clock/Date: Group `showClockCard` / `showDateCard` takes priority over global `<SmallClock />`
 *    - QR: Group `fullscreenExtras.qrContentIds` takes priority over global `<MasjidQr />`
 *    - Next Prayer: Group `showNextPrayerCard` takes priority over global `<StandbyNextPrayerCard />`
 * 2. No two corner HUDs ever overlap:
 *    - Priority 1: Next Prayer Card (urgent countdown approaching Adzan)
 *    - Priority 2: Floating QR Card (relocates horizontally if blocked, or yields if no slot)
 *    - Priority 3: Text Overlay Pill (relocates horizontally if blocked, or yields if no slot)
 * 3. Safe-area edge alignment:
 *    - When `showPrayerCarousel` is enabled, bottom corner HUDs sit cleanly above the carousel.
 *    - When `showPrayerCarousel` is disabled, bottom corner HUDs anchor to the very bottom edge.
 */

export interface GlobalFullscreenHudPolicy {
    /** Whether FullScreen/index.tsx may render legacy `<Brand variant="fullscreen" />` */
    showLegacyBrand: boolean;
    /** Whether FullScreen/index.tsx may render legacy `<SmallClock />` */
    showLegacySmallClock: boolean;
    /** Whether FullScreen/index.tsx may render legacy `<MasjidQr />` */
    showLegacyMasjidQr: boolean;
    /** Whether FullScreen/index.tsx may render legacy `<StandbyNextPrayerCard />` */
    showLegacyNextPrayer: boolean;
}

const LEGACY_BRAND_HIDDEN_STATES: ReadonlySet<string> = new Set([
    'pelaksanaan_sholat',
    'khutbah',
    'pelaksanaan_jumat',
    'ceramah_tarawih',
    'sholat_tarawih',
    'sholat_idul_fitri',
    'khutbah_idul_fitri',
    'sholat_idul_adha',
    'khutbah_idul_adha',
    'masjid_qr',
    'finance_qr',
]);

const LEGACY_CLOCK_HIDDEN_STATES: ReadonlySet<string> = new Set([
    'tartil',
    'tarhim',
    'doa_adzan',
    'pelaksanaan_sholat',
    'waktu_jumat',
    'khutbah',
    'pelaksanaan_jumat',
    'tarawih',
    'ceramah_tarawih',
    'sholat_tarawih',
    'idul_fitri',
    'sholat_idul_fitri',
    'khutbah_idul_fitri',
    'idul_adha',
    'sholat_idul_adha',
    'khutbah_idul_adha',
    'info_qurban',
    'masjid_qr',
    'finance_qr',
]);

const LEGACY_QR_HIDDEN_STATES: ReadonlySet<string> = new Set([
    'tartil',
    'tarhim',
    'masjid_qr',
    'finance_qr',
    'online_finance',
    'adzan',
    'doa_adzan',
    'menunggu_iqomah',
    'pelaksanaan_sholat',
    'khutbah',
    'pelaksanaan_jumat',
    'ceramah_tarawih',
    'sholat_tarawih',
    'sholat_idul_fitri',
    'khutbah_idul_fitri',
    'sholat_idul_adha',
    'khutbah_idul_adha',
    'waktu_jumat',
    'live',
]);

export const CLOCK_SUPPRESSED_SLIDE_TYPES: ReadonlySet<string> = new Set([
    'analog_clock',
]);

export const QR_SUPPRESSED_SLIDE_TYPES: ReadonlySet<string> = new Set([
    'qr_infaq',
    'qr_finance',
    'online_finance',
    'live',
]);

/**
 * Mandatory Rule 1: Hide digital clock whenever an Analog Clock slide is active.
 */
export function isClockSuppressedBySlide(activeSlideType: string | null | undefined): boolean {
    return Boolean(activeSlideType && CLOCK_SUPPRESSED_SLIDE_TYPES.has(activeSlideType));
}

/**
 * Mandatory Rule 2: Hide floating QR Infaq/Finance cards whenever a QR Infaq/Finance slide is active.
 */
export function isQrSuppressedBySlide(activeSlideType: string | null | undefined): boolean {
    return Boolean(activeSlideType && QR_SUPPRESSED_SLIDE_TYPES.has(activeSlideType));
}

/**
 * Returns true when remaining time until next Adzan is strictly positive and <= thresholdMinutes.
 */
export function isNearAdzanThreshold(
    nextPrayerTime: Date | null | undefined,
    now: Date,
    thresholdMinutes: number
): boolean {
    if (!nextPrayerTime) return false;
    const clampedMinutes = Math.min(120, Math.max(1, thresholdMinutes || 30));
    const diffMs = nextPrayerTime.getTime() - now.getTime();
    return diffMs > 0 && diffMs <= clampedMinutes * 60 * 1000;
}

export type IdentityHudWinner = 'brand_fullscreen' | 'identity_simple' | null;

/**
 * Resolves which Identity HUD renders in the Top HUD Bar so both never appear simultaneously.
 * - Priority 1: `brand_fullscreen` (`<Brand variant="fullscreen" />`)
 * - Priority 2: `identity_simple` (`Card Identitas Simple`)
 */
export function resolveIdentityHudWinner(
    preferBrandFullscreen: boolean,
    showIdentitySimple: boolean
): IdentityHudWinner {
    if (preferBrandFullscreen) return 'brand_fullscreen';
    if (showIdentitySimple) return 'identity_simple';
    return null;
}

export function resolveGlobalFullscreenHudPolicy(
    currentState: AppState,
    activeGroup: SlideshowGroup | null,
    activeSlideType: string | null
): GlobalFullscreenHudPolicy {
    // When a SlideshowGroup manages this fullscreen state, its modular HUD owns all 4 slots
    // (Identity, Clock/Date, QR, Next Prayer) so legacy global overlays NEVER duplicate or collide.
    if (activeGroup) {
        return {
            showLegacyBrand: false,
            showLegacySmallClock: false,
            showLegacyMasjidQr: false,
            showLegacyNextPrayer: false,
        };
    }

    const isClockBlockedBySlide = isClockSuppressedBySlide(activeSlideType);
    const isQrBlockedBySlide = isQrSuppressedBySlide(activeSlideType);

    return {
        showLegacyBrand: !LEGACY_BRAND_HIDDEN_STATES.has(currentState),
        showLegacySmallClock: !LEGACY_CLOCK_HIDDEN_STATES.has(currentState) && !isClockBlockedBySlide,
        showLegacyMasjidQr: !LEGACY_QR_HIDDEN_STATES.has(currentState) && !isQrBlockedBySlide,
        showLegacyNextPrayer: currentState === 'standby_slideshow',
    };
}

export interface CornerHudResolutionInput {
    hasNextPrayer: boolean;
    preferredNextPrayerPos: CornerPosition;
    hasQr: boolean;
    preferredQrPos: CornerPosition;
    hasOverlay: boolean;
    preferredOverlayPos: CornerPosition;
}

export interface CornerHudResolutionResult {
    nextPrayerPos: CornerPosition | null;
    qrPos: CornerPosition | null;
    overlayPos: CornerPosition | null;
}

function pickAvailableCorner(
    preferred: CornerPosition,
    occupied: ReadonlySet<CornerPosition>
): CornerPosition | null {
    if (!occupied.has(preferred)) return preferred;
    const horizontalOpposite = getOppositeHorizontalCorner(preferred);
    if (!occupied.has(horizontalOpposite)) return horizontalOpposite;
    return null;
}

/**
 * Resolves non-overlapping corner assignments for the 3 corner HUD widgets
 * strictly in priority order:
 *   1. Next Prayer Card (highest)
 *   2. Floating Rotating QR Card
 *   3. Text Overlay Pill
 *
 * Guarantees that no two visible corner HUDs ever share the same corner.
 */
export function resolveGroupCornerHudLayout(
    input: CornerHudResolutionInput
): CornerHudResolutionResult {
    const occupied = new Set<CornerPosition>();

    // Priority 1: Next Prayer Card
    let nextPrayerPos: CornerPosition | null = null;
    if (input.hasNextPrayer) {
        nextPrayerPos = input.preferredNextPrayerPos;
        occupied.add(nextPrayerPos);
    }

    // Priority 2: Floating QR Card
    let qrPos: CornerPosition | null = null;
    if (input.hasQr) {
        qrPos = pickAvailableCorner(input.preferredQrPos, occupied);
        if (qrPos) {
            occupied.add(qrPos);
        }
    }

    // Priority 3: Text Overlay Pill
    let overlayPos: CornerPosition | null = null;
    if (input.hasOverlay) {
        overlayPos = pickAvailableCorner(input.preferredOverlayPos, occupied);
        if (overlayPos) {
            occupied.add(overlayPos);
        }
    }

    return { nextPrayerPos, qrPos, overlayPos };
}

/**
 * Computes edge positioning classes for corner HUDs inside the Middle Slide Stage.
 * - When `hasTopBar` is true, top corners sit neatly below the Top HUD Bar (`top-4`);
 *   when false, they sit cleanly at the top edge (`top-6`).
 * - When `hasBottomCarousel` is true, bottom corners sit cleanly right above the
 *   Prayer Times Carousel (`bottom-4` inside the safe stage);
 *   when false, the stage extends to the bottom of the screen so they anchor at the very bottom (`bottom-6`).
 */
export function stageCornerPositionClass(
    pos: CornerPosition,
    hasTopBar: boolean,
    hasBottomCarousel: boolean
): string {
    const topClass = hasTopBar ? 'top-4' : 'top-6';
    const bottomClass = hasBottomCarousel ? 'bottom-4' : 'bottom-6';

    switch (pos) {
        case 'top-left':
            return `${topClass} left-6`;
        case 'top-center':
            return `${topClass} left-1/2 -translate-x-1/2`;
        case 'top-right':
            return `${topClass} right-6`;
        case 'bottom-right':
            return `${bottomClass} right-6`;
        case 'bottom-center':
            return `${bottomClass} left-1/2 -translate-x-1/2`;
        case 'bottom-left':
        default:
            return `${bottomClass} left-6`;
    }
}

export function overlayPillPositionClass(
    pos: CornerPosition,
    hasTopBar: boolean,
    hasBottomCarousel: boolean
): string {
    const verticalClass = pos.startsWith('top')
        ? (hasTopBar ? 'top-4' : 'top-6')
        : (hasBottomCarousel ? 'bottom-4' : 'bottom-6');
    const horizontalClass = pos.endsWith('right')
        ? 'right-0'
        : pos.endsWith('center')
            ? 'left-1/2 -translate-x-1/2'
            : 'left-0';
    return `${verticalClass} ${horizontalClass}`;
}
