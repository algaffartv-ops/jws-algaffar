/// <reference types="vitest" />
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen, act } from '@testing-library/react';
import OneSlidePrayerTime from '../OneSlidePrayerTime';

vi.mock('../../../../contexts/AppStateContext', () => ({
    useSettings: () => ({
        settings: {
            prayerTimeScrollInterval: 3,
            jumat: { enabled: true },
        },
    }),
}));

const sampleItems = [
    { id: 'imsak', name: 'Imsak', time: new Date('2026-12-02T04:15:00') },
    { id: 'fajr', name: 'Subuh', time: new Date('2026-12-02T04:25:00') },
    { id: 'sunrise', name: 'Syuruq', time: new Date('2026-12-02T05:45:00') },
    { id: 'dhuha', name: 'Dhuha', time: new Date('2026-12-02T06:05:00') },
    { id: 'dhuhr', name: 'Dzuhur', time: new Date('2026-12-02T12:00:00') },
    { id: 'asr', name: 'Ashar', time: new Date('2026-12-02T15:20:00') },
    { id: 'maghrib', name: 'Maghrib', time: new Date('2026-12-02T18:05:00') },
    { id: 'isha', name: 'Isya', time: new Date('2026-12-02T19:20:00') },
];

describe('OneSlidePrayerTime', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('renders only 1 prayer time card initially and cycles smoothly through all 8 prayer times', () => {
        render(
            <OneSlidePrayerTime
                items={sampleItems}
                nextPrayer={{ name: 'fajr', time: sampleItems[1].time }}
                intervalMs={2000}
            />
        );

        expect(screen.getByTestId('one-slide-prayer-time')).toBeInTheDocument();
        expect(screen.getByText('Imsak')).toBeInTheDocument();
        expect(screen.getByText('04:15')).toBeInTheDocument();

        // Advance to next prayer (Subuh)
        act(() => {
            vi.advanceTimersByTime(2000);
        });
        expect(screen.getByText('Subuh')).toBeInTheDocument();
        expect(screen.getByText('04:25')).toBeInTheDocument();

        // Advance across remaining items through Isya and wrap back to Imsak
        const expectedTimes = ['05:45', '06:05', '12:00', '15:20', '18:05', '19:20', '04:15'];
        for (const expectedTime of expectedTimes) {
            act(() => {
                vi.advanceTimersByTime(2000);
            });
            expect(screen.getByText(expectedTime)).toBeInTheDocument();
        }
    });

    it('returns null when items array is empty', () => {
        const { container } = render(
            <OneSlidePrayerTime items={[]} nextPrayer={null} />
        );
        expect(container.firstChild).toBeNull();
    });
});
