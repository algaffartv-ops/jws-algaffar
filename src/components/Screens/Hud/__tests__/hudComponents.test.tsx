/// <reference types="vitest" />
import { describe, it, expect, vi } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import {
    PrayerTimeCard,
    FloatingQrBadge,
    ClockHeader,
    Tanggal,
    StateCountdownCard,
    FlipCountdown,
} from '../index';

vi.mock('../../../../contexts/AppStateContext', () => ({
    useSettings: () => ({
        settings: { clockStyle: 'classic' },
    }),
}));

vi.mock('../../../../contexts/PrayerTimeContext', () => ({
    usePrayerTimeTicker: () => ({
        now: new Date('2026-12-02T14:30:45'),
    }),
    usePrayerTimeData: () => ({
        prayerItems: [{ id: 'maghrib', name: 'Maghrib', time: new Date('2026-12-02T18:05:00') }],
        nextPrayer: { name: 'asr', time: new Date('2026-12-02T15:20:00') },
        dateString: 'Wed Dec 02 2026',
        prayerSettings: { hijriAdjustment: 0 },
    }),
}));

describe('Reusable HUD Components (Screens/Hud)', () => {
    it('renders PrayerTimeCard consistently with highlighted next-prayer styling', () => {
        const { container } = render(
            <PrayerTimeCard
                item={{ id: 'fajr', name: 'Subuh', time: new Date('2026-12-02T04:25:00') }}
                isNext
            />
        );
        expect(screen.getByText('Subuh')).toBeInTheDocument();
        expect(screen.getByText('04:25')).toBeInTheDocument();
        expect(container.firstChild).toHaveClass('animate-pulse-glow');
    });

    it('renders FloatingQrBadge with QR SVG and uppercase label pill', () => {
        const { container } = render(
            <FloatingQrBadge value="https://masjidalgaffar.id/infaq" label="INFAQ DIGITAL MASJID" />
        );
        expect(screen.getByText('INFAQ DIGITAL MASJID')).toBeInTheDocument();
        expect(container.querySelector('svg')).toBeInTheDocument();
    });

    it('renders ClockHeader with optional zoom wrapper for compact HUD slots', () => {
        const { container } = render(<ClockHeader zoom={0.56} />);
        expect(screen.getByText('14:30')).toBeInTheDocument();
        expect(screen.getByText('45')).toBeInTheDocument();
        expect(container.firstChild).toHaveStyle({ zoom: '0.56' });
    });

    it('renders Tanggal with optional showHijri=false subtle mode for ScreenSaver', () => {
        render(
            <Tanggal
                now={new Date('2026-12-02T14:30:00')}
                align="center"
                variant="subtle"
                showHijri={false}
            />
        );
        expect(screen.getByText(/Desember 2026/i)).toBeInTheDocument();
        expect(screen.queryByText(/H$/)).not.toBeInTheDocument();
    });

    it('renders StateCountdownCard with identical size, active theme, and fallback label', () => {
        const { rerender } = render(<StateCountdownCard countdown={125} />);
        const card = screen.getByTestId('state-countdown-card');
        expect(screen.getByText('Sisa Waktu')).toBeInTheDocument();
        expect(screen.getByText('02:05')).toBeInTheDocument();
        expect(card.className).toContain('min-w-[270px]');
        expect(card.className).toContain('border-[var(--color-accent)]/45');

        rerender(<StateCountdownCard countdown={65} label="Durasi Adzan" variant="inline" />);
        expect(screen.getByText('Durasi Adzan')).toBeInTheDocument();
        expect(screen.getByText('01:05')).toBeInTheDocument();
        expect(screen.getByTestId('state-countdown-card')).toHaveAttribute('data-countdown-variant', 'inline');
    });

    it('renders FlipCountdown with 4 split-flap digit cards and updates cleanly on tick + warning', () => {
        const { rerender } = render(<FlipCountdown formattedTime="05:00" isWarning={false} />);
        expect(screen.getByTestId('flip-countdown')).toHaveAttribute('data-warning', 'false');
        expect(screen.getByText('05:00')).toBeInTheDocument();

        let digits = screen.getAllByTestId('flip-digit-card');
        expect(digits).toHaveLength(4);
        expect(digits.map((el) => el.getAttribute('data-digit'))).toEqual(['0', '5', '0', '0']);

        rerender(<FlipCountdown formattedTime="01:59" isWarning />);
        expect(screen.getByTestId('flip-countdown')).toHaveAttribute('data-warning', 'true');
        expect(screen.getByText('01:59')).toBeInTheDocument();

        digits = screen.getAllByTestId('flip-digit-card');
        expect(digits.map((el) => el.getAttribute('data-digit'))).toEqual(['0', '1', '5', '9']);
    });
});
