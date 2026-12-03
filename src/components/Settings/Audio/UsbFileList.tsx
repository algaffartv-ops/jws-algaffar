import React from 'react';
import {
    Usb,
    HardDrive,
    RefreshCw,
    CheckSquare,
    Square,
    AlertCircle,
    FileAudio,
    Check,
    FolderOpen,
} from 'lucide-react';

export interface UsbDeviceInfo {
    path: string;
    name: string;
}

export interface UsbAudioItem {
    name: string;
    path: string;
    size: number;
}

const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const getParentFolderLabel = (fullPath: string): string => {
    const parts = fullPath.replace(/\\/g, '/').split('/').filter(Boolean);
    return parts.length >= 2 ? parts[parts.length - 2] : '';
};

export interface UsbDriveSelectorBarProps {
    drives: UsbDeviceInfo[];
    selectedDrive: string | null;
    scanning: boolean;
    importing: boolean;
    onSelectDrive: (path: string) => void;
    onOpenFilePicker: () => void;
    onRescan: () => void;
}

export const UsbDriveSelectorBar: React.FC<UsbDriveSelectorBarProps> = ({
    drives,
    selectedDrive,
    scanning,
    importing,
    onSelectDrive,
    onOpenFilePicker,
    onRescan,
}) => (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--color-bg-primary)] p-4 rounded-2xl border border-[var(--color-border)]">
        <div className="flex-1 min-w-0">
            <label className="text-[10px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider block mb-2">
                Sumber Penyimpanan:
            </label>
            {drives.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                    {drives.map((drive) => {
                        const isInternal =
                            drive.path.includes('emulated') ||
                            drive.name.toLowerCase().includes('internal') ||
                            drive.name.toLowerCase().includes('folder');
                        return (
                            <button
                                key={drive.path}
                                type="button"
                                tabIndex={0}
                                onClick={() => onSelectDrive(drive.path)}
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
                onClick={onOpenFilePicker}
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
                onClick={onRescan}
                disabled={scanning || importing}
                className="p-3 bg-[var(--color-bg-secondary)] hover:bg-[var(--color-accent)] hover:text-[var(--color-bg-secondary)] text-[var(--color-text-secondary)] rounded-xl border border-[var(--color-border)] focus:ring-2 focus:ring-[var(--color-accent)] outline-none transition-all flex items-center gap-2 text-xs font-bold"
                title="Pindai Ulang Penyimpanan"
            >
                <RefreshCw className={`w-4 h-4 ${scanning ? 'animate-spin' : ''}`} />
                <span>Pindai Ulang</span>
            </button>
        </div>
    </div>
);

export interface UsbAudioFileListProps {
    audioFiles: UsbAudioItem[];
    selectedPaths: Set<string>;
    singleSelection: boolean;
    scanning: boolean;
    onToggleSelectAll: () => void;
    onToggleFile: (path: string) => void;
}

export const UsbAudioFileList: React.FC<UsbAudioFileListProps> = ({
    audioFiles,
    selectedPaths,
    singleSelection,
    scanning,
    onToggleSelectAll,
    onToggleFile,
}) => {
    if (audioFiles.length === 0) {
        return (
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
        );
    }

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--color-text-secondary)]">
                    Ditemukan {audioFiles.length} file audio (gunakan tombol Atas/Bawah &amp; OK pada Remote):
                </span>
                {!singleSelection && (
                    <button
                        type="button"
                        tabIndex={0}
                        onClick={onToggleSelectAll}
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
                            onClick={() => onToggleFile(item.path)}
                            className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 outline-none focus:ring-2 focus:ring-amber-400 ${
                                isSelected
                                    ? 'bg-[var(--color-accent)]/15 border-[var(--color-accent)]'
                                    : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] hover:border-[var(--color-accent)]/40'
                            }`}
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <div
                                    className={`p-2 rounded-xl shrink-0 ${
                                        isSelected
                                            ? 'bg-[var(--color-accent)] text-[var(--color-bg-secondary)]'
                                            : 'bg-white/5 text-[var(--color-text-secondary)]'
                                    }`}
                                >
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
    );
};
