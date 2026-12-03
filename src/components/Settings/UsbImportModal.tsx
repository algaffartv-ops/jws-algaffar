import React, { useState, useEffect, useRef } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { Usb, RefreshCw, Download, X } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { AssetCategory, clearCategoryCache, saveFileAsset } from '../../utils/assetManager';
import { moveFocus } from '../../utils/spatialNavigation';
import {
    UsbDeviceInfo,
    UsbAudioItem,
    UsbDriveSelectorBar,
    UsbAudioFileList,
} from './Audio/UsbFileList';

interface UsbImportModalProps {
    isOpen: boolean;
    onClose: () => void;
    targetCategory: string;
    targetPrayer?: string;
    onSuccess: () => void;
}

export const UsbImportModal: React.FC<UsbImportModalProps> = ({
    isOpen,
    onClose,
    targetCategory,
    targetPrayer,
    onSuccess,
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

    const scanDrive = async (path: string): Promise<UsbAudioItem[]> => {
        setScanning(true);
        try {
            const files = await invoke<UsbAudioItem[]>('scan_usb_audio', { usbPath: path });
            setAudioFiles(files);
            if (targetPrayer && files.length > 0) {
                setSelectedPaths(new Set([files[0].path]));
            } else if (!targetPrayer) {
                setSelectedPaths(new Set(files.map((f) => f.path)));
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

    const loadDrives = async () => {
        setScanning(true);
        try {
            const detected = await invoke<UsbDeviceInfo[]>('get_usb_drives');
            setDrives(detected);
            if (detected.length > 0) {
                const firstDrive = detected[0].path;
                setSelectedDrive(firstDrive);
                const found = await scanDrive(firstDrive);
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

    const handleSystemFilePicker = async () => {
        try {
            const picked = await openDialog({
                multiple: !targetPrayer,
                title: 'Pilih File Audio',
            });

            if (!picked) return;
            const paths = Array.isArray(picked) ? picked : [picked];
            if (paths.length === 0) return;

            setImporting(true);
            setImportProgress(30);

            const count = await invoke<number>('import_usb_audio', {
                sourcePaths: paths,
                category: targetCategory,
                targetFilename: targetPrayer ? `${targetPrayer}.mp3` : null,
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

                const filename = targetPrayer ? `${targetPrayer}.mp3` : file.name.replace(/[^a-zA-Z0-9._-]/g, '_');

                await saveFileAsset('audio', targetCategory as AssetCategory, filename, file, (pct) => {
                    const overall = Math.round(((i + pct / 100) / files.length) * 100);
                    setImportProgress(Math.max(5, overall));
                });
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
            setSelectedPaths(new Set(audioFiles.map((f) => f.path)));
        }
    };

    const toggleSelectFile = (path: string) => {
        if (targetPrayer) {
            setSelectedPaths(new Set([path]));
            return;
        }
        setSelectedPaths((prev) => {
            const next = new Set(prev);
            if (next.has(path)) next.delete(path);
            else next.add(path);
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
                targetFilename: targetPrayer ? `${targetPrayer}.mp3` : null,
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
            aria-modal="true"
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
                <div className="flex items-center justify-between p-6 border-b border-[var(--color-border)]">
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-[var(--color-accent)]/20 text-[var(--color-accent)] rounded-2xl">
                            <Usb className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="text-lg font-black text-[var(--color-text-primary)] uppercase tracking-tight">
                                Pilih Audio (Memori TV &amp; Flashdisk USB)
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

                <div className="p-6 flex-1 overflow-y-auto space-y-5">
                    <UsbDriveSelectorBar
                        drives={drives}
                        selectedDrive={selectedDrive}
                        scanning={scanning}
                        importing={importing}
                        onSelectDrive={(path) => {
                            setSelectedDrive(path);
                            scanDrive(path);
                        }}
                        onOpenFilePicker={handleSystemFilePicker}
                        onRescan={loadDrives}
                    />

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

                    <UsbAudioFileList
                        audioFiles={audioFiles}
                        selectedPaths={selectedPaths}
                        singleSelection={Boolean(targetPrayer)}
                        scanning={scanning}
                        onToggleSelectAll={toggleSelectAll}
                        onToggleFile={toggleSelectFile}
                    />
                </div>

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
                        {importing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                        {targetPrayer
                            ? `Gunakan File Ini (${selectedPaths.size})`
                            : `Salin ke Memori Internal (${selectedPaths.size})`}
                    </button>
                </div>
            </div>
        </div>
    );
};
