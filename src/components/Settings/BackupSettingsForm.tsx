import React, { useState } from 'react';
import { Download, Upload, AlertCircle, RotateCcw } from 'lucide-react';
import { save } from '@tauri-apps/plugin-dialog';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { invoke } from '@tauri-apps/api/core';
import { logger } from '../../utils/logger';
import { pauseStorageWrites, resumeStorageWrites } from '../../utils/storage';
import { useToast } from '../../contexts/ToastContext';

const BackupSettingsForm: React.FC = () => {
    const [isBackingUp, setIsBackingUp] = useState(false);
    const [isRestoring, setIsRestoring] = useState(false);
    const { showToast } = useToast();

    const handleBackup = async () => {
        try {
            // Ask user where to save the .zip file
            const destPath = await save({
                filters: [{ name: 'JWS Backup', extensions: ['zip'] }],
                defaultPath: `jws_backup_${new Date().toISOString().split('T')[0]}.zip`,
            });

            if (!destPath) return;

            setIsBackingUp(true);
            showToast('Sedang membuat backup...', 'info');

            const localStorageData = JSON.stringify(localStorage);

            await invoke('create_backup', {
                destPath,
                localStorage: localStorageData
            });

            showToast('Backup berhasil disimpan!', 'success');
        } catch (error) {
            logger.error('Backup failed', error instanceof Error ? error : new Error(String(error)));
            showToast(`Gagal backup: ${String(error)}`, 'error');
        } finally {
            setIsBackingUp(false);
        }
    };

    const handleRestore = async () => {
        try {
            const sourcePath = await openDialog({
                multiple: false,
                directory: false,
                filters: [{ name: 'JWS Backup', extensions: ['zip'] }],
            });

            if (!sourcePath || Array.isArray(sourcePath)) return;

            const confirmRestore = window.confirm(
                "PERINGATAN!\n\nProses restore akan MENIMPA semua pengaturan Anda.\n\nLanjutkan?"
            );

            if (!confirmRestore) return;

            setIsRestoring(true);
            pauseStorageWrites();
            showToast('Sedang memulihkan data...', 'info');

            const restoredLocalStorageData: string = await invoke('restore_backup', { sourcePath });

            if (restoredLocalStorageData) {
                try {
                    const parsedData = JSON.parse(restoredLocalStorageData);
                    localStorage.clear();
                    for (const [key, value] of Object.entries(parsedData)) {
                        localStorage.setItem(key, String(value));
                    }
                } catch (e) {
                    logger.error('Failed to parse restored localStorage', e instanceof Error ? e : new Error(String(e)));
                }
            }

            showToast('Data berhasil dipulihkan! Reloading...', 'success');

            setTimeout(() => {
                window.location.reload();
            }, 2000);

        } catch (error) {
            resumeStorageWrites();
            logger.error('Restore failed', error instanceof Error ? error : new Error(String(error)));
            showToast(`Gagal restore: ${String(error)}`, 'error');
            setIsRestoring(false);
        }
    };

    return (
        <div className="space-y-8 animate-fade-in max-w-3xl mx-auto">
            <div className="bg-[var(--color-bg-secondary)] border border-[var(--color-border)] p-6 rounded-2xl">
                <div className="flex justify-between items-start gap-4">
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-2 flex items-center gap-2">
                            <Download className="w-5 h-5 text-[var(--color-accent)]" />
                            Ekspor Backup (.zip)
                        </h3>
                        <p className="text-sm text-[var(--color-text-secondary)]">
                            Simpan seluruh setting, jadwal, dan file media ke PC/Flashdisk.
                        </p>
                    </div>
                    <button
                        onClick={handleBackup}
                        disabled={isBackingUp || isRestoring}
                        className="px-6 py-3 rounded-xl bg-[var(--color-accent)] text-[var(--color-accent-content)] font-bold shadow-lg hover:opacity-90 transition-all flex items-center gap-2 disabled:opacity-50"
                    >
                        {isBackingUp ? <RotateCcw className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
                        {isBackingUp ? 'Memproses...' : 'Buat Backup'}
                    </button>
                </div>
            </div>

            <div className="bg-[var(--color-bg-secondary)] border border-red-500/30 p-6 rounded-2xl relative overflow-hidden">
                <div className="flex justify-between items-start gap-4">
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-red-500 mb-2 flex items-center gap-2">
                            <Upload className="w-5 h-5" />
                            Impor / Restore Data
                        </h3>
                        <p className="text-sm text-[var(--color-text-secondary)] mb-4">
                            Timpa pengaturan saat ini dengan data dari file backup ZIP.
                        </p>
                        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
                            <p className="text-xs text-red-400 font-medium">
                                Aplikasi akan dimuat ulang. JANGAN MATIKAN ALAT!
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={handleRestore}
                        disabled={isBackingUp || isRestoring}
                        className="px-6 py-3 rounded-xl bg-red-500 text-white font-bold shadow-lg shadow-red-500/20 hover:bg-red-600 transition-all flex items-center gap-2 disabled:opacity-50"
                    >
                        {isRestoring ? <RotateCcw className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
                        {isRestoring ? 'Memproses...' : 'Restore'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default BackupSettingsForm;
