/// <reference types="vitest" />
import { describe, it, expect, vi } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import FullscreenGroupHudOverlay from '../FullscreenGroupHudOverlay';
import {
    DEFAULT_APP_STATE_SETTINGS,
    SlideshowGroup,
    createDefaultStateHudItems,
} from '../../../../types/appState';

const mockPrayerItems = [
    { id: 'imsak', name: 'Imsak', time: new Date('2026-12-02T04:15:00') },
    { id: 'fajr', name: 'Subuh', time: new Date('2026-12-02T04:25:00') },
    { id: 'sunrise', name: 'Syuruq', time: new Date('2026-12-02T05:45:00') },
    { id: 'dhuha', name: 'Dhuha', time: new Date('2026-12-02T06:05:00') },
    { id: 'dhuhr', name: 'Dzuhur', time: new Date('2026-12-02T12:00:00') },
    { id: 'asr', name: 'Ashar', time: new Date('2026-12-02T15:20:00') },
    { id: 'maghrib', name: 'Maghrib', time: new Date('2026-12-02T18:05:00') },
    { id: 'isha', name: 'Isya', time: new Date('2026-12-02T19:20:00') },
];

let mockRuntimeActiveSlideType: string | null = null;

vi.mock('../../../../contexts/AppStateContext', () => ({
    useSettings: () => ({
        settings: {
            ...DEFAULT_APP_STATE_SETTINGS,
            brand: {
                name: 'Masjid Al-Gaffar',
                address: 'Jl. Poros Masjid No. 1',
                logo: '',
                titleFontSize: 44,
                addressFontSize: 24,
            },
            masjidQr: {
                ...DEFAULT_APP_STATE_SETTINGS.masjidQr,
                enabled: true,
                link: 'https://masjidalgaffar.id/infaq',
                label: 'INFAQ DIGITAL MASJID',
            },
            onlineFinance: {
                ...DEFAULT_APP_STATE_SETTINGS.onlineFinance,
                enabled: true,
                reportUrl: 'https://masjidalgaffar.id/keuangan',
            },
            overlayTextList: [
                { id: 'ov-1', content: 'Luruskan dan rapatkan shaf', enabled: true, duration: 5 },
            ],
        },
        setSettings: vi.fn(),
    }),
    useRuntimeState: () => ({
        activeSlideType: mockRuntimeActiveSlideType,
    }),
}));

vi.mock('../../../../contexts/ThemeContext', () => ({
    useTheme: () => ({
        currentTheme: 'default',
        setRandomTheme: vi.fn(),
    }),
}));

vi.mock('../../../../contexts/LayoutContext', () => ({
    useLayout: () => ({
        currentLayout: 'horizontal',
        setCurrentLayout: vi.fn(),
    }),
}));

vi.mock('../../../../contexts/PrayerTimeContext', () => ({
    usePrayerTimeData: () => ({
        prayerItems: mockPrayerItems,
        nextPrayer: { name: 'fajr', time: mockPrayerItems[1].time },
        dateString: 'Wed Dec 02 2026',
        prayerSettings: { hijriAdjustment: 0 },
    }),
    usePrayerTimeTicker: () => ({
        now: new Date('2026-12-02T04:00:00'),
        nextPrayer: { name: 'fajr', time: mockPrayerItems[1].time },
        countdown: '25:00',
    }),
}));

