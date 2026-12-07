/// <reference types="vitest" />
import { describe, it, expect, vi } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import DebugMenu from '../DebugMenu';
import { DEFAULT_APP_STATE_SETTINGS, createDefaultStateHudItems } from '../../../types/appState';

vi.mock('../../../contexts/AppStateContext', () => ({
    useAppState: () => ({
        currentState: 'standby',
        forceState: vi.fn(),
        resetToStandby: vi.fn(),
        settings: {
            ...DEFAULT_APP_STATE_SETTINGS,
            slides: {
                ...DEFAULT_APP_STATE_SETTINGS.slides,
                slides: [
                    { id: 's1', title: 'Slide Kajian', type: 'text', content: 'Kajian Rutin', duration: 10, enabled: true },
                    { id: 's2', title: 'Slide Jumat', type: 'jumat_petugas', content: '', duration: 15, enabled: true },
                ],
            },
            slideshowGroups: [
                {
                    id: 'state_waktu_jumat',
                    name: "Waktu Jum'at",
                    enabled: true,
                    slideIds: ['s2'],
                    targetStates: ['waktu_jumat'],
                    hudItems: createDefaultStateHudItems(true),
                    showIdentitySimple: true,
                    showDateCard: true,
                    showClockCard: true,
                    showPrayerCarousel: true,
                    showNextPrayerCard: true,
                },
            ],
        },
    }),
}));

describe('DebugMenu', () => {
    it('synchronizes state badges and Library slide list with Slideshow group settings', () => {
        render(<DebugMenu isOpen={true} onClose={vi.fn()} />);

        // Badge sinkron pada tombol waktu_jumat menampilkan Waktu Jum'at • 1 slide • HUD
        const jumatBtn = screen.getByRole('button', { name: /waktu_jumat/i });
        expect(jumatBtn).toHaveTextContent("Waktu Jum'at • 1 slide • HUD");

        // Default 'all' menampilkan kedua slide aktif (2 Slide)
        expect(screen.getByText(/Slide 1: Slide Kajian/i)).toBeInTheDocument();
        expect(screen.getByText(/Slide 2: Slide Jumat/i)).toBeInTheDocument();

        // Pilih Sinkron State -> Waktu Jum'at: hanya slide milik waktu_jumat yang muncul (1 Slide)
        const syncSelect = screen.getByLabelText('Sinkron State Slideshow');
        fireEvent.change(syncSelect, { target: { value: 'waktu_jumat' } });

        expect(screen.queryByText(/Slide 1: Slide Kajian/i)).not.toBeInTheDocument();
        expect(screen.getByText(/Slide 1: Slide Jumat/i)).toBeInTheDocument();

        // Modal mengisi 90% area screen dan tombol state tidak overflow keluar kolom
        const panel = screen.getByTestId('debug-menu-panel');
        expect(panel.className).toContain('w-[90vw]');
        expect(panel.className).toContain('h-[90vh]');
        expect(jumatBtn.className).toContain('overflow-hidden');
        expect(jumatBtn.className).toContain('min-w-0');

        // Tombol menunggu_iqomah & pelaksanaan_sholat tersedia di grup Panggilan Sholat
        expect(screen.getByRole('button', { name: /menunggu_iqomah/i })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /pelaksanaan_sholat/i })).toBeInTheDocument();
    });
});
