import { describe, it, expect } from 'vitest';
import {
    overlayPillPositionClass,
    resolveGlobalFullscreenHudPolicy,
    resolveGroupCornerHudLayout,
    resolveIdentityHudWinner,
    stageCornerPositionClass,
} from '../fullscreenHudPriority';
import { SlideshowGroup } from '../../types/appState';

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

describe('resolveGlobalFullscreenHudPolicy', () => {
    it('suppresses all legacy global HUDs when a SlideshowGroup manages fullscreen', () => {
        const policy = resolveGlobalFullscreenHudPolicy('standby_slideshow', sampleGroup, 'analog_clock');
        expect(policy.showLegacyBrand).toBe(false);
        expect(policy.showLegacySmallClock).toBe(false);
        expect(policy.showLegacyMasjidQr).toBe(false);
        expect(policy.showLegacyNextPrayer).toBe(false);
    });

    it('enables legacy HUDs on standby_slideshow only when no SlideshowGroup is active', () => {
        const policy = resolveGlobalFullscreenHudPolicy('standby_slideshow', null, 'analog_clock');
        expect(policy.showLegacyBrand).toBe(true);
        expect(policy.showLegacySmallClock).toBe(true);
        expect(policy.showLegacyMasjidQr).toBe(true);
        expect(policy.showLegacyNextPrayer).toBe(true);
    });

    it('suppresses legacy QR when active slide is already a QR or Online Finance slide', () => {
        const policy = resolveGlobalFullscreenHudPolicy('standby_slideshow', null, 'qr_infaq');
        expect(policy.showLegacyMasjidQr).toBe(false);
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

describe('Safe-area edge positioning (Carousel ON vs OFF)', () => {
    it('anchors bottom HUDs neatly above carousel when Carousel is ON, and to screen bottom when OFF', () => {
        expect(stageCornerPositionClass('bottom-right', true, true)).toBe('bottom-4 right-6');
        expect(stageCornerPositionClass('bottom-right', true, false)).toBe('bottom-6 right-6');
        expect(overlayPillPositionClass('bottom-left', true, true)).toBe('bottom-4 left-0');
        expect(overlayPillPositionClass('bottom-left', false, false)).toBe('bottom-6 left-0');
    });
});
