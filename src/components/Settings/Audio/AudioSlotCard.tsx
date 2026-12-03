import React, { useRef } from 'react';
import { Upload, Play, Square, Trash2, Check, AlertCircle, Usb, FolderOpen } from 'lucide-react';
import { AssetCategory } from '../../../utils/assetManager';
import { PrayerId } from '../../../types/appState';

export interface AudioSlotCardProps {
    typeId: AssetCategory;
    label: string;
    selectedPrayer: PrayerId | 'jumat';
    isAndroid: boolean;
    exists: boolean;
    duration?: string;
    uploading: boolean;
    uploadProgress: number;
    isPlaying: boolean;
    onUploadFile: (file: File) => Promise<void>;
    onPlay: () => void;
    onOpenUsb: () => void;
    onDelete: () => void;
}

export const AudioSlotCard: React.FC<AudioSlotCardProps> = ({
    typeId,
    label,
    selectedPrayer,
    isAndroid,
    exists,
    duration,
    uploading,
    uploadProgress,
    isPlaying,
    onUploadFile,
    onPlay,
    onOpenUsb,
    onDelete,
}) => {
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    return (
        <div
            data-audio-slot={typeId}
            className="bg-[var(--color-bg-secondary)] rounded-2xl p-6 border border-[var(--color-border)] flex flex-col gap-4 relative overflow-hidden group shadow-sm hover:shadow-md transition-shadow"
        >
            <div className="flex items-center justify-between">
                <h4 className="font-black text-lg text-[var(--color-text-primary)] capitalize tracking-tight">{label}</h4>
                {exists ? (
                    <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 uppercase">
                        <Check className="w-3 h-3" /> Ready
                    </span>
                ) : (
                    <span className="flex items-center gap-1 text-[10px] font-bold text-orange-500 bg-orange-500/10 px-2.5 py-1 rounded-full border border-orange-500/20 uppercase">
                        <AlertCircle className="w-3 h-3" /> Empty
                    </span>
                )}
            </div>

            <div className="relative">
                <input
                    ref={fileInputRef}
                    type="file"
                    accept={isAndroid ? undefined : 'audio/*,.mp3,.wav,.m4a,.ogg,.aac'}
                    className="hidden"
                    onChange={async (e) => {
                        const file = e.target.files?.[0];
                        try {
                            if (file) {
                                await onUploadFile(file);
                            }
                        } finally {
                            e.target.value = '';
                        }
                    }}
                />
                <button
                    type="button"
                    onClick={() => {
                        if (isAndroid) {
                            onOpenUsb();
                        } else {
                            fileInputRef.current?.click();
                        }
                    }}
                    disabled={uploading}
                    aria-label={`Upload audio ${label} untuk ${selectedPrayer}`}
                    className="w-full flex items-center justify-center h-32 bg-[var(--color-bg-primary)] rounded-xl border-2 border-dashed border-[var(--color-border)] hover:border-[var(--color-accent)]/60 focus:border-[var(--color-accent)] focus:ring-2 focus:ring-[var(--color-accent)]/30 transition-all relative overflow-hidden group/btn cursor-pointer"
                >
                    {uploading ? (
                        <div className="flex flex-col items-center gap-2 w-full px-4">
                            <div className="w-full bg-black/30 rounded-full h-2 overflow-hidden">
                                <div
                                    className="bg-[var(--color-accent)] h-full transition-all duration-300"
                                    style={{ width: `${uploadProgress || 20}%` }}
                                />
                            </div>
                            <div className="text-[10px] font-bold text-[var(--color-accent)] uppercase animate-pulse">
                                Mengunggah Audio ({uploadProgress || 0}%)...
                            </div>
                        </div>
                    ) : (
                        <div className="text-center w-full px-2 transition-transform group-hover/btn:scale-105">
                            {exists ? (
                                <>
                                    <Play className="w-8 h-8 text-[var(--color-accent)] mx-auto mb-2 opacity-60" />
                                    <p className="text-xs font-bold text-[var(--color-text-primary)] mb-1">
                                        Slot {selectedPrayer} Terisi
                                    </p>
                                    {duration && (
                                        <div className="text-[var(--color-accent)] font-black text-sm">{duration}</div>
                                    )}
                                    <p className="text-[9px] text-[var(--color-text-secondary)] mt-1">
                                        Klik untuk ganti file (Memori TV / USB)
                                    </p>
                                </>
                            ) : (
                                <>
                                    <Upload className="w-8 h-8 text-[var(--color-text-secondary)] mx-auto mb-2 opacity-40 group-hover/btn:text-[var(--color-accent)] group-hover/btn:opacity-100 transition-colors" />
                                    <p className="text-[10px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider group-hover/btn:text-[var(--color-text-primary)] transition-colors">
                                        {isAndroid ? 'Pilih Audio (Memori TV / USB)' : 'Klik untuk Upload Audio'}
                                    </p>
                                    <p className="text-[8px] text-[var(--color-text-secondary)] opacity-60 mt-0.5">
                                        MP3, WAV, M4A (Maks 100MB)
                                    </p>
                                </>
                            )}
                        </div>
                    )}
                </button>
            </div>

            <div className="flex gap-2">
                <button
                    type="button"
                    onClick={onPlay}
                    disabled={!exists}
                    className={`flex-1 py-3 rounded-xl flex items-center justify-center gap-2 font-bold transition-all shadow-sm ${
                        isPlaying
                            ? 'bg-rose-500 text-white shadow-rose-500/20'
                            : 'bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] hover:bg-[var(--color-accent)] hover:text-[var(--color-bg-secondary)] disabled:opacity-30'
                    }`}
                >
                    {isPlaying ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                    {isPlaying ? 'STOP' : 'PLAY'}
                </button>

                <button
                    type="button"
                    onClick={onOpenUsb}
                    title={`Pilih audio ${label} dari Memori Internal TV atau Flashdisk USB`}
                    className="p-3 rounded-xl bg-[var(--color-bg-primary)] text-emerald-400 hover:bg-emerald-500/10 border border-emerald-500/20 transition-colors"
                >
                    <Usb className="w-5 h-5" />
                </button>

                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    title={`Buka File Manager Sistem untuk ${label}`}
                    className="p-3 rounded-xl bg-[var(--color-bg-primary)] text-indigo-400 hover:bg-indigo-500/10 border border-indigo-500/20 transition-colors"
                >
                    <FolderOpen className="w-5 h-5" />
                </button>

                <button
                    type="button"
                    onClick={onDelete}
                    disabled={!exists}
                    className="p-3 rounded-xl bg-[var(--color-bg-primary)] text-rose-400 hover:bg-rose-500/10 disabled:opacity-30 transition-colors"
                >
                    <Trash2 className="w-5 h-5" />
                </button>
            </div>
        </div>
    );
};
