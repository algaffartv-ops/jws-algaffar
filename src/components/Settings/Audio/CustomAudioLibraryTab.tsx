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
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
            <div className="bg-[var(--color-bg-secondary)] rounded-[2.5rem] p-8 border border-[var(--color-border)] shadow-2xl h-full">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-8 mb-10">
                    <div className="flex items-center gap-5">
                        <div className="p-4 bg-indigo-500/20 rounded-[1.5rem] border border-indigo-500/10">
                            <FileAudio className="w-8 h-8 text-indigo-400" />
                        </div>
                        <div>
                            <h3 className="text-2xl font-black text-white tracking-tighter uppercase">Perpustakaan Audio</h3>
                            <p className="text-white/30 text-xs font-bold uppercase tracking-widest">
                                Manajemen aset MP3 pusat ({totalFilesCount} file)
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4 w-full xl:w-auto">
                        <div className="relative flex-grow min-w-[300px]">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                            <input
                                type="text"
                                placeholder="CARI FILE..."
                                value={searchQuery}
                                onChange={(e) => onSearchChange(e.target.value)}
                                className="w-full bg-white/5 border border-white/5 rounded-2xl pl-12 pr-4 py-4 text-xs font-black text-white outline-none focus:border-indigo-500/50 transition-all uppercase tracking-widest"
                            />
                        </div>
                        <button
                            type="button"
                            onClick={onRefresh}
                            className="p-4 bg-white/5 border border-white/5 hover:bg-white/10 text-white/60 hover:text-white rounded-2xl transition-all active:scale-95"
                            title="Refresh Library"
                        >
                            <RefreshCw className="w-5 h-5" />
                        </button>

                        <button
                            type="button"
                            onClick={onOpenUsb}
                            disabled={uploading}
                            className="flex items-center gap-3 px-6 py-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-2xl transition-all shadow-xl shadow-emerald-600/20 active:scale-95 translate-y-0 hover:-translate-y-1 cursor-pointer focus:ring-2 focus:ring-emerald-400 shrink-0"
                            title="Pindai dan salin file audio dari Memori Internal TV atau Flashdisk USB"
                        >
                            <Usb className="w-5 h-5" />
                            PINDAI MEMORI TV / USB
                        </button>

                        <div className="relative group/upload h-full">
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
                                className="flex items-center gap-4 px-8 py-4 bg-gradient-to-r from-indigo-500 to-blue-600 text-white font-black text-xs rounded-2xl transition-all shadow-xl shadow-indigo-500/20 active:scale-95 translate-y-0 hover:-translate-y-1 cursor-pointer focus:ring-2 focus:ring-indigo-400 shrink-0"
                            >
                                {uploading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
                                FILE MANAGER
                            </button>
                        </div>
                    </div>
                </div>

                {uploading && (
                    <div className="mb-10 p-8 bg-black/20 rounded-[2rem] border border-white/5 shadow-inner">
                        <div className="flex justify-between text-[10px] font-black text-indigo-400 mb-3 uppercase italic tracking-widest">
                            <span>PROSES TRANSFER ASSET...</span>
                            <span>{uploadProgress}%</span>
                        </div>
                        <div className="h-3 w-full bg-white/5 rounded-full overflow-hidden p-0.5 border border-white/5">
                            <div
                                className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 transition-all duration-300 rounded-full shadow-[0_0_15px_rgba(99,102,241,0.5)]"
                                style={{ width: `${uploadProgress}%` }}
                            />
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4 gap-6 pr-2">
                    {filteredFiles.length > 0 ? (
                        filteredFiles.map((file) => (
                            <div
                                key={file.name}
                                className="group/item bg-[var(--color-bg-primary)] border border-white/5 hover:border-indigo-500/40 rounded-[2rem] p-6 flex flex-col gap-6 transition-all duration-500 hover:shadow-3xl hover:shadow-indigo-500/5 hover:-translate-y-1"
                            >
                                <div className="flex justify-between items-start gap-4">
                                    <div className="w-14 h-14 bg-indigo-500/10 rounded-2xl flex items-center justify-center shrink-0 group-hover/item:scale-110 transition-transform">
                                        <Volume2 className="w-6 h-6 text-indigo-400" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-black text-sm text-white truncate uppercase tracking-tighter" title={file.name}>
                                            {file.name.replace(/_/g, ' ')}
                                        </p>
                                        <div className="flex items-center gap-2 mt-1">
                                            <div className="w-1.5 h-1.5 rounded-full bg-indigo-500/50" />
                                            <p className="text-[10px] font-bold text-white/20 font-mono tracking-widest uppercase">
                                                {file.duration}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => onDeleteFile(file.name)}
                                        className="p-3 rounded-2xl bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white transition-all opacity-100 xl:opacity-0 xl:group-hover/item:opacity-100"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                                <div className="flex gap-3">
                                    <button
                                        type="button"
                                        onClick={() => onTestPlay(file.name)}
                                        className={`flex-1 py-4 rounded-xl flex items-center justify-center gap-3 text-[10px] font-black tracking-[0.1em] transition-all duration-500 ${
                                            playingFile === file.name
                                                ? 'bg-rose-500 text-white shadow-xl shadow-rose-500/40'
                                                : 'bg-white/5 text-white/40 hover:text-white hover:bg-indigo-500/30'
                                        }`}
                                    >
                                        {playingFile === file.name ? (
                                            <Square className="w-4 h-4 fill-current" />
                                        ) : (
                                            <Play className="w-4 h-4 fill-current" />
                                        )}
                                        {playingFile === file.name ? 'STOP PREVIEW' : 'PRATINJAU AUDIO'}
                                    </button>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="col-span-full py-32 text-center bg-white/5 rounded-[3rem] border border-dashed border-white/10">
                            <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-8">
                                <FileAudio className="w-12 h-12 text-white/10" />
                            </div>
                            <h4 className="text-2xl font-black text-white uppercase tracking-tighter">Library Masih Kosong</h4>
                            <p className="text-white/20 text-xs mt-2 uppercase tracking-widest">
                                Silahkan unggah koleksi audio masjid Anda
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
