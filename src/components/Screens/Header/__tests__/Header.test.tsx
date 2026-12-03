/// <reference types="vitest" />
import { describe, it, expect, vi, beforeEach } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import Header from '../Header';
import MainContent from '../../Main/MainContent';
import { DEFAULT_APP_STATE_SETTINGS } from '../../../../types/appState';

let mockActiveSlideType: string | null = null;
let mockCurrentState = 'standby';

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
        },
        setSettings: vi.fn(),
    }),
    useRuntimeState: () => ({
        currentState: mockCurrentState,
        activeSlideType: mockActiveSlideType,
    }),
    useAppState: () => ({
        settings: {
            ...DEFAULT_APP_STATE_SETTINGS,
            masjidQr: {
                ...DEFAULT_APP_STATE_SETTINGS.masjidQr,
                enabled: true,
                link: 'https://masjidalgaffar.id/infaq',
                label: 'INFAQ DIGITAL MASJID',
            },
        },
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
        prayerItems: [
            { id: 'fajr', name: 'Subuh', time: new Date('2026-12-02T04:25:00') },
            { id: 'dhuhr', name: 'Dzuhur', time: new Date('2026-12-02T12:00:00') },
            { id: 'asr', name: 'Ashar', time: new Date('2026-12-02T15:20:00') },
            { id: 'maghrib', name: 'Maghrib', time: new Date('2026-12-02T18:05:00') },
        ],
        nextPrayer: { name: 'dhuhr', time: new Date('2026-12-02T12:00:00') },
        dateString: 'Wed Dec 02 2026',
        prayerSettings: { hijriAdjustment: 0 },
    }),
    usePrayerTimeTicker: () => ({
        now: new Date('2026-12-02T10:15:30'),
        nextPrayer: { name: 'dhuhr', time: new Date('2026-12-02T12:00:00') },
        countdown: '01:44:30',
    }),
}));

vi.mock('../../Main/Slide', () => ({
    default: () => <div data-testid="mock-slide" />,
}));

vi.mock('../../Main/InfoRotator', () => ({
    default: () => <div data-testid="mock-info-rotator" />,
}));

vi.mock('../../Main/NextPrayer', () => ({
    default: () => <div data-testid="mock-next-prayer" />,
}));

vi.mock('../../PrayerTimes/PrayerTimesList', () => ({
    default: () => <div data-testid="mock-prayer-list" />,
}));

vi.mock('../../../Utils/MasjidQr', () => ({
    default: () => <div data-testid="main-floating-qr">QR Card</div>,
}));

describe('Mandatory auto-hide rules on Layar Utama (Header & MainContent)', () => {
    beforeEach(() => {
        mockActiveSlideType = null;
        mockCurrentState = 'standby';
    });

    it('Rule 1: Header hides digital ClockHeader when activeSlideType is analog_clock and shows it on other slides', () => {
        mockActiveSlideType = 'welcome';
        const { rerender } = render(<Header onOpenSettings={vi.fn()} />);
        expect(screen.getByText('10:15')).toBeInTheDocument();
        expect(screen.getByText('30')).toBeInTheDocument();

        mockActiveSlideType = 'analog_clock';
        rerender(<Header onOpenSettings={vi.fn()} />);
        expect(screen.queryByText('10:15')).not.toBeInTheDocument();
        expect(screen.queryByText('30')).not.toBeInTheDocument();

        mockActiveSlideType = 'image';
        rerender(<Header onOpenSettings={vi.fn()} />);
        expect(screen.getByText('10:15')).toBeInTheDocument();
    });

    it('Rule 2: MainContent hides floating QR Infaq/Finance card when QR Infaq/Finance slide is active', () => {
        mockActiveSlideType = 'welcome';
        const { rerender } = render(<MainContent key="welcome" />);
        expect(screen.getByTestId('main-floating-qr')).toBeInTheDocument();

        for (const slideType of ['qr_infaq', 'qr_finance', 'qr_jumat', 'online_finance']) {
            mockActiveSlideType = slideType;
            rerender(<MainContent key={slideType} />);
            expect(screen.queryByTestId('main-floating-qr')).not.toBeInTheDocument();
        }

        mockActiveSlideType = 'analog_clock';
        rerender(<MainContent key="analog_clock" />);
        expect(screen.getByTestId('main-floating-qr')).toBeInTheDocument();
    });
});
