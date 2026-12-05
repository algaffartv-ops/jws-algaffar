import React, { useEffect, useState } from 'react';
import {
    Download,
    Upload,
    AlertCircle,
    RotateCcw,
    ArrowLeftRight,
    CloudDownload,
    CheckCircle2,
    RefreshCw,
} from 'lucide-react';
import { save, open as openDialog } from '@tauri-apps/plugin-dialog';
import { invoke } from '@tauri-apps/api/core';
import { logger } from '../../utils/logger';
import { pauseStorageWrites, resumeStorageWrites } from '../../utils/storage';
import { useToast } from '../../contexts/ToastContext';
import { useAppState } from '../../contexts/AppStateContext';
import { DEFAULT_APP_STATE_SETTINGS } from '../../types/appState';
import {
    checkForDesktopUpdate,
    downloadAndInstallDesktopUpdate,
    FALLBACK_APP_VERSION,
    getCurrentAppVersion,
    type DesktopUpdateCheckResult,
    type DesktopUpdateDownloadProgress,
} from '../../utils/otaUpdater';

const BackupSettingsForm: React.FC = () => {
    const [isBackingUp, setIsBackingUp] = useState(false);
    const [isRestoring, setIsRestoring] = useState(false);
    const [appVersion, setAppVersion] = useState(FALLBACK_APP_VERSION);
    const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
    const [isInstallingUpdate, setIsInstallingUpdate] = useState(false);
    const [updateResult, setUpdateResult] = useState<DesktopUpdateCheckResult | null>(null);
    const [updateError, setUpdateError] = useState<string | null>(null);
    const [downloadProgress, setDownloadProgress] = useState<DesktopUpdateDownloadProgress | null>(null);
    const { showToast } = useToast();
    const { settings, setSettings } = useAppState();

    useEffect(() => {
        getCurrentAppVersion().then(setAppVersion);
    }, []);

    const handleCheckOtaUpdate = async () => {
        if (isCheckingUpdate || isInstallingUpdate) return;
        setIsCheckingUpdate(true);
        setUpdateError(null);
        setDownloadProgress(null);
        try {
            const res = await checkForDesktopUpdate();
            setUpdateResult(res);
            showToast(res.message, res.hasUpdate ? 'info' : 'success');
        } catch (error) {
            const msg = error instanceof Error ? error.message : String(error);
            setUpdateError(msg);
            logger.error('OTA check failed', error instanceof Error ? error : new Error(msg));
            showToast(msg, 'error');
        } finally {
            setIsCheckingUpdate(false);
        }
    };

    const handleInstallOtaUpdate = async () => {
        const pending = updateResult?.rawUpdate;
        if (!pending || isInstallingUpdate) return;
        setIsInstallingUpdate(true);
        setUpdateError(null);
        showToast(`Mengunduh pembaruan v${updateResult?.version}...`, 'info');
        try {
            await downloadAndInstallDesktopUpdate(pending, (progress) => {
                setDownloadProgress(progress);
            });
            showToast('Pembaruan terpasang! Aplikasi akan dimulai ulang...', 'success');
        } catch (error) {
            const msg = error instanceof Error ? error.message : String(error);
            setUpdateError(`Gagal memasang pembaruan: ${msg}`);
            logger.error('OTA install failed', error instanceof Error ? error : new Error(msg));
            showToast(`Gagal memasang pembaruan: ${msg}`, 'error');
            setIsInstallingUpdate(false);
        }
    };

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
            {/* Pembaruan Aplikasi Online (OTA Tauri v2) */}
            <div className="bg-[var(--color-bg-secondary)] border border-sky-500/30 p-6 rounded-2xl space-y-4">
                <div className="flex justify-between items-start gap-4 flex-wrap">
                    <div className="flex-1 min-w-[240px]">
                        <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-1 flex items-center gap-2">
                            <CloudDownload className="w-5 h-5 text-sky-400" />
                            Pembaruan Aplikasi Online (OTA)
                        </h3>
                        <p className="text-sm text-[var(--color-text-secondary)]">
                            Versi terpasang: <strong className="text-[var(--color-text-primary)]">v{appVersion}</strong> • Sumber manifest:{' '}
                            <code className="text-xs">algaffartv-ops/releases (desktop-latest.json)</code>
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={handleCheckOtaUpdate}
                            disabled={isCheckingUpdate || isInstallingUpdate || isBackingUp || isRestoring}
                            className="px-5 py-2.5 rounded-xl bg-sky-500 text-white font-bold shadow-lg shadow-sky-500/20 hover:bg-sky-600 transition-all flex items-center gap-2 disabled:opacity-50"
                        >
                            <RefreshCw className={`w-4 h-4 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
                            {isCheckingUpdate ? 'Memeriksa...' : 'Cek Pembaruan Online'}
                        </button>
                    </div>
                </div>

                {updateError && (
                    <div className="p-3.5 bg-red-500/10 border border-red-500/30 rounded-xl flex items-start gap-2.5 text-xs text-red-400">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{updateError}</span>
                    </div>
                )}

                {updateResult && !updateResult.hasUpdate && !updateError && (
                    <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center gap-2.5 text-xs text-emerald-300 font-medium">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{updateResult.message}</span>
                    </div>
                )}

                {updateResult?.hasUpdate && (
                    <div className="p-4 bg-sky-500/10 border border-sky-500/30 rounded-xl space-y-3">
                        <div className="flex justify-between items-center gap-3 flex-wrap">
                            <div>
                                <div className="text-sm font-bold text-sky-300">
                                    Versi Baru Tersedia: v{updateResult.version}
                                </div>
                                {updateResult.body && (
                                    <p className="text-xs text-[var(--color-text-secondary)] mt-1 whitespace-pre-line">
                                        {updateResult.body}
                                    </p>
                                )}
                            </div>
                            <button
                                onClick={handleInstallOtaUpdate}
                                disabled={isInstallingUpdate}
                                className="px-5 py-2.5 rounded-xl bg-emerald-500 text-white font-bold shadow-lg shadow-emerald-500/20 hover:bg-emerald-600 transition-all flex items-center gap-2 disabled:opacity-50"
                            >
                                {isInstallingUpdate ? (
                                    <RotateCcw className="w-4 h-4 animate-spin" />
                                ) : (
                                    <Download className="w-4 h-4" />
                                )}
                                {isInstallingUpdate ? 'Memasang...' : 'Unduh & Pasang Sekarang'}
                            </button>
                        </div>

                        {downloadProgress && (
                            <div className="space-y-1.5">
                                <div className="flex justify-between text-xs text-sky-300 font-medium">
                                    <span>
                                        {downloadProgress.stage === 'installing'
                                            ? 'Memasang pembaruan...'
                                            : downloadProgress.stage === 'relaunching'
                                            ? 'Memulai ulang aplikasi...'
                                            : `Mengunduh... ${(downloadProgress.downloadedBytes / (1024 * 1024)).toFixed(1)} MB${
                                                  downloadProgress.totalBytes > 0
                                                      ? ` / ${(downloadProgress.totalBytes / (1024 * 1024)).toFixed(1)} MB`
                                                      : ''
                                              }`}
                                    </span>
                                    <span>{downloadProgress.percent}%</span>
                                </div>
                                <div className="w-full h-2 bg-black/30 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-sky-400 transition-all duration-200"
                                        style={{ width: `${downloadProgress.percent}%` }}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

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
