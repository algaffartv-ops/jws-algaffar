import React, { useState, useEffect, useRef } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { Usb, HardDrive, RefreshCw, CheckSquare, Square, Download, X, AlertCircle, FileAudio, Check, FolderOpen } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { AssetCategory, clearCategoryCache, saveFileAsset } from '../../utils/assetManager';
import { moveFocus } from '../../utils/spatialNavigation';

interface UsbDeviceInfo {
    path: string;
    name: string;
}

interface UsbAudioItem {
    name: string;
    path: string;
    size: number;
}

interface UsbImportModalProps {
    isOpen: boolean;
    onClose: () => void;
    targetCategory: string; // 'custom', 'tartil', 'tarhim', 'adzan'
    targetPrayer?: string;   // 'fajr', 'dhuhr', etc. (if target is prayer audio)
    onSuccess: () => void;
}

const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const getParentFolderLabel = (fullPath: string): string => {
    const parts = fullPath.replace(/\\/g, '/').split('/').filter(Boolean);
    if (parts.length >= 2) {
        return parts[parts.length - 2];
    }
    return '';
};

export const UsbImportModal: React.FC<UsbImportModalProps> = ({
    isOpen,
    onClose,
    targetCategory,
    targetPrayer,
    onSuccess
}) => {
    const { showToast } = useToast();
    const [drives, setDrives] = useState<UsbDeviceInfo[]>([]);
    const [selectedDrive, setSelectedDrive] = useState<string | null>(null);
    const [scanning, setScanning] = useState(false);
    const [audioFiles, setAudioFiles] = useState<UsbAudioItem[]>([]);
    const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());
    const [importing, setImporting] = useState(false);
    const [importProgress, setImportProgress] = useState(0);
    const modalContainerRef = useRef<HTMLDivElement | null>(null);
    const fallbackFileInputRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
        if (isOpen) {
            loadDrives();
        } else {
            setAudioFiles([]);
            setSelectedPaths(new Set());
            setSelectedDrive(null);
            setImporting(false);
            setImportProgress(0);
        }
    }, [isOpen]);

    const handleModalKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'Escape' || e.key === 'Backspace') {
            const activeTag = document.activeElement?.tagName.toLowerCase();
            if (activeTag !== 'input' && activeTag !== 'textarea') {
                e.preventDefault();
                e.stopPropagation();
                if (!importing) onClose();
                return;
            }
        }

        const dirMap: Record<string, 'up' | 'down' | 'left' | 'right'> = {
            ArrowUp: 'up',
            ArrowDown: 'down',
            ArrowLeft: 'left',
            ArrowRight: 'right',
        };
        const direction = dirMap[e.key];
        if (!direction || !modalContainerRef.current) return;

        e.preventDefault();
        e.stopPropagation();

        moveFocus(direction, modalContainerRef.current);
    };

    const loadDrives = async () => {
        setScanning(true);
        try {
            const detected = await invoke<UsbDeviceInfo[]>('get_usb_drives');
            setDrives(detected);
            if (detected.length > 0) {
                const firstDrive = detected[0].path;
                setSelectedDrive(firstDrive);
                const found = await scanDrive(firstDrive);
                // Jika drive pertama kosong dan ada drive lain, pindai semua penyimpanan otomatis
                if (found.length === 0 && detected.length > 1 && firstDrive !== 'ALL') {
                    setSelectedDrive('ALL');
                    await scanDrive('ALL');
                }
            } else {
                setSelectedDrive('ALL');
                await scanDrive('ALL');
            }
        } catch (err) {
            console.error('Error getting storage drives:', err);
            showToast('Gagal mendeteksi penyimpanan', 'error');
        } finally {
            setScanning(false);
        }
    };

    const scanDrive = async (path: string): Promise<UsbAudioItem[]> => {
        setScanning(true);
        try {
            const files = await invoke<UsbAudioItem[]>('scan_usb_audio', { usbPath: path });
            setAudioFiles(files);
            if (targetPrayer && files.length > 0) {
                setSelectedPaths(new Set([files[0].path]));
            } else if (!targetPrayer) {
                setSelectedPaths(new Set(files.map(f => f.path)));
            } else {
                setSelectedPaths(new Set());
            }
            return files;
        } catch (err) {
            console.error('Error scanning audio:', err);
            setAudioFiles([]);
            return [];
        } finally {
            setScanning(false);
        }
    };

    const handleSystemFilePicker = async () => {
        try {
            const picked = await openDialog({
                multiple: !targetPrayer,
                title: 'Pilih File Audio'
            });

            if (!picked) return;
            const paths = Array.isArray(picked) ? picked : [picked];
            if (paths.length === 0) return;

            setImporting(true);
            setImportProgress(30);

            const count = await invoke<number>('import_usb_audio', {
                sourcePaths: paths,
                category: targetCategory,
                targetFilename: targetPrayer ? `${targetPrayer}.mp3` : null
            });

            clearCategoryCache('audio', targetCategory as AssetCategory);
            setImportProgress(100);
            showToast(`Berhasil mengimpor ${count} file audio!`, 'success');
            onSuccess();
            onClose();
        } catch (err) {
            console.warn('Native dialog fallback to HTML file input:', err);
            fallbackFileInputRef.current?.click();
        } finally {
            setImporting(false);
            setImportProgress(0);
        }
    };

    const handleFallbackInputFiles = async (fileList: FileList | null) => {
        if (!fileList || fileList.length === 0) return;
        const files = Array.from(fileList);

        setImporting(true);
        setImportProgress(5);
        let importedCount = 0;

        try {
            for (let i = 0; i < files.length; i++) {
                const file = files[i];
                if (file.size === 0) continue;

                const filename = targetPrayer
                    ? `${targetPrayer}.mp3`
                    : file.name.replace(/[^a-zA-Z0-9._-]/g, '_');

                await saveFileAsset(
                    'audio',
                    targetCategory as AssetCategory,
                    filename,
                    file,
                    (pct) => {
                        const overall = Math.round(((i + pct / 100) / files.length) * 100);
                        setImportProgress(Math.max(5, overall));
                    }
                );
                importedCount++;
                if (targetPrayer) break;
            }

            if (importedCount > 0) {
                clearCategoryCache('audio', targetCategory as AssetCategory);
                showToast(`Berhasil mengunggah ${importedCount} file audio!`, 'success');
                onSuccess();
                onClose();
            } else {
                showToast('File audio kosong atau tidak dapat dibaca.', 'error');
            }
        } catch (err) {
            showToast(`Gagal mengunggah audio: ${err instanceof Error ? err.message : String(err)}`, 'error');
        } finally {
            setImporting(false);
            setImportProgress(0);
        }
    };

    const toggleSelectAll = () => {
        if (selectedPaths.size === audioFiles.length) {
            setSelectedPaths(new Set());
        } else {
            setSelectedPaths(new Set(audioFiles.map(f => f.path)));
        }
    };

    const toggleSelectFile = (path: string) => {
        if (targetPrayer) {
            setSelectedPaths(new Set([path]));
            return;
        }
        setSelectedPaths(prev => {
            const next = new Set(prev);
            if (next.has(path)) {
                next.delete(path);
            } else {
                next.add(path);
            }
            return next;
        });
    };

    const handleImport = async () => {
        if (selectedPaths.size === 0) {
            showToast('Pilih minimal satu file audio untuk disimpan', 'warning');
            return;
        }

        setImporting(true);
        setImportProgress(25);

        try {
            const sourcePaths = Array.from(selectedPaths);
            setImportProgress(60);

            const count = await invoke<number>('import_usb_audio', {
                sourcePaths,
                category: targetCategory,
                targetFilename: targetPrayer ? `${targetPrayer}.mp3` : null
            });

            clearCategoryCache('audio', targetCategory as AssetCategory);
            setImportProgress(100);
            showToast(`Berhasil menyimpan ${count} file audio ke aplikasi!`, 'success');
            onSuccess();
            onClose();
        } catch (err) {
            console.error('Import failed:', err);
            showToast(`Gagal menyalin file: ${err}`, 'error');
        } finally {
            setImporting(false);
            setImportProgress(0);
        }
    };

    if (!isOpen) return null;

    return (
        <div
            ref={modalContainerRef}
            role="dialog"
            data-modal="true"
            onKeyDown={handleModalKeyDown}
            className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
        >
            <input
                ref={fallbackFileInputRef}
                type="file"
                multiple={!targetPrayer}
                className="hidden"
                onChange={async (e) => {
                    const files = e.target.files;
                    try {
                        await handleFallbackInputFiles(files);
                    } finally {
                        e.target.value = '';
                    }
                }}
            />

            <div className="bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-[var(--color-border)]">
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-[var(--color-accent)]/20 text-[var(--color-accent)] rounded-2xl">
                            <Usb className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="text-lg font-black text-[var(--color-text-primary)] uppercase tracking-tight">
                                Pilih Audio (Memori TV & Flashdisk USB)
                            </h3>
                            <p className="text-xs text-[var(--color-text-secondary)]">
                                {targetPrayer
                                    ? `Pilih 1 file audio untuk slot ${targetCategory.toUpperCase()} (${targetPrayer.toUpperCase()})`
                                    : 'Pilih file audio dari Memori Internal TV atau Flashdisk USB'}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        tabIndex={0}
                        onClick={onClose}
                        disabled={importing}
                        className="p-2 text-[var(--color-text-secondary)] hover:text-white rounded-xl hover:bg-white/10 focus:ring-2 focus:ring-[var(--color-accent)] outline-none transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 flex-1 overflow-y-auto space-y-5">
                    {/* Drives Selection / Scan Control */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--color-bg-primary)] p-4 rounded-2xl border border-[var(--color-border)]">
                        <div className="flex-1 min-w-0">
                            <label className="text-[10px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider block mb-2">
                                Sumber Penyimpanan:
                            </label>
                            {drives.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {drives.map(drive => {
                                        const isInternal = drive.path.includes('emulated') || drive.name.toLowerCase().includes('internal') || drive.name.toLowerCase().includes('folder');
                                        return (
                                            <button
                                                key={drive.path}
                                                type="button"
                                                tabIndex={0}
                                                onClick={() => {
                                                    setSelectedDrive(drive.path);
                                                    scanDrive(drive.path);
                                                }}
                                                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 focus:ring-2 focus:ring-amber-400 outline-none ${
                                                    selectedDrive === drive.path
                                                        ? 'bg-[var(--color-accent)] text-[var(--color-bg-secondary)] shadow-sm'
                                                        : 'bg-[var(--color-bg-secondary)] text-[var(--color-text-secondary)] hover:text-white'
                                                }`}
                                            >
                                                {isInternal ? <HardDrive className="w-3.5 h-3.5" /> : <Usb className="w-3.5 h-3.5" />}
                                                {drive.name}
                                            </button>
                                        );
                                    })}
                                </div>
                            ) : (
                                <p className="text-xs text-amber-400 flex items-center gap-1.5 font-semibold">
                                    <AlertCircle className="w-4 h-4 shrink-0" />
                                    Penyimpanan belum terdeteksi. Klik Pindai Ulang atau File Manager.
                                </p>
                            )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            <button
                                type="button"
                                tabIndex={0}
                                onClick={handleSystemFilePicker}
                                disabled={scanning || importing}
                                className="p-3 bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white rounded-xl border border-indigo-500/30 focus:ring-2 focus:ring-indigo-400 outline-none transition-all flex items-center gap-2 text-xs font-bold"
                                title="Buka File Manager Sistem"
                            >
                                <FolderOpen className="w-4 h-4" />
                                <span>File Manager</span>
                            </button>

                            <button
                                type="button"
                                tabIndex={0}
                                onClick={loadDrives}
                                disabled={scanning || importing}
                                className="p-3 bg-[var(--color-bg-secondary)] hover:bg-[var(--color-accent)] hover:text-[var(--color-bg-secondary)] text-[var(--color-text-secondary)] rounded-xl border border-[var(--color-border)] focus:ring-2 focus:ring-[var(--color-accent)] outline-none transition-all flex items-center gap-2 text-xs font-bold"
                                title="Pindai Ulang Penyimpanan"
                            >
                                <RefreshCw className={`w-4 h-4 ${scanning ? 'animate-spin' : ''}`} />
                                <span>Pindai Ulang</span>
                            </button>
                        </div>
                    </div>

                    {/* Progress Bar when importing */}
                    {importing && (
                        <div className="p-4 bg-[var(--color-accent)]/10 border border-[var(--color-accent)]/20 rounded-2xl space-y-2 animate-pulse">
                            <div className="flex justify-between text-xs font-black text-[var(--color-accent)] uppercase">
                                <span>Menyimpan file audio...</span>
                                <span>{importProgress}%</span>
                            </div>
                            <div className="w-full bg-black/40 rounded-full h-2.5 overflow-hidden">
                                <div
                                    className="bg-[var(--color-accent)] h-full transition-all duration-300"
                                    style={{ width: `${importProgress}%` }}
                                />
                            </div>
                        </div>
                    )}

                    {/* Audio Files List */}
                    {audioFiles.length > 0 ? (
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-[var(--color-text-secondary)]">
                                    Ditemukan {audioFiles.length} file audio (gunakan tombol Atas/Bawah & OK pada Remote):
                                </span>
                                {!targetPrayer && (
                                    <button
                                        type="button"
                                        tabIndex={0}
                                        onClick={toggleSelectAll}
                                        className="text-xs font-bold text-[var(--color-accent)] hover:underline focus:ring-2 focus:ring-[var(--color-accent)] rounded-lg px-2 py-1 outline-none flex items-center gap-1.5"
                                    >
                                        {selectedPaths.size === audioFiles.length ? (
                                            <>
                                                <CheckSquare className="w-4 h-4" /> Batal Pilih Semua
                                            </>
                                        ) : (
                                            <>
                                                <Square className="w-4 h-4" /> Pilih Semua ({audioFiles.length})
                                            </>
                                        )}
                                    </button>
                                )}
                            </div>

                            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                                {audioFiles.map((item) => {
                                    const isSelected = selectedPaths.has(item.path);
                                    const folderLabel = getParentFolderLabel(item.path);
                                    return (
                                        <button
                                            key={item.path}
                                            type="button"
                                            tabIndex={0}
                                            onClick={() => toggleSelectFile(item.path)}
                                            className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 outline-none focus:ring-2 focus:ring-amber-400 ${
                                                isSelected
                                                    ? 'bg-[var(--color-accent)]/15 border-[var(--color-accent)]'
                                                    : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] hover:border-[var(--color-accent)]/40'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className={`p-2 rounded-xl shrink-0 ${isSelected ? 'bg-[var(--color-accent)] text-[var(--color-bg-secondary)]' : 'bg-white/5 text-[var(--color-text-secondary)]'}`}>
                                                    <FileAudio className="w-4 h-4" />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-xs font-bold text-[var(--color-text-primary)] truncate" title={item.name}>
                                                        {item.name}
                                                    </p>
                                                    <p className="text-[10px] text-[var(--color-text-secondary)] truncate">
                                                        {formatFileSize(item.size)}
                                                        {folderLabel ? ` • Folder: ${folderLabel}` : ''}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="shrink-0">
                                                {isSelected ? (
                                                    <div className="w-5 h-5 rounded-lg bg-[var(--color-accent)] text-[var(--color-bg-secondary)] flex items-center justify-center">
                                                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                                                    </div>
                                                ) : (
                                                    <div className="w-5 h-5 rounded-lg border-2 border-[var(--color-border)]" />
                                                )}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    ) : (
                        <div className="text-center py-10 bg-[var(--color-bg-primary)] rounded-2xl border border-dashed border-[var(--color-border)] px-4">
                            <Usb className="w-12 h-12 text-[var(--color-text-secondary)] mx-auto mb-3 opacity-30" />
                            <p className="text-sm font-bold text-[var(--color-text-primary)]">
                                {scanning
                                    ? 'Sedang memindai penyimpanan...'
                                    : 'Tidak ditemukan file audio (.mp3, .wav, .m4a, .ogg)'}
                            </p>
                            <p className="text-xs text-[var(--color-text-secondary)] mt-1 max-w-md mx-auto">
                                Simpan file MP3 di dalam Flashdisk USB atau folder Download / Music di Memori Internal TV, lalu klik &quot;Pindai Ulang&quot; atau gunakan tombol &quot;File Manager&quot;.
                            </p>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-[var(--color-border)] flex items-center justify-between gap-3 bg-[var(--color-bg-secondary)]">
                    <button
                        type="button"
                        tabIndex={0}
                        onClick={onClose}
                        disabled={importing}
                        className="px-5 py-3 rounded-xl border border-[var(--color-border)] text-xs font-bold text-[var(--color-text-secondary)] hover:text-white focus:ring-2 focus:ring-[var(--color-accent)] outline-none transition-colors"
                    >
                        Tutup
                    </button>

                    <button
                        type="button"
                        tabIndex={0}
                        onClick={handleImport}
                        disabled={importing || selectedPaths.size === 0}
                        className="px-6 py-3 rounded-xl bg-[var(--color-accent)] text-[var(--color-bg-secondary)] font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg hover:brightness-110 active:scale-95 disabled:opacity-40 focus:ring-2 focus:ring-amber-300 outline-none transition-all cursor-pointer"
                    >
                        {importing ? (
                            <RefreshCw className="w-4 h-4 animate-spin" />
                        ) : (
                            <Download className="w-4 h-4" />
                        )}
                        {targetPrayer
                            ? `Gunakan File Ini (${selectedPaths.size})`
                            : `Salin ke Memori Internal (${selectedPaths.size})`}
                    </button>
                </div>
            </div>
        </div>
    );
};
