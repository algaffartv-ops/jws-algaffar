/// <reference types="vitest" />
import { describe, it, expect, vi, beforeEach } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import FullscreenGroupHudOverlay from '../FullscreenGroupHudOverlay';
import {
    DEFAULT_APP_STATE_SETTINGS,
    SlideshowGroup,
    buildGroupedSlidePlaylist,
    createDefaultStateHudItems,
    resolveFullscreenHudGroups,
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
let mockNow = new Date('2026-12-02T03:00:00');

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
        now: mockNow,
        nextPrayer: { name: 'fajr', time: mockPrayerItems[1].time },
        countdown: '25:00',
    }),
}));

beforeEach(() => {
    mockNow = new Date('2026-12-02T03:00:00');
    mockRuntimeActiveSlideType = null;
});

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

        for (const slideType of ['qr_infaq', 'qr_finance', 'online_finance']) {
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

    it('isolates HUD items per group (never leaks HUD from Group A to Group B in Default or multi-checklist)', () => {
        const hudA = createDefaultStateHudItems(true);
        Object.keys(hudA).forEach((k) => {
            hudA[k as keyof typeof hudA] = { ...hudA[k as keyof typeof hudA], enabled: false };
        });
        hudA.brand = { enabled: true, position: 'top-left', priority: 1, shiftDirection: 'horizontal' };

        const hudB = createDefaultStateHudItems(true);
        Object.keys(hudB).forEach((k) => {
            hudB[k as keyof typeof hudB] = { ...hudB[k as keyof typeof hudB], enabled: false };
        });
        hudB.next_prayer = { enabled: true, position: 'bottom-right', priority: 1, shiftDirection: 'horizontal' };

        const groupA: SlideshowGroup = {
            id: 'grp_a',
            name: 'Group A',
            enabled: true,
            hudMode: 'fullscreen',
            slideIds: ['s1'],
            targetStates: [],
            hudItems: hudA,
            overlayIds: [],
            showIdentitySimple: true,
            showDateCard: false,
            showClockCard: false,
            showPrayerCarousel: false,
            showNextPrayerCard: false,
        };
        const groupB: SlideshowGroup = {
            id: 'grp_b',
            name: 'Group B',
            enabled: true,
            hudMode: 'fullscreen',
            slideIds: ['s2'],
            targetStates: [],
            hudItems: hudB,
            overlayIds: [],
            showIdentitySimple: false,
            showDateCard: false,
            showClockCard: false,
            showPrayerCarousel: false,
            showNextPrayerCard: true,
        };

        const librarySlides = [
            { id: 's1', type: 'text', enabled: true },
            { id: 's2', type: 'text', enabled: true },
        ];

        // 1. Default mode (targetStates kosong -> semua group fullscreen aktif)
        const defaultPlaylist = buildGroupedSlidePlaylist(
            resolveFullscreenHudGroups([groupA, groupB], 'standby_slideshow'),
            librarySlides
        );
        expect(defaultPlaylist.map((e) => `${e.slide.id}:${e.ownerGroup?.id}`)).toEqual(['s1:grp_a', 's2:grp_b']);

        const { container: containerA, unmount } = render(
            <FullscreenGroupHudOverlay group={defaultPlaylist[0].ownerGroup} activeSlideType="text">
                <div>Slide 1</div>
            </FullscreenGroupHudOverlay>
        );
        expect(containerA.querySelector('[data-brand-area="true"]')).toBeInTheDocument();
        expect(screen.queryByTestId('hud-next-prayer')).not.toBeInTheDocument();
        unmount();

        // 2. Multi-checklist mode (kedua group dicentang untuk standby_slideshow)
        const checkedGroups = [
            { ...groupA, targetStates: ['standby_slideshow'] },
            { ...groupB, targetStates: ['standby_slideshow'] },
        ];
        const multiPlaylist = buildGroupedSlidePlaylist(
            resolveFullscreenHudGroups(checkedGroups, 'standby_slideshow'),
            librarySlides
        );
        expect(multiPlaylist.map((e) => `${e.slide.id}:${e.ownerGroup?.id}`)).toEqual(['s1:grp_a', 's2:grp_b']);

        const { container: containerB } = render(
            <FullscreenGroupHudOverlay group={multiPlaylist[1].ownerGroup} activeSlideType="text">
                <div>Slide 2</div>
            </FullscreenGroupHudOverlay>
        );
        expect(containerB.querySelector('[data-brand-area="true"]')).not.toBeInTheDocument();
        expect(screen.getByTestId('hud-next-prayer')).toBeInTheDocument();
    });

    it('forces NextPrayer (Slide Utama UI) at bottom-right and hides other bottom-right HUDs within 30 minutes before Adzan', () => {
        // 25 minutes before Fajr (04:25:00) -> inside default 30-minute threshold
        mockNow = new Date('2026-12-02T04:00:00');
        const hudItems = createDefaultStateHudItems(true);
        hudItems.brand = { enabled: true, position: 'top-left', priority: 1, shiftDirection: 'horizontal' };
        hudItems.qr_infaq = { enabled: true, position: 'bottom-right', priority: 1, shiftDirection: 'horizontal' };
        hudItems.date_card = { enabled: true, position: 'bottom-right', priority: 2, shiftDirection: 'horizontal' };
        hudItems.next_prayer = { enabled: false, position: 'top-right', priority: 3, shiftDirection: 'horizontal' };

        const group: SlideshowGroup = {
            id: 'grp_near_adzan',
            name: 'Near Adzan Test',
            enabled: true,
            hudMode: 'fullscreen',
            slideIds: ['s1'],
            targetStates: ['waktu_jumat'],
            hudItems,
            overlayIds: [],
            showIdentitySimple: true,
            showDateCard: true,
            showClockCard: false,
            showPrayerCarousel: false,
            showNextPrayerCard: false,
        };

        const { container } = render(
            <FullscreenGroupHudOverlay group={group} activeSlideType="text">
                <div>Slide Content</div>
            </FullscreenGroupHudOverlay>
        );

        const bottomRightSlot = container.querySelector('[data-hud-position="bottom-right"]');
        expect(bottomRightSlot).toBeInTheDocument();
        const nextPrayerCard = screen.getByTestId('hud-next-prayer');
        expect(bottomRightSlot).toContainElement(nextPrayerCard);
        expect(screen.getByText('Menuju Waktu')).toBeInTheDocument();

        // All other HUDs configured at bottom-right MUST be hidden
        expect(screen.queryByTestId('hud-qr-infaq')).not.toBeInTheDocument();
        expect(screen.queryByTestId('hud-date-card')).not.toBeInTheDocument();
        // Top-left Brand remains visible
        expect(container.querySelector('[data-brand-area="true"]')).toBeInTheDocument();
    });
});
