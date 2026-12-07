/// <reference types="vitest" />
import { describe, it, expect, vi, beforeEach } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import SlideSettingsForm from '../SlideSettingsForm';
import { QrExportCard } from '../Shared/QrExportCard';
import { DEFAULT_APP_STATE_SETTINGS } from '../../../types/appState';

const mockSetGlobalSettings = vi.fn();

const mockSettings = {
    ...DEFAULT_APP_STATE_SETTINGS,
    slides: {
        ...DEFAULT_APP_STATE_SETTINGS.slides,
        slides: [
            { id: 'sys_1', type: 'welcome' as const, title: 'Sambutan Selamat Datang', content: 'Hi', duration: 15, enabled: true },
            { id: 'cust_txt', type: 'text' as const, title: 'Pengumuman Teks', content: 'Isi', duration: 10, enabled: true },
            { id: 'cust_img', type: 'image' as const, title: 'Poster Gambar', content: 'img.jpg', duration: 12, enabled: true },
            { id: 'cust_vid', type: 'video' as const, title: 'Video Kajian', content: 'vid.mp4', duration: 20, enabled: true },
        ],
    },
};

vi.mock('../../../contexts/AppStateContext', () => ({
    useAppState: () => ({
        settings: mockSettings,
        setSettings: mockSetGlobalSettings,
    }),
}));

vi.mock('../../../contexts/ToastContext', () => ({
    useToast: () => ({ showToast: vi.fn() }),
}));

describe('SlideSettingsForm filters & QrExportCard wrapping', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('filters Library Slide by All, System, and Custom (Text, Image, Video)', () => {
        render(<SlideSettingsForm />);

        // All (default)
        expect(screen.getByText('Sambutan Selamat Datang')).toBeInTheDocument();
        expect(screen.getByText('Pengumuman Teks')).toBeInTheDocument();
        expect(screen.getByText('Poster Gambar')).toBeInTheDocument();
        expect(screen.getByText('Video Kajian')).toBeInTheDocument();

        // System filter
        fireEvent.click(screen.getByRole('button', { name: /System \(1\)/i }));
        expect(screen.getByText('Sambutan Selamat Datang')).toBeInTheDocument();
        expect(screen.queryByText('Pengumuman Teks')).not.toBeInTheDocument();
        expect(screen.queryByText('Poster Gambar')).not.toBeInTheDocument();
        expect(screen.queryByText('Video Kajian')).not.toBeInTheDocument();

        // Custom filter shows Text, Image, Video sub-filters
        fireEvent.click(screen.getByRole('button', { name: /Custom \(3\)/i }));
        expect(screen.queryByText('Sambutan Selamat Datang')).not.toBeInTheDocument();
        expect(screen.getByText('Pengumuman Teks')).toBeInTheDocument();
        expect(screen.getByText('Poster Gambar')).toBeInTheDocument();
        expect(screen.getByText('Video Kajian')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /^Text \(1\)$/i }));
        expect(screen.getByText('Pengumuman Teks')).toBeInTheDocument();
        expect(screen.queryByText('Poster Gambar')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /^Image \(1\)$/i }));
        expect(screen.getByText('Poster Gambar')).toBeInTheDocument();
        expect(screen.queryByText('Pengumuman Teks')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /^Video \(1\)$/i }));
        expect(screen.getByText('Video Kajian')).toBeInTheDocument();
        expect(screen.queryByText('Poster Gambar')).not.toBeInTheDocument();
    });

    it('wraps long QR description URLs cleanly inside QrExportCard', () => {
        const longUrl = 'https://al-gaffar.com/donasi/00020101021126610014ID.CO.GOPAY.WWW0118936009143000123456';
        render(
            <QrExportCard
                elementId="test-qr"
                value={longUrl}
                title="Infaq Digital Masjid"
                description={longUrl}
                exportTitle="INFAQ"
                exportFilename="qr.png"
            />
        );

        const descEl = screen.getByText(longUrl);
        expect(descEl.className).toContain('break-words');
        expect(descEl.className).toContain('[overflow-wrap:anywhere]');
    });
});
