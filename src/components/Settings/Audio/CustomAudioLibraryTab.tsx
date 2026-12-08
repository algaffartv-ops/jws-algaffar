import React, { useRef } from 'react';
import { Volume2, Trash2, Upload, FileAudio, Play, Square, RefreshCw, Search, Usb } from 'lucide-react';

export interface CustomAudioFileItem {
    name: string;
    duration: string;
    seconds: number;
}

export interface CustomAudioLibraryTabProps {
    totalFilesCount: number;
    filteredFiles: CustomAudioFileItem[];
    searchQuery: string;
    onSearchChange: (q: string) => void;
    uploading: boolean;
    uploadProgress: number;
    playingFile: string | null;
    onRefresh: () => void;
    onOpenUsb: () => void;
    onUploadFiles: (files: File[]) => Promise<void>;
    onTestPlay: (name: string) => void;
    onDeleteFile: (name: string) => void;
}

export const CustomAudioLibraryTab: React.FC<CustomAudioLibraryTabProps> = ({
    totalFilesCount,
    filteredFiles,
    searchQuery,
    onSearchChange,
    uploading,
    uploadProgress,
    playingFile,
    onRefresh,
    onOpenUsb,
    onUploadFiles,
    onTestPlay,
    onDeleteFile,
}) => {
    const uploadInputRef = useRef<HTMLInputElement | null>(null);

    return (
        <div className="space-y-6">
            <div className="bg-[var(--color-bg-secondary)] rounded-xl p-6 border border-[var(--color-border)] shadow-sm">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-6">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-[var(--color-accent)]/20 rounded-lg">
                            <FileAudio className="w-5 h-5 text-[var(--color-accent)]" />
                        </div>
                        <div>
                            <h4 className="font-bold text-[var(--color-text-primary)]">Perpustakaan Audio</h4>
                            <p className="text-xs text-[var(--color-text-secondary)]">
                                Daftar file audio kustom ({totalFilesCount} file)
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 w-full xl:w-auto">
                        <div className="relative flex-grow min-w-[220px]">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-secondary)]" />
                            <input
                                type="text"
                                placeholder="Cari file audio..."
                                value={searchQuery}
                                onChange={(e) => onSearchChange(e.target.value)}
                                className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg pl-10 pr-3 py-2 text-xs text-[var(--color-text-primary)] outline-none focus:border-[var(--color-accent)] transition-all"
                            />
                        </div>
                        <button
                            type="button"
                            onClick={onRefresh}
                            className="p-2.5 bg-[var(--color-bg-primary)] border border-[var(--color-border)] hover:border-[var(--color-accent)]/50 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] rounded-lg transition-all"
                            title="Refresh Library"
                        >
                            <RefreshCw className="w-4 h-4" />
                        </button>

                        <button
                            type="button"
                            onClick={onOpenUsb}
                            disabled={uploading}
                            className="flex items-center gap-2 px-4 py-2 bg-[var(--color-bg-primary)] border border-[var(--color-border)] hover:border-[var(--color-accent)] text-[var(--color-text-primary)] font-semibold text-xs rounded-lg transition-all shrink-0"
                            title="Pindai dan salin file audio dari USB"
                        >
                            <Usb className="w-4 h-4 text-[var(--color-accent)]" />
                            Pindai USB
                        </button>

                        <div className="relative">
                            <input
                                ref={uploadInputRef}
                                type="file"
                                multiple
                                className="hidden"
                                onChange={async (e) => {
                                    const files = e.target.files ? Array.from(e.target.files) : [];
                                    try {
                                        if (files.length > 0) {
                                            await onUploadFiles(files);
                                        }
                                    } finally {
                                        e.target.value = '';
                                    }
                                }}
                                disabled={uploading}
                            />
                            <button
                                type="button"
                                onClick={() => uploadInputRef.current?.click()}
                                disabled={uploading}
                                className="flex items-center gap-2 px-4 py-2 bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-bg-secondary)] font-bold text-xs rounded-lg transition-all shadow-sm shrink-0"
                            >
                                {uploading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                                Unggah Audio
                            </button>
                        </div>
                    </div>
                </div>

                {uploading && (
                    <div className="mb-6 p-4 bg-[var(--color-bg-primary)] rounded-xl border border-[var(--color-border)]">
                        <div className="flex justify-between text-xs font-bold text-[var(--color-accent)] mb-2">
                            <span>Mengunggah file audio...</span>
                            <span>{uploadProgress}%</span>
                        </div>
                        <div className="h-2 w-full bg-[var(--color-bg-secondary)] rounded-full overflow-hidden">
                            <div
                                className="h-full bg-[var(--color-accent)] transition-all duration-300 rounded-full"
                                style={{ width: `${uploadProgress}%` }}
                            />
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredFiles.length > 0 ? (
                        filteredFiles.map((file) => (
                            <div
                                key={file.name}
                                className="group/item bg-[var(--color-bg-primary)] border border-[var(--color-border)] hover:border-[var(--color-accent)]/50 rounded-xl p-4 flex flex-col gap-3 transition-all"
                            >
                                <div className="flex justify-between items-start gap-3">
                                    <div className="p-2.5 bg-[var(--color-accent)]/15 rounded-lg shrink-0">
                                        <Volume2 className="w-5 h-5 text-[var(--color-accent)]" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-bold text-sm text-[var(--color-text-primary)] truncate" title={file.name}>
                                            {file.name.replace(/_/g, ' ')}
                                        </p>
                                        <p className="text-xs text-[var(--color-text-secondary)] font-mono mt-0.5">
                                            {file.duration}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => onDeleteFile(file.name)}
                                        className="p-2 rounded-lg bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white transition-all"
                                        title="Hapus Audio"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => onTestPlay(file.name)}
                                    className={`w-full py-2 rounded-lg flex items-center justify-center gap-2 text-xs font-bold transition-all ${
                                        playingFile === file.name
                                            ? 'bg-rose-500 text-white'
                                            : 'bg-[var(--color-bg-secondary)] border border-[var(--color-border)] text-[var(--color-text-primary)] hover:border-[var(--color-accent)]'
                                    }`}
                                >
                                    {playingFile === file.name ? (
                                        <Square className="w-3.5 h-3.5 fill-current" />
                                    ) : (
                                        <Play className="w-3.5 h-3.5 fill-current" />
                                    )}
                                    {playingFile === file.name ? 'Stop Preview' : 'Pratinjau Audio'}
                                </button>
                            </div>
                        ))
                    ) : (
                        <div className="col-span-full py-12 text-center bg-[var(--color-bg-primary)]/50 rounded-xl border border-dashed border-[var(--color-border)]">
                            <div className="w-14 h-14 bg-[var(--color-bg-secondary)] rounded-full flex items-center justify-center mx-auto mb-3 border border-[var(--color-border)]">
                                <FileAudio className="w-7 h-7 text-[var(--color-text-secondary)]" />
                            </div>
                            <h4 className="text-sm font-bold text-[var(--color-text-primary)]">Library Audio Masih Kosong</h4>
                            <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                                Klik <strong>Unggah Audio</strong> atau <strong>Pindai USB</strong> untuk menambahkan file MP3.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