describe('FullscreenGroupHudOverlay', () => {
    it('renders Brand (with address), Tanggal, OverlayPillBanner, One Slide Prayer Time, and top-center/bottom-center slots', () => {
        mockRuntimeActiveSlideType = null;
        const hudItems = createDefaultStateHudItems(true);
        hudItems.brand = { enabled: true, position: 'top-left', priority: 1, shiftDirection: 'horizontal' };
        hudItems.clock_card = { enabled: true, position: 'top-center', priority: 1, shiftDirection: 'horizontal' };
        hudItems.date_card = { enabled: true, position: 'top-right', priority: 1, shiftDirection: 'horizontal' };
        hudItems.overlay_list = { enabled: true, position: 'bottom-left', priority: 1, shiftDirection: 'horizontal' };
        hudItems.one_slide_prayer_time = { enabled: true, position: 'bottom-center', priority: 1, shiftDirection: 'horizontal' };
        hudItems.prayer_carousel = { enabled: false, position: 'bottom-center', priority: 4, shiftDirection: 'vertical' };

        const group: SlideshowGroup = {
            id: 'state_standby_slideshow',
            name: 'Standby (Fullscreen)',
            enabled: true,
            slideIds: [],
            targetStates: ['standby_slideshow'],
            hudItems,
            overlayIds: ['ov-1'],
            showIdentitySimple: true,
            showDateCard: true,
            showClockCard: true,
            showPrayerCarousel: false,
            showNextPrayerCard: true,
        };

        const { container } = render(
            <FullscreenGroupHudOverlay group={group}>
                <div data-testid="slide-stage">Slide Content</div>
            </FullscreenGroupHudOverlay>
        );

        // Brand identical to Layar Utama (includes Mosque Name + Address + data-brand-area)
        expect(container.querySelector('[data-brand-area="true"]')).toBeInTheDocument();
        expect(screen.getByText('Masjid Al-Gaffar')).toBeInTheDocument();
        expect(screen.getByText('Jl. Poros Masjid No. 1')).toBeInTheDocument();

        // Top-center & bottom-center anchor slots
        expect(container.querySelector('[data-hud-position="top-center"]')).toBeInTheDocument();
        expect(container.querySelector('[data-hud-position="bottom-center"]')).toBeInTheDocument();

        // List Overlay rendered via OverlayPillBanner (animate-roll-in)
        expect(screen.getByText('Luruskan dan rapatkan shaf')).toBeInTheDocument();
        expect(container.querySelector('.animate-roll-in')).toBeInTheDocument();

        // Clock & Date render at 100% Main Screen scale (no zoom reduction)
        const clockCard = screen.getByTestId('hud-clock-card');
        expect(clockCard.style.zoom).toBe('');
        expect(screen.getByTestId('hud-date-card')).toBeInTheDocument();

        // One Slide Prayer Time & NextPrayer share identical width (w-[420px])
        const oneSlide = screen.getByTestId('one-slide-prayer-time');
        const nextPrayerCard = screen.getByTestId('hud-next-prayer');
        expect(oneSlide).toBeInTheDocument();
        expect(oneSlide.className).toContain('w-[420px]');
        expect(nextPrayerCard.className).toContain('w-[420px]');
    });

    it('renders Carousel Prayer Times with transparent background floating over full-bleed slide layer', () => {
        mockRuntimeActiveSlideType = null;
        const hudItems = createDefaultStateHudItems(true);
        hudItems.prayer_carousel = { enabled: true, position: 'bottom-center', priority: 4, shiftDirection: 'vertical' };

        const group: SlideshowGroup = {
            id: 'state_standby_slideshow',
            name: 'Standby (Fullscreen)',
            enabled: true,
            slideIds: [],
            targetStates: ['standby_slideshow'],
            hudItems,
            showIdentitySimple: true,
            showDateCard: true,
            showClockCard: true,
            showPrayerCarousel: true,
            showNextPrayerCard: true,
        };

        render(
            <FullscreenGroupHudOverlay group={group}>
                <div data-testid="slide-stage">Full-bleed Slide</div>
            </FullscreenGroupHudOverlay>
        );

        const slideLayer = screen.getByTestId('hud-slide-layer');
        const carousel = screen.getByTestId('hud-prayer-carousel');

        // Slide occupies full 100% screen (absolute inset-0) behind the transparent carousel
        expect(slideLayer.className).toContain('absolute');
        expect(slideLayer.className).toContain('inset-0');
        expect(carousel.className).toContain('bg-transparent');
    });

    it('Rule 1: hides digital clock HUD (clock_card) when Analog Clock slide is active', () => {
        mockRuntimeActiveSlideType = null;
        const hudItems = createDefaultStateHudItems(true);
        hudItems.clock_card = { enabled: true, position: 'top-center', priority: 1, shiftDirection: 'horizontal' };
        hudItems.qr_infaq = { enabled: true, position: 'bottom-right', priority: 2, shiftDirection: 'horizontal' };
        hudItems.qr_finance = { enabled: false, position: 'bottom-left', priority: 2, shiftDirection: 'horizontal' };

        const group: SlideshowGroup = {
            id: 'state_standby_slideshow',
            name: 'Standby (Fullscreen)',
            enabled: true,
            slideIds: [],
            targetStates: ['standby_slideshow'],
            hudItems,
            showIdentitySimple: true,
            showDateCard: true,
            showClockCard: true,
            showPrayerCarousel: false,
            showNextPrayerCard: false,
        };

        const { rerender } = render(
            <FullscreenGroupHudOverlay group={group} activeSlideType="analog_clock">
                <div>Analog Clock Slide</div>
            </FullscreenGroupHudOverlay>
        );

        expect(screen.queryByTestId('hud-clock-card')).not.toBeInTheDocument();
        expect(screen.getByTestId('hud-qr-infaq')).toBeInTheDocument();

        // Digital clock reappears on regular slide
        rerender(
            <FullscreenGroupHudOverlay group={group} activeSlideType="welcome">
                <div>Welcome Slide</div>
            </FullscreenGroupHudOverlay>
        );
        expect(screen.getByTestId('hud-clock-card')).toBeInTheDocument();
    });

    it('Rule 2: hides both QR Infaq and QR Finance HUD cards when QR Infaq/Finance slide is active', async () => {
        mockRuntimeActiveSlideType = null;
        const hudItems = createDefaultStateHudItems(true);
        hudItems.clock_card = { enabled: true, position: 'top-center', priority: 1, shiftDirection: 'horizontal' };
        hudItems.qr_infaq = { enabled: true, position: 'bottom-right', priority: 1, shiftDirection: 'horizontal' };
        hudItems.qr_finance = { enabled: true, position: 'bottom-left', priority: 1, shiftDirection: 'horizontal' };

        const group: SlideshowGroup = {
            id: 'state_standby_slideshow',
            name: 'Standby (Fullscreen)',
            enabled: true,
            slideIds: [],
            targetStates: ['standby_slideshow'],
            hudItems,
            showIdentitySimple: true,
            showDateCard: true,
            showClockCard: true,
            showPrayerCarousel: false,
            showNextPrayerCard: false,
        };

        const { rerender } = render(
            <FullscreenGroupHudOverlay group={group} activeSlideType="welcome">
                <div>Welcome Slide</div>
            </FullscreenGroupHudOverlay>
        );
        expect(screen.getByTestId('hud-qr-infaq')).toBeInTheDocument();
        expect(screen.getByTestId('hud-qr-finance')).toBeInTheDocument();

        for (const slideType of ['qr_infaq', 'qr_finance', 'qr_jumat', 'online_finance']) {
            rerender(
                <FullscreenGroupHudOverlay group={group} activeSlideType={slideType}>
                    <div>QR / Finance Slide</div>
                </FullscreenGroupHudOverlay>
            );
            await waitFor(() => {
                expect(screen.queryByTestId('hud-qr-infaq')).not.toBeInTheDocument();
                expect(screen.queryByTestId('hud-qr-finance')).not.toBeInTheDocument();
            });
            expect(screen.getByTestId('hud-clock-card')).toBeInTheDocument();
        }
    });

    it('falls back to runtime activeSlideType when activeSlideType prop is omitted', () => {
        mockRuntimeActiveSlideType = 'analog_clock';
        const hudItems = createDefaultStateHudItems(true);
        hudItems.clock_card = { enabled: true, position: 'top-center', priority: 1, shiftDirection: 'horizontal' };

        const group: SlideshowGroup = {
            id: 'state_standby_slideshow',
            name: 'Standby (Fullscreen)',
            enabled: true,
            slideIds: [],
            targetStates: ['standby_slideshow'],
            hudItems,
            showIdentitySimple: true,
            showDateCard: true,
            showClockCard: true,
            showPrayerCarousel: false,
            showNextPrayerCard: false,
        };

        render(
            <FullscreenGroupHudOverlay group={group}>
                <div>Analog Clock Slide</div>
            </FullscreenGroupHudOverlay>
        );
        expect(screen.queryByTestId('hud-clock-card')).not.toBeInTheDocument();
        mockRuntimeActiveSlideType = null;
    });

    it('renders only QR Infaq/Finance and List Overlay when isArea is true (Main Screen)', () => {
        mockRuntimeActiveSlideType = null;
        const hudItems = createDefaultStateHudItems(true);
        hudItems.brand = { enabled: true, position: 'top-left', priority: 1, shiftDirection: 'horizontal' };
        hudItems.clock_card = { enabled: true, position: 'top-center', priority: 1, shiftDirection: 'horizontal' };
        hudItems.date_card = { enabled: true, position: 'top-right', priority: 1, shiftDirection: 'horizontal' };
        hudItems.next_prayer = { enabled: true, position: 'bottom-right', priority: 1, shiftDirection: 'horizontal' };
        hudItems.prayer_carousel = { enabled: true, position: 'bottom-center', priority: 4, shiftDirection: 'vertical' };
        hudItems.one_slide_prayer_time = { enabled: true, position: 'bottom-center', priority: 1, shiftDirection: 'horizontal' };
        hudItems.qr_infaq = { enabled: true, position: 'bottom-right', priority: 1, shiftDirection: 'horizontal' };
        hudItems.overlay_list = { enabled: true, position: 'bottom-left', priority: 1, shiftDirection: 'horizontal' };

        const group: SlideshowGroup = {
            id: 'state_standby',
            name: 'Standby (Layar Utama)',
            enabled: true,
            slideIds: [],
            targetStates: ['standby'],
            hudItems,
            overlayIds: ['ov-1'],
            showIdentitySimple: false,
            showDateCard: false,
            showClockCard: false,
            showPrayerCarousel: false,
            showNextPrayerCard: false,
        };

        const { container } = render(
            <FullscreenGroupHudOverlay group={group} isArea>
                <div data-testid="area-slide">Area Slide</div>
            </FullscreenGroupHudOverlay>
        );

        // QR Infaq & List Overlay harus tampil
        expect(screen.getByText('INFAQ DIGITAL MASJID')).toBeInTheDocument();
        expect(screen.getByText('Luruskan dan rapatkan shaf')).toBeInTheDocument();

        // HUD khusus Fullscreen tidak boleh tampil di Layar Utama
        expect(container.querySelector('[data-brand-area="true"]')).not.toBeInTheDocument();
        expect(screen.queryByTestId('hud-clock-card')).not.toBeInTheDocument();
        expect(screen.queryByTestId('hud-date-card')).not.toBeInTheDocument();
        expect(screen.queryByTestId('hud-next-prayer')).not.toBeInTheDocument();
        expect(screen.queryByTestId('hud-prayer-carousel')).not.toBeInTheDocument();
        expect(screen.queryByTestId('one-slide-prayer-time')).not.toBeInTheDocument();
    });
});
