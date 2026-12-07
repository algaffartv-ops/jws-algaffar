import { describe, it, expect } from 'vitest';
import {
    isClockSuppressedBySlide,
    isNearAdzanThreshold,
    isQrSuppressedBySlide,
    overlayPillPositionClass,
    resolveGlobalFullscreenHudPolicy,
    resolveGroupCornerHudLayout,
    resolveIdentityHudWinner,
    stageCornerPositionClass,
} from '../fullscreenHudPriority';
import {
    HUD_ITEM_META,
    SlideshowGroup,
    resolveFullscreenHudGroup,
    resolveStateHudConfig,
} from '../../types/appState';

const sampleGroup: SlideshowGroup = {
    id: 'grp-1',
    name: 'Fullscreen Utama',
    enabled: true,
    slideIds: [],
    targetStates: ['standby_slideshow'],
    showIdentitySimple: true,
    showDateCard: true,
    showClockCard: true,
    hudHeaderPosition: 'top',
    showPrayerCarousel: true,
    showNextPrayerCard: true,
    nextPrayerPosition: 'bottom-right',
};

describe('resolveIdentityHudWinner', () => {
    it('gives Priority 1 to Brand Fullscreen even when Card Identitas Simple is enabled', () => {
        expect(resolveIdentityHudWinner(true, true)).toBe('brand_fullscreen');
        expect(resolveIdentityHudWinner(true, false)).toBe('brand_fullscreen');
    });

    it('falls back to Priority 2 (Card Identitas Simple) when Brand Fullscreen is disabled', () => {
        expect(resolveIdentityHudWinner(false, true)).toBe('identity_simple');
        expect(resolveIdentityHudWinner(false, false)).toBeNull();
    });
});

describe('Mandatory slide auto-hide helpers', () => {
    it('suppresses digital clock only when analog_clock slide is active', () => {
        expect(isClockSuppressedBySlide('analog_clock')).toBe(true);
        expect(isClockSuppressedBySlide('welcome')).toBe(false);
        expect(isClockSuppressedBySlide('image')).toBe(false);
        expect(isClockSuppressedBySlide('qr_infaq')).toBe(false);
        expect(isClockSuppressedBySlide(null)).toBe(false);
        expect(isClockSuppressedBySlide(undefined)).toBe(false);
    });

    it('suppresses QR cards when QR Infaq/Finance/Online Finance/Live slide is active', () => {
        expect(isQrSuppressedBySlide('qr_infaq')).toBe(true);
        expect(isQrSuppressedBySlide('qr_finance')).toBe(true);
        expect(isQrSuppressedBySlide('online_finance')).toBe(true);
        expect(isQrSuppressedBySlide('live')).toBe(true);
        expect(isQrSuppressedBySlide('welcome')).toBe(false);
        expect(isQrSuppressedBySlide('analog_clock')).toBe(false);
        expect(isQrSuppressedBySlide(null)).toBe(false);
    });

    it('detects near-Adzan threshold accurately (default 30 min)', () => {
        const nextPrayer = new Date('2026-12-02T12:00:00');
        expect(isNearAdzanThreshold(nextPrayer, new Date('2026-12-02T11:30:00'), 30)).toBe(true);
        expect(isNearAdzanThreshold(nextPrayer, new Date('2026-12-02T11:59:59'), 30)).toBe(true);
        expect(isNearAdzanThreshold(nextPrayer, new Date('2026-12-02T11:29:59'), 30)).toBe(false);
        expect(isNearAdzanThreshold(nextPrayer, new Date('2026-12-02T12:00:00'), 30)).toBe(false);
        expect(isNearAdzanThreshold(nextPrayer, new Date('2026-12-02T11:45:00'), 15)).toBe(true);
    });
});

describe('resolveGlobalFullscreenHudPolicy', () => {
    it('suppresses all legacy global HUDs when a SlideshowGroup manages fullscreen', () => {
        const policy = resolveGlobalFullscreenHudPolicy('standby_slideshow', sampleGroup, 'analog_clock');
        expect(policy.showLegacyBrand).toBe(false);
        expect(policy.showLegacySmallClock).toBe(false);
        expect(policy.showLegacyMasjidQr).toBe(false);
        expect(policy.showLegacyNextPrayer).toBe(false);
    });

    it('enables legacy HUDs on standby_slideshow only when no SlideshowGroup is active and slide is regular', () => {
        const policy = resolveGlobalFullscreenHudPolicy('standby_slideshow', null, 'welcome');
        expect(policy.showLegacyBrand).toBe(true);
        expect(policy.showLegacySmallClock).toBe(true);
        expect(policy.showLegacyMasjidQr).toBe(true);
        expect(policy.showLegacyNextPrayer).toBe(true);
    });

    it('suppresses legacy digital SmallClock when active slide is analog_clock', () => {
        const policy = resolveGlobalFullscreenHudPolicy('standby_slideshow', null, 'analog_clock');
        expect(policy.showLegacyBrand).toBe(true);
        expect(policy.showLegacySmallClock).toBe(false);
        expect(policy.showLegacyMasjidQr).toBe(true);
        expect(policy.showLegacyNextPrayer).toBe(true);
    });

    it('suppresses legacy QR when active slide is QR Infaq, QR Finance, or Online Finance', () => {
        for (const slideType of ['qr_infaq', 'qr_finance', 'online_finance']) {
            const policy = resolveGlobalFullscreenHudPolicy('standby_slideshow', null, slideType);
            expect(policy.showLegacyMasjidQr).toBe(false);
            expect(policy.showLegacySmallClock).toBe(true);
        }
    });
});

