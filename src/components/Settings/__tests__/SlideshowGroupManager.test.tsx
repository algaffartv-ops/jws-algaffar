/// <reference types="vitest" />
import { describe, it, expect, vi, beforeEach } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import SlideshowGroupManager from '../SlideshowGroupManager';
import {
    AppStateSettings,
    DEFAULT_APP_STATE_SETTINGS,
    createDefaultStateHudItems,
} from '../../../types/appState';

let mockSettings: AppStateSettings;
const mockSetSettings = vi.fn();

vi.mock('../../../contexts/AppStateContext', () => ({
    useAppState: () => ({
        settings: mockSettings,
        setSettings: mockSetSettings,
    }),
}));

vi.mock('../SlideSettingsForm', () => ({
    default: () => <div data-testid="slide-settings-form-mock" />,
}));

describe('SlideshowGroupManager (2 Sub-Group Tampilan in Library + Surface-Filtered State Caller)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockSetSettings.mockImplementation(
            (updater: AppStateSettings | ((prev: AppStateSettings) => AppStateSettings)) => {
                mockSettings = typeof updater === 'function' ? updater(mockSettings) : updater;
            }
        );
        mockSettings = {
            ...DEFAULT_APP_STATE_SETTINGS,
            slideshowGroups: [
                {
                    id: 'grp_area_standby',
                    name: 'Group Area Standby',
                    enabled: true,
                    slideIds: [],
                    targetStates: [],
                    hudMode: 'area',
                    hudItems: createDefaultStateHudItems(false),
                    showIdentitySimple: false,
                    showDateCard: false,
                    showClockCard: false,
                    showPrayerCarousel: false,
                    showNextPrayerCard: false,
                },
                {
                    id: 'grp_jumat',
                    name: 'Group Jumat',
                    enabled: true,
                    slideIds: [],
                    targetStates: [],
                    hudMode: 'fullscreen',
                    hudItems: createDefaultStateHudItems(true),
                    showIdentitySimple: true,
                    showDateCard: true,
                    showClockCard: true,
                    showPrayerCarousel: true,
                    showNextPrayerCard: true,
                },
            ],
        };
    });

    it('renders 3 ordered sub-tabs and filters State Slideshow group caller so Layar Utama only calls Area groups and Fullscreen only calls Fullscreen groups', () => {
        const { rerender } = render(<SlideshowGroupManager />);

        // Urutan 3 sub-tab: 1. Library Slide -> 2. Group Slide + Konten HUD -> 3. State Slideshow
        const tabButtons = screen.getAllByRole('button').filter((b) =>
            /^(1\. Library Slide|2\. Group Slide \+ Konten HUD|3\. State Slideshow)/i.test(b.textContent || '')
        );
        expect(tabButtons.map((b) => b.textContent)).toEqual([
            expect.stringMatching(/^1\. Library Slide/i),
            expect.stringMatching(/^2\. Group Slide \+ Konten HUD/i),
            expect.stringMatching(/^3\. State Slideshow/i),
        ]);

        // Tab 1 aktif secara default -> menampilkan SlideSettingsForm
        expect(screen.getByTestId('slide-settings-form-mock')).toBeInTheDocument();

        // Buka Tab 3: State Slideshow
        fireEvent.click(screen.getByRole('button', { name: /3\. State Slideshow/i }));

        // Default: Standby -> 1. Layar Utama (Area Slide)
        expect(screen.getByText('1. Layar Utama (Area Slide)')).toBeInTheDocument();
        expect(screen.getByTestId('state-group-selector')).toBeInTheDocument();
        expect(screen.queryByTestId('hud-settings-card')).not.toBeInTheDocument();

        // Hanya Group Area Standby yang tampil di Layar Utama (Area Slide), Group Jumat tidak tampil
        expect(screen.getByText('Group Area Standby')).toBeInTheDocument();
        expect(screen.queryByText('Group Jumat')).not.toBeInTheDocument();

        // Panggil Group Area Standby untuk state standby
        fireEvent.click(screen.getByText('Group Area Standby'));
        rerender(<SlideshowGroupManager />);
        expect(mockSettings.slideshowGroups?.find((g) => g.id === 'grp_area_standby')?.targetStates).toContain('standby');

        // Pindah ke 2. Slide Fullscreen -> hanya Group Jumat yang tampil
        fireEvent.click(screen.getByText('2. Slide Fullscreen'));
        expect(screen.getByText('Group Jumat')).toBeInTheDocument();
        expect(screen.queryByText('Group Area Standby')).not.toBeInTheDocument();

        // Pilih Tartil -> informasi tanpa Tambahan Konten HUD & hanya Group Fullscreen
        fireEvent.click(screen.getByText('Tartil'));
        expect(screen.queryByTestId('hud-settings-card')).not.toBeInTheDocument();
        expect(screen.getByText(/tanpa Tambahan Konten HUD/i)).toBeInTheDocument();

        // Pilih Waktu Jum'at dan panggil Group Jumat
        fireEvent.click(screen.getByText("Waktu Jum'at"));
        fireEvent.click(screen.getByText('Group Jumat'));
        rerender(<SlideshowGroupManager />);
        expect(mockSettings.slideshowGroups?.find((g) => g.id === 'grp_jumat')?.targetStates).toContain('waktu_jumat');
    });

    it('divides Group Slide + Konten HUD into 1. Layar Utama (Area Slide) and 2. Fullscreen sub-groups', () => {
        render(<SlideshowGroupManager />);

        fireEvent.click(screen.getByRole('button', { name: /2\. Group Slide \+ Konten HUD/i }));

        expect(screen.getByTestId('library-group-manager')).toBeInTheDocument();

        // Sub-tab 1: Group Tampilan Layar Utama (Area Slide) aktif secara default
        expect(screen.getByText(/1\. Group Tampilan Layar Utama \(Area Slide\)/i)).toBeInTheDocument();
        expect(screen.getByText(/2\. Group Tampilan Fullscreen/i)).toBeInTheDocument();
        expect(screen.getAllByText('Group Area Standby').length).toBeGreaterThan(0);
        expect(screen.queryByText('Group Jumat')).not.toBeInTheDocument();

        // Di sub-tab 1 (Area Slide), hanya 3 Konten HUD Area Slide yang tampil
        expect(screen.getAllByText('QR Infaq').length).toBeGreaterThan(0);
        expect(screen.getAllByText('QR Keuangan').length).toBeGreaterThan(0);
        expect(screen.getAllByText('List Overlay').length).toBeGreaterThan(0);
        expect(screen.queryByText('Brand')).not.toBeInTheDocument();
        expect(screen.queryByText('One Slide Prayer Time')).not.toBeInTheDocument();

        // Pindah ke sub-tab 2: Group Tampilan Fullscreen
        fireEvent.click(screen.getByText(/2\. Group Tampilan Fullscreen/i));
        expect(screen.getAllByText('Group Jumat').length).toBeGreaterThan(0);
        expect(screen.queryByText('Group Area Standby')).not.toBeInTheDocument();

        // Semua item HUD Fullscreen tampil; Brand Simple & Card Jam Mini dihapus
        expect(screen.getByText('Brand')).toBeInTheDocument();
        expect(screen.queryByText('Brand Simple')).not.toBeInTheDocument();
        expect(screen.queryByText('Card Jam Mini')).not.toBeInTheDocument();
        expect(screen.getByText('One Slide Prayer Time')).toBeInTheDocument();
        expect(screen.getAllByText('Tengah Atas').length).toBeGreaterThan(0);
        expect(screen.getAllByText('Tengah Bawah').length).toBeGreaterThan(0);

        // Tambah group baru di sub-tab 2
        fireEvent.click(screen.getByRole('button', { name: /Tambah Group/i }));
        expect(mockSettings.slideshowGroups?.length).toBe(3);
    });

    it('supports multi-checklist selection of multiple groups and Default (Semua Group) excluding ungrouped slides', async () => {
        const { resolveActiveSlideshowGroup } = await import('../../../types/appState');
        mockSettings = {
            ...mockSettings,
            slideshowGroups: [
                {
                    id: 'grp_area_1',
                    name: 'Area Group 1',
                    enabled: true,
                    slideIds: ['s_a1'],
                    targetStates: [],
                    hudMode: 'area',
                    hudItems: createDefaultStateHudItems(false),
                    showIdentitySimple: false,
                    showDateCard: false,
                    showClockCard: false,
                    showPrayerCarousel: false,
                    showNextPrayerCard: false,
                },
                {
                    id: 'grp_area_2',
                    name: 'Area Group 2',
                    enabled: true,
                    slideIds: ['s_a2'],
                    targetStates: [],
                    hudMode: 'area',
                    hudItems: createDefaultStateHudItems(false),
                    showIdentitySimple: false,
                    showDateCard: false,
                    showClockCard: false,
                    showPrayerCarousel: false,
                    showNextPrayerCard: false,
                },
                {
                    id: 'grp_fs_1',
                    name: 'FS Group 1',
                    enabled: true,
                    slideIds: ['s_f1'],
                    targetStates: [],
                    hudMode: 'fullscreen',
                    hudItems: createDefaultStateHudItems(true),
                    showIdentitySimple: true,
                    showDateCard: true,
                    showClockCard: true,
                    showPrayerCarousel: true,
                    showNextPrayerCard: true,
                },
            ],
        };

        // Default mode on standby (area): merges ALL area groups (s_a1, s_a2), not s_f1 or ungrouped slides
        const defaultArea = resolveActiveSlideshowGroup(mockSettings.slideshowGroups, 'standby');
        expect(defaultArea?.slideIds).toEqual(['s_a1', 's_a2']);

        const { rerender } = render(<SlideshowGroupManager />);
        fireEvent.click(screen.getByRole('button', { name: /3\. State Slideshow/i }));
        const selector = screen.getByTestId('state-group-selector');
        const defaultBtn = Array.from(selector.querySelectorAll('button')).find((b) =>
            b.textContent?.includes('Default (Semua Group)')
        );
        expect(defaultBtn).toBeTruthy();

        // Multi-checklist: check BOTH Area Group 1 and Area Group 2
        fireEvent.click(screen.getByRole('checkbox', { name: /Area Group 1/i }));
        rerender(<SlideshowGroupManager />);
        fireEvent.click(screen.getByRole('checkbox', { name: /Area Group 2/i }));
        rerender(<SlideshowGroupManager />);

        expect(mockSettings.slideshowGroups?.find((g) => g.id === 'grp_area_1')?.targetStates).toContain('standby');
        expect(mockSettings.slideshowGroups?.find((g) => g.id === 'grp_area_2')?.targetStates).toContain('standby');

        // Uncheck Area Group 1 -> Area Group 2 stays checked
        fireEvent.click(screen.getByRole('checkbox', { name: /Area Group 1/i }));
        rerender(<SlideshowGroupManager />);
        expect(mockSettings.slideshowGroups?.find((g) => g.id === 'grp_area_1')?.targetStates).not.toContain('standby');
        expect(mockSettings.slideshowGroups?.find((g) => g.id === 'grp_area_2')?.targetStates).toContain('standby');

        // Click Default (Semua Group) -> clears explicit bindings
        const resetBtn = Array.from(screen.getByTestId('state-group-selector').querySelectorAll('button')).find((b) =>
            b.textContent?.includes('Default (Semua Group)')
        )!;
        fireEvent.click(resetBtn);
        rerender(<SlideshowGroupManager />);
        expect(mockSettings.slideshowGroups?.find((g) => g.id === 'grp_area_2')?.targetStates).not.toContain('standby');
    });
});
