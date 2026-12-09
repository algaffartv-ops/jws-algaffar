import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import BackupSettingsForm from '../BackupSettingsForm';
import { DEFAULT_APP_STATE_SETTINGS } from '../../../types/appState';
import { cleanOrphanMedia, inspectMediaStorage } from '../../../utils/mediaStorageCleaner';
import { getCurrentAppVersion } from '../../../utils/otaUpdater';

const mockShowToast = vi.fn();

vi.mock('../../../contexts/ToastContext', () => ({
    useToast: () => ({ showToast: mockShowToast }),
}));

vi.mock('../../../contexts/AppStateContext', () => ({
    useAppState: () => ({
        settings: DEFAULT_APP_STATE_SETTINGS,
        setSettings: vi.fn(),
    }),
}));

vi.mock('../../../utils/otaUpdater', () => ({
    FALLBACK_APP_VERSION: '1.1.1',
    getCurrentAppVersion: vi.fn(),
    checkForDesktopUpdate: vi.fn(),
    downloadAndInstallDesktopUpdate: vi.fn(),
}));

vi.mock('../../../utils/mediaStorageCleaner', async (importOriginal) => {
    const actual = await importOriginal<typeof import('../../../utils/mediaStorageCleaner')>();
    return {
        ...actual,
        inspectMediaStorage: vi.fn(),
        cleanOrphanMedia: vi.fn(),
    };
});

describe('BackupSettingsForm — Storage Guard & Orphan Media Cleaner', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(getCurrentAppVersion).mockResolvedValue('1.1.1');
        vi.spyOn(window, 'confirm').mockReturnValue(true);
    });

    it('renders storage health stats, toggles orphan list, and cleans unused files on confirm', async () => {
        vi.mocked(inspectMediaStorage)
            .mockResolvedValueOnce({
                usableBytes: 12_000_000_000,
                totalBytes: 50_000_000_000,
                usedPercent: 76,
                jwsAssetsBytes: 24_000_000,
                imagesBytes: 10_000_000,
                audioBytes: 8_000_000,
                videosBytes: 6_000_000,
                otherBytes: 0,
                totalFiles: 12,
                orphanCount: 2,
                orphanBytes: 3_500_000,
                orphanFiles: [
                    { relativePath: 'images/slides/old_banner.jpg', sizeBytes: 2_000_000, sizeFormatted: '1.9 MB' },
                    { relativePath: 'video/slides/old_clip.mp4', sizeBytes: 1_500_000, sizeFormatted: '1.4 MB' },
                ],
                minSafeFreeBytes: 314_572_800,
                isLowStorage: false,
                usableFormatted: '11.18 GB',
                totalFormatted: '46.57 GB',
                assetsFormatted: '22.9 MB',
                orphanFormatted: '3.3 MB',
            })
            .mockResolvedValueOnce({
                usableBytes: 12_003_500_000,
                totalBytes: 50_000_000_000,
                usedPercent: 76,
                jwsAssetsBytes: 20_500_000,
                imagesBytes: 8_000_000,
                audioBytes: 8_000_000,
                videosBytes: 4_500_000,
                otherBytes: 0,
                totalFiles: 10,
                orphanCount: 0,
                orphanBytes: 0,
                orphanFiles: [],
                minSafeFreeBytes: 314_572_800,
                isLowStorage: false,
                usableFormatted: '11.18 GB',
                totalFormatted: '46.57 GB',
                assetsFormatted: '19.5 MB',
                orphanFormatted: '0 B',
            });

        vi.mocked(cleanOrphanMedia).mockResolvedValueOnce({
            deletedCount: 2,
            freedBytes: 3_500_000,
            freedFormatted: '3.3 MB',
            failedCount: 0,
        });

        render(<BackupSettingsForm />);

        await waitFor(() => {
            expect(screen.getByText('2 File')).toBeInTheDocument();
        });

        expect(screen.getByText('11.18 GB')).toBeInTheDocument();
        expect(screen.getByText(/Bisa dihemat 3.3 MB/i)).toBeInTheDocument();

        // Expand orphan file preview list
        fireEvent.click(screen.getByRole('button', { name: /Lihat 2 File Yatim/i }));
        expect(screen.getByText('jws-assets/images/slides/old_banner.jpg')).toBeInTheDocument();
        expect(screen.getByText('jws-assets/video/slides/old_clip.mp4')).toBeInTheDocument();

        // Trigger cleanup
        fireEvent.click(screen.getByRole('button', { name: /Bersihkan 2 File Tidak Terpakai/i }));

        await waitFor(() => {
            expect(cleanOrphanMedia).toHaveBeenCalledTimes(1);
            expect(mockShowToast).toHaveBeenCalledWith(
                'Berhasil membersihkan 2 file tidak terpakai (membebaskan 3.3 MB)!',
                'success'
            );
            expect(screen.getByText('0 File')).toBeInTheDocument();
        });
    });
});
