import React, { useState } from 'react';
import { Download, Upload, AlertCircle, RotateCcw, ArrowLeftRight } from 'lucide-react';
import { save, open as openDialog } from '@tauri-apps/plugin-dialog';
import { invoke } from '@tauri-apps/api/core';
import { logger } from '../../utils/logger';
import { pauseStorageWrites, resumeStorageWrites } from '../../utils/storage';
import { useToast } from '../../contexts/ToastContext';
import { useAppState } from '../../contexts/AppStateContext';
import { DEFAULT_APP_STATE_SETTINGS } from '../../types/appState';

const BackupSettingsForm: React.FC = () => {
    const [isBackingUp, setIsBackingUp] = useState(false);
    const [isRestoring, setIsRestoring] = useState(false);
    const { showToast } = useToast();
    const { settings, setSettings } = useAppState();

    const handleBackup = async () => {
        try {
            const destPath = await save({
                filters: [{ name: 'JWS Backup', extensions: ['zip'] }],
                defaultPath: `jws_algaffar_backup_${new Date().toISOString().split('T')[0]}.zip`,
            });

            if (!destPath) return;

            setIsBackingUp(true);
            showToast('Sedang membuat backup lintas-platform (.zip)...', 'info');

            const localStorageData = JSON.stringify(localStorage);
            const settingsJson = JSON.stringify(settings, null, 2);

            await invoke('create_backup', {
                destPath,
                localStorage: localStorageData,
                settingsJson,
            });

            showToast('Backup berhasil disimpan! Kompatibel dengan Desktop & Android TV.', 'success');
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
                'PERINGATAN!\n\nProses restore akan MENIMPA semua pengaturan Anda (mendukung file .zip dari Desktop maupun Android TV alGaffar_tv).\n\nLanjutkan?'
            );

            if (!confirmRestore) return;

            setIsRestoring(true);
            pauseStorageWrites();
            showToast('Sedang memulihkan data...', 'info');

            const rawResult: string = await invoke('restore_backup', { sourcePath });
            let parsedEnvelope: {
                format?: string;
                localStorage?: string;
                settingsJson?: string;
                extractedFiles?: number;
            } | null = null;

            try {
                parsedEnvelope = JSON.parse(rawResult);
            } catch {
                parsedEnvelope = null;
            }

            if (parsedEnvelope?.format === 'desktop' && parsedEnvelope.localStorage) {
                const parsedLs = JSON.parse(parsedEnvelope.localStorage);
                localStorage.clear();
                for (const [key, value] of Object.entries(parsedLs)) {
                    localStorage.setItem(key, String(value));
                }
                showToast('Backup Desktop berhasil dipulihkan! Memuat ulang...', 'success');
            } else if (parsedEnvelope?.format === 'android_tv' && parsedEnvelope.settingsJson) {
                const imported = JSON.parse(parsedEnvelope.settingsJson);
                resumeStorageWrites();
                setSettings({
                    ...DEFAULT_APP_STATE_SETTINGS,
                    ...imported,
                    brand: { ...DEFAULT_APP_STATE_SETTINGS.brand, ...(imported.brand || {}) },
                    prayerSettings: {
                        ...DEFAULT_APP_STATE_SETTINGS.prayerSettings,
                        ...(imported.prayerSettings || {}),
                    },
                    media: { ...DEFAULT_APP_STATE_SETTINGS.media, ...(imported.media || {}) },
                });
                showToast('Backup Android TV (alGaffar_tv) berhasil diimpor ke Desktop! Memuat ulang...', 'success');
            } else if (rawResult && !parsedEnvelope?.format) {
                // Legacy plain localStorage JSON fallback
                const parsedData = JSON.parse(rawResult);
                localStorage.clear();
                for (const [key, value] of Object.entries(parsedData)) {
                    localStorage.setItem(key, String(value));
                }
                showToast('Data berhasil dipulihkan! Memuat ulang...', 'success');
            } else {
                showToast('Aset media berhasil dipulihkan! Memuat ulang...', 'success');
            }

            setTimeout(() => {
                window.location.reload();
            }, 1800);
        } catch (error) {
            resumeStorageWrites();
            logger.error('Restore failed', error instanceof Error ? error : new Error(String(error)));
            showToast(`Gagal restore: ${String(error)}`, 'error');
            setIsRestoring(false);
        }
    };

    return (
        <div className="space-y-8 animate-fade-in max-w-3xl mx-auto">
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3 text-emerald-300 text-xs font-semibold">
                <ArrowLeftRight className="w-5 h-5 shrink-0" />
                <span>
                    Kompatibilitas Silang Aktif: File backup <code>.zip</code> dari <strong>JWS Al-Gaffar Desktop</strong> dapat langsung di-restore ke <strong>Android TV (alGaffar_tv)</strong>, dan sebaliknya.
                </span>
            </div>

            <div className="bg-[var(--color-bg-secondary)] border border-[var(--color-border)] p-6 rounded-2xl">
                <div className="flex justify-between items-start gap-4">
                    <div className="flex-1">
                        <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-2 flex items-center gap-2">
                            <Download className="w-5 h-5 text-[var(--color-accent)]" />
                            Ekspor Backup (.zip)
                        </h3>
                        <p className="text-sm text-[var(--color-text-secondary)]">
                            Simpan seluruh pengaturan (<code>settings.json</code> + <code>localstorage.json</code>), jadwal, dan seluruh file media (<code>jws-assets/</code>) ke PC atau Flashdisk.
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
                            Impor / Restore Data (.zip)
                        </h3>
                        <p className="text-sm text-[var(--color-text-secondary)] mb-4">
                            Pulihkan pengaturan & media dari file backup ZIP (mendukung backup Desktop maupun Android TV dengan proteksi Zip-Slip & staging).
                        </p>
                        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
                            <p className="text-xs text-red-400 font-medium">
                                Aplikasi akan dimuat ulang otomatis setelah restore selesai. JANGAN MATIKAN PERANGKAT!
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
