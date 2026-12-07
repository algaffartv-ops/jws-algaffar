/// <reference types="vitest" />
import { describe, it, expect, vi, beforeEach } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { StateSlideChecklist } from '../Slideshow/StateSlideChecklist';
import { SlideEditorCard } from '../Slideshow/SlideEditorCard';
import { WifiSettingsCard } from '../WifiSettingsCard';

const mockInvoke = vi.fn();

vi.mock('@tauri-apps/api/core', () => ({
    invoke: (...args: any[]) => mockInvoke(...args),
}));

vi.mock('../../../contexts/ToastContext', () => ({
    useToast: () => ({ showToast: vi.fn() }),
}));

beforeEach(() => {
    mockInvoke.mockReset();
});

describe('Slide Title & Slide ID management', () => {
    it('displays both slide title and ID badge in StateSlideChecklist', () => {
        render(
            <StateSlideChecklist
                stateLabel="Group Promo"
                isDualView={false}
                isFullscreenSurface={true}
                librarySlides={[
                    { id: 'promo_ramadhan', type: 'image', title: 'Poster Kajian Ahad', content: 'a.jpg', duration: 15, enabled: true },
                    { id: 'slide_2', type: 'text', content: 'Harap Tenang', duration: 10, enabled: true },
                ]}
                currentSlideIds={['promo_ramadhan']}
                onToggleSlide={vi.fn()}
                onSelectAll={vi.fn()}
                onClearAll={vi.fn()}
            />
        );

        expect(screen.getByText('Poster Kajian Ahad')).toBeInTheDocument();
        expect(screen.getByText('ID: promo_ramadhan')).toBeInTheDocument();
        expect(screen.getByText('ID: slide_2')).toBeInTheDocument();
    });

    it('allows editing Slide Title and Slide ID in SlideEditorCard', () => {
        const onUpdate = vi.fn();
        render(
            <SlideEditorCard
                slide={{
                    id: 'slide_initial',
                    type: 'text',
                    title: 'Info Lama',
                    content: 'Isi teks',
                    duration: 10,
                    enabled: true,
                }}
                existingIds={['slide_initial', 'slide_other']}
                defaultExpanded
                onUpdate={onUpdate}
                onDelete={vi.fn()}
                isFirst
                isLast
            />
        );

        expect(screen.getByText('ID: slide_initial')).toBeInTheDocument();

        const titleInput = screen.getByLabelText('Nama / Judul Slide');
        fireEvent.change(titleInput, { target: { value: 'Info Kajian Subuh' } });
        expect(onUpdate).toHaveBeenCalledWith(expect.objectContaining({ title: 'Info Kajian Subuh' }));

        const idInput = screen.getByLabelText('ID Slide');
        fireEvent.change(idInput, { target: { value: 'kajian_subuh' } });
        fireEvent.blur(idInput);
        expect(onUpdate).toHaveBeenCalledWith(expect.objectContaining({ id: 'kajian_subuh' }));
    });
});

describe('WifiSettingsCard', () => {
    it('renders Wi-Fi status, scanned networks, and connects with password', async () => {
        mockInvoke.mockImplementation(async (cmd: string) => {
            if (cmd === 'get_wifi_status') {
                return {
                    supported: true,
                    wifiEnabled: true,
                    connected: false,
                    ssid: null,
                    signal: null,
                    ipAddress: '127.0.0.1',
                    interfaceName: 'wlan0',
                    backend: 'nmcli',
                    error: null,
                };
            }
            if (cmd === 'scan_wifi_networks') {
                return [
                    { ssid: 'Masjid_AlGaffar_5G', signal: 91, security: 'WPA2', inUse: false },
                ];
            }
            if (cmd === 'list_saved_wifi_profiles') {
                return [];
            }
            if (cmd === 'connect_wifi') {
                return {
                    supported: true,
                    wifiEnabled: true,
                    connected: true,
                    ssid: 'Masjid_AlGaffar_5G',
                    signal: 91,
                    ipAddress: '192.168.1.55',
                    interfaceName: 'wlan0',
                    backend: 'nmcli',
                    error: null,
                };
            }
            return null;
        });

        const onStatusChanged = vi.fn();
        render(<WifiSettingsCard onStatusChanged={onStatusChanged} />);

        await waitFor(() => {
            expect(screen.getByText('Masjid_AlGaffar_5G')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByText('Pilih'));
        const pwInput = screen.getByLabelText('Kata sandi untuk Masjid_AlGaffar_5G');
        fireEvent.change(pwInput, { target: { value: 'rahasia123' } });
        fireEvent.click(screen.getByText('Sambungkan'));

        await waitFor(() => {
            expect(mockInvoke).toHaveBeenCalledWith('connect_wifi', {
                ssid: 'Masjid_AlGaffar_5G',
                password: 'rahasia123',
            });
            expect(onStatusChanged).toHaveBeenCalled();
        });
    });

    it('renders saved Wi-Fi profiles, supports forget profile, and opens OS Wi-Fi settings', async () => {
        let profiles = [
            { name: 'Masjid_Utama', autoconnect: true, active: true },
            { name: 'Hotspot_Teknisi', autoconnect: false, active: false },
        ];
        mockInvoke.mockImplementation(async (cmd: string, args?: any) => {
            if (cmd === 'get_wifi_status') {
                return {
                    supported: true,
                    wifiEnabled: true,
                    connected: true,
                    ssid: 'Masjid_Utama',
                    signal: 85,
                    ipAddress: '192.168.100.7',
                    interfaceName: 'wlp3s0',
                    backend: 'nmcli',
                    error: null,
                };
            }
            if (cmd === 'list_saved_wifi_profiles') {
                return profiles;
            }
            if (cmd === 'scan_wifi_networks') {
                return [];
            }
            if (cmd === 'forget_wifi_profile') {
                profiles = profiles.filter((p) => p.name !== args?.profileName);
                return profiles;
            }
            return null;
        });

        render(<WifiSettingsCard onStatusChanged={vi.fn()} />);

        await waitFor(() => {
            expect(screen.getByText('Hotspot_Teknisi')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByLabelText('Lupakan Hotspot_Teknisi'));
        await waitFor(() => {
            expect(mockInvoke).toHaveBeenCalledWith('forget_wifi_profile', {
                profileName: 'Hotspot_Teknisi',
            });
            expect(screen.queryByText('Hotspot_Teknisi')).not.toBeInTheDocument();
        });

        fireEvent.click(screen.getByText('Buka Pengaturan Wi-Fi OS'));
        await waitFor(() => {
            expect(mockInvoke).toHaveBeenCalledWith('open_os_wifi_settings');
        });
    });
});