describe('resolveGroupCornerHudLayout', () => {
    it('gives Priority 1 to Next Prayer, relocates QR horizontally if blocked, and prevents overlap', () => {
        const res = resolveGroupCornerHudLayout({
            hasNextPrayer: true,
            preferredNextPrayerPos: 'bottom-right',
            hasQr: true,
            preferredQrPos: 'bottom-right',
            hasOverlay: true,
            preferredOverlayPos: 'bottom-left',
        });

        expect(res.nextPrayerPos).toBe('bottom-right');
        // QR relocates to bottom-left; Overlay yields because both bottom corners are taken
        expect(res.qrPos).toBe('bottom-left');
        expect(res.overlayPos).toBeNull();
    });

    it('relocates Text Overlay when QR and Overlay manually target the same corner', () => {
        const res = resolveGroupCornerHudLayout({
            hasNextPrayer: false,
            preferredNextPrayerPos: 'bottom-right',
            hasQr: true,
            preferredQrPos: 'bottom-left',
            hasOverlay: true,
            preferredOverlayPos: 'bottom-left',
        });

        expect(res.qrPos).toBe('bottom-left');
        expect(res.overlayPos).toBe('bottom-right');
    });

    it('keeps all 3 corner HUDs visible when placed on non-colliding corners', () => {
        const res = resolveGroupCornerHudLayout({
            hasNextPrayer: true,
            preferredNextPrayerPos: 'bottom-right',
            hasQr: true,
            preferredQrPos: 'top-right',
            hasOverlay: true,
            preferredOverlayPos: 'bottom-left',
        });

        expect(res.nextPrayerPos).toBe('bottom-right');
        expect(res.qrPos).toBe('top-right');
        expect(res.overlayPos).toBe('bottom-left');
    });
});

describe('Safe-area edge positioning (Carousel ON vs OFF + Center positions)', () => {
    it('anchors bottom HUDs neatly above carousel when Carousel is ON, and to screen bottom when OFF', () => {
        expect(stageCornerPositionClass('bottom-right', true, true)).toBe('bottom-4 right-6');
        expect(stageCornerPositionClass('bottom-right', true, false)).toBe('bottom-6 right-6');
        expect(overlayPillPositionClass('bottom-left', true, true)).toBe('bottom-4 left-0');
        expect(overlayPillPositionClass('bottom-left', false, false)).toBe('bottom-6 left-0');
    });

    it('supports top-center and bottom-center positions cleanly', () => {
        expect(stageCornerPositionClass('top-center', false, false)).toBe('top-6 left-1/2 -translate-x-1/2');
        expect(stageCornerPositionClass('bottom-center', false, true)).toBe('bottom-4 left-1/2 -translate-x-1/2');
        expect(overlayPillPositionClass('top-center', true, false)).toBe('top-4 left-1/2 -translate-x-1/2');
        expect(overlayPillPositionClass('bottom-center', false, false)).toBe('bottom-6 left-1/2 -translate-x-1/2');
    });
});

describe('HUD_ITEM_META & resolveStateHudConfig', () => {
    it('includes Brand and One Slide Prayer Time while removing Brand Simple and Card Jam Mini', () => {
        const ids = HUD_ITEM_META.map((m) => m.id);
        expect(ids).toContain('brand');
        expect(ids).toContain('one_slide_prayer_time');
        expect(ids).not.toContain('brand_simple');
        expect(ids).not.toContain('clock_mini');

        const oneSlideMeta = HUD_ITEM_META.find((m) => m.id === 'one_slide_prayer_time');
        expect(oneSlideMeta?.label).toBe('One Slide Prayer Time');
    });

    it('migrates legacy brand_simple config transparently to brand', () => {
        const legacyGroup = {
            ...sampleGroup,
            hudItems: {
                brand_simple: { enabled: true, position: 'top-center', priority: 2 },
            } as unknown as SlideshowGroup['hudItems'],
        };

        const resolved = resolveStateHudConfig(legacyGroup, true);
        expect(resolved.brand.enabled).toBe(true);
        expect(resolved.brand.position).toBe('top-center');
        expect(resolved.brand.priority).toBe(2);
    });

    it('resolves HUD groups for waktu_jumat, tarawih, idul_fitri, idul_adha, and returns null for tartil/tarhim', () => {
        for (const state of ['standby_slideshow', 'waktu_jumat', 'tarawih', 'idul_fitri', 'idul_adha', 'info_qurban']) {
            const grp = resolveFullscreenHudGroup(undefined, state);
            expect(grp).not.toBeNull();
            expect(grp?.hudItems).toBeDefined();
        }
        expect(resolveFullscreenHudGroup(undefined, 'tartil')).toBeNull();
        expect(resolveFullscreenHudGroup(undefined, 'tarhim')).toBeNull();
        expect(resolveFullscreenHudGroup(undefined, 'adzan')).toBeNull();
    });
});
