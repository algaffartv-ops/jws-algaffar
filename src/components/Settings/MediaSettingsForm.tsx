import React, { useRef, useState, useMemo, useEffect } from 'react';
import {
    Image as ImageIcon, Video, Upload, Trash2, Loader2, BookOpen, Clock, Moon,
    Plus, ChevronLeft, ChevronRight, Sparkles, CheckCircle2
} from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import { useToast } from '../../contexts/ToastContext';
import { convertFileSrc } from '@tauri-apps/api/core';
import { appDataDir, join } from '@tauri-apps/api/path';
import { saveFileAsset, deleteAsset, getAssetFileUrl, loadFallbackBlobUrl, validateMediaFile, getVideoDuration } from '../../utils/assetManager';

// ==================== COMPACT STEPPER ====================

interface CompactStepperProps {
    value: number;
    onChange: (val: number) => void;
    min?: number;
    max?: number;
    step?: number;
    unit?: string;
    label?: string;
    icon?: React.ReactNode;
}

const CompactStepper = ({
    value,
    onChange,
    min = 1,
    max = 999,
    step = 1,
    unit = 'detik',
    label,
    icon
}: CompactStepperProps) => {
    const [localVal, setLocalVal] = useState<string | number>(value);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        setLocalVal(value);
    }, [value]);

    useEffect(() => {
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, []);

    const handleStep = (delta: number) => {
        const current = typeof localVal === 'number' ? localVal : parseInt(String(localVal)) || 0;
        let next = current + delta;
        if (min !== undefined && next < min) next = min;
        if (max !== undefined && next > max) next = max;
        setLocalVal(next);
        if (timerRef.current) clearTimeout(timerRef.current);
        onChange(next);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const raw = e.target.value;
        setLocalVal(raw);

        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
            const parsed = parseInt(raw);
            if (!isNaN(parsed)) {
                let clamped = parsed;
                if (min !== undefined && clamped < min) clamped = min;
                if (max !== undefined && clamped > max) clamped = max;
                onChange(clamped);
            }
        }, 400);
    };

    const numVal = typeof localVal === 'number' ? localVal : parseInt(String(localVal)) || 0;

    return (
        <div className="inline-flex items-center gap-2 bg-[var(--color-bg-primary)] px-3 py-1.5 rounded-xl border border-[var(--color-border)] shadow-sm shrink-0">
            {icon}
            {label && (
                <span className="text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider whitespace-nowrap">
                    {label}:
                </span>
            )}
            <div className="flex items-center gap-1 bg-[var(--color-bg-secondary)] rounded-lg p-0.5 border border-[var(--color-border)]">
                <button
                    type="button"
                    onClick={() => handleStep(-step)}
                    disabled={min !== undefined && numVal <= min}
                    className="w-7 h-7 rounded-md bg-[var(--color-bg-primary)] hover:bg-[var(--color-accent)] hover:text-white text-[var(--color-text-primary)] flex items-center justify-center font-bold text-sm transition-all disabled:opacity-20 disabled:cursor-not-allowed active:scale-95 border border-[var(--color-border)] select-none shrink-0"
                    title="Kurangi"
                >
                    -
                </button>
                <input
                    type="number"
                    value={localVal}
                    onChange={handleInputChange}
                    className="w-12 text-center font-mono font-black text-sm text-[var(--color-text-primary)] bg-transparent outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <button
                    type="button"
                    onClick={() => handleStep(step)}
                    disabled={max !== undefined && numVal >= max}
                    className="w-7 h-7 rounded-md bg-[var(--color-bg-primary)] hover:bg-[var(--color-accent)] hover:text-white text-[var(--color-text-primary)] flex items-center justify-center font-bold text-sm transition-all disabled:opacity-20 disabled:cursor-not-allowed active:scale-95 border border-[var(--color-border)] select-none shrink-0"
                    title="Tambah"
                >
                    +
                </button>
            </div>
            {unit && (
                <span className="text-xs font-bold text-[var(--color-text-secondary)] whitespace-nowrap pl-0.5 select-none">
                    {unit}
                </span>
            )}
        </div>
    );
};

// ==================== IMAGE CARD (SINGLE) ====================

interface ImageCardProps {
    title: string;
    description: string;
    image?: string;
    onUpload: (file: File) => void;
    onRemove: () => void;
    isSaving: boolean;
    badge?: React.ReactNode;
}

const ImageCard = ({ title, description, image, onUpload, onRemove, isSaving, badge }: ImageCardProps) => {
    const inputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            onUpload(file);
            e.target.value = '';
        }
    };

    // Resolve relative jws-assets/... paths to playable asset:// URLs for thumbnails
    const [resolvedImgSrc, setResolvedImgSrc] = useState<string | undefined>(image);
    useEffect(() => {
        let active = true;
        if (!image) {
            setResolvedImgSrc(undefined);
            return;
        }
        if (
            image.startsWith('data:') ||
            image.startsWith('http://') ||
            image.startsWith('https://') ||
            image.startsWith('asset:') ||
            image.startsWith('blob:')
        ) {
            setResolvedImgSrc(image);
            return;
        }
        (async () => {
            try {
                const base = await appDataDir();
                const full = await join(base, image);
                if (active) setResolvedImgSrc(convertFileSrc(full));
            } catch {
                if (active) setResolvedImgSrc(image);
            }
        })();
        return () => { active = false; };
    }, [image]);

    return (
        <div className="bg-[var(--color-bg-secondary)] rounded-2xl p-6 border border-[var(--color-border)] shadow-sm hover:border-[var(--color-border-hover)] transition-all">
            <div className="flex flex-col sm:flex-row items-start gap-6">
                {/* Preview */}
                <div className="w-full sm:w-48 h-28 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-xl flex items-center justify-center overflow-hidden relative group shrink-0 shadow-inner">
                    {resolvedImgSrc ? (
                        <img
                            src={resolvedImgSrc}
                            alt={`${title} Preview`}
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        <div className="flex flex-col items-center gap-2 text-[var(--color-text-secondary)] opacity-50">
                            <ImageIcon className="w-8 h-8" />
                            <span className="text-[10px] font-bold uppercase tracking-widest">No Image</span>
                        </div>
                    )}

                    {/* Hover overlay */}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                        <button
                            onClick={() => inputRef.current?.click()}
                            className="p-2.5 bg-white/20 hover:bg-white/40 rounded-full text-white transition-colors"
                            title="Upload Gambar"
                        >
                            <Upload className="w-5 h-5" />
                        </button>
                        {image && (
                            <button
                                onClick={onRemove}
                                className="p-2.5 bg-red-500/60 hover:bg-red-500/90 rounded-full text-white transition-colors"
                                title="Hapus Gambar"
                            >
                                <Trash2 className="w-5 h-5" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Info */}
                <div className="flex-1 w-full space-y-2">
                    <div className="flex items-center justify-between gap-2">
                        <h4 className="font-bold text-lg text-[var(--color-text-primary)]">
                            {title}
                        </h4>
                        {badge}
                    </div>
                    <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                        {description}
                    </p>
                    <input
                        type="file"
                        ref={inputRef}
                        className="hidden"
                        accept="image/*"
                        onChange={handleFileChange}
                    />
                    <div className="flex gap-2 pt-2">
                        <button
                            onClick={() => inputRef.current?.click()}
                            disabled={isSaving}
                            className="px-4 py-2 bg-[var(--color-accent)] hover:bg-[var(--color-accent)]/80 text-[var(--color-accent-content)] rounded-xl text-sm font-semibold transition-colors inline-flex items-center gap-2 disabled:opacity-50 shadow-sm"
                        >
                            <Upload className="w-4 h-4" />
                            {image ? 'Ganti Gambar' : 'Upload'}
                        </button>
                        {image && (
                            <button
                                onClick={onRemove}
                                disabled={isSaving}
                                className="px-4 py-2 bg-red-500/15 hover:bg-red-500/25 text-red-400 rounded-xl text-sm font-semibold transition-colors inline-flex items-center gap-2 disabled:opacity-50"
                            >
                                <Trash2 className="w-4 h-4" />
                                Hapus
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

// ==================== MULTI-IMAGE SLIDE MANAGER ====================

interface MultiImageSlideManagerProps {
    title: string;
    description: string;
    images: string[];
    interval: number;
    onAddImage: (file: File) => void;
    onRemoveImage: (index: number) => void;
    onReorderImage: (index: number, direction: 'up' | 'down') => void;
    onUpdateInterval: (interval: number) => void;
    isSaving: boolean;
}

const MultiImageSlideManager = ({
    title,
    description,
    images,
    interval,
    onAddImage,
    onRemoveImage,
    onReorderImage,
    onUpdateInterval,
    isSaving
}: MultiImageSlideManagerProps) => {
    const inputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            onAddImage(file);
            e.target.value = '';
        }
    };

    return (
        <div className="bg-[var(--color-bg-secondary)] rounded-2xl p-6 border border-[var(--color-border)] shadow-sm space-y-6">
            {/* Header with Title & Interval Control */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
                <div className="space-y-1">
                    <div className="flex items-center gap-3">
                        <h4 className="font-black text-xl text-[var(--color-text-primary)]">
                            {title}
                        </h4>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                            {images.length} Slide
                        </span>
                    </div>
                    <p className="text-sm text-[var(--color-text-secondary)]">
                        {description}
                    </p>
                </div>

                {/* Interval Input */}
                <CompactStepper
                    icon={<Clock className="w-4 h-4 text-[var(--color-accent)] shrink-0" />}
                    label="Interval Slide"
                    value={interval || 12}
                    onChange={onUpdateInterval}
                    min={3}
                    max={120}
                    step={1}
                    unit="detik"
                />
            </div>

            {/* Slide Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {images.map((img, index) => (
                    <div
                        key={index}
                        className="group relative bg-[var(--color-bg-primary)] rounded-xl border border-[var(--color-border)] overflow-hidden shadow-sm hover:border-[var(--color-accent)] transition-all flex flex-col"
                    >
                        {/* Slide Image Preview */}
                        <div className="relative aspect-video w-full overflow-hidden bg-black/40">
                            <img
                                src={img}
                                alt={`Slide ${index + 1}`}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            {/* Slide Number Badge */}
                            <div className="absolute top-2 left-2 px-2.5 py-0.5 rounded-md bg-black/70 backdrop-blur-md text-white text-[11px] font-black tracking-wider uppercase border border-white/20">
                                Slide #{index + 1}
                            </div>
                        </div>

                        {/* Controls */}
                        <div className="p-3 flex items-center justify-between bg-[var(--color-bg-secondary)] border-t border-[var(--color-border)]">
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => onReorderImage(index, 'up')}
                                    disabled={index === 0 || isSaving}
                                    className="p-1.5 rounded-lg bg-[var(--color-bg-primary)] hover:bg-[var(--color-border)] text-[var(--color-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                    title="Pindah ke kiri/sebelumnya"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => onReorderImage(index, 'down')}
                                    disabled={index === images.length - 1 || isSaving}
                                    className="p-1.5 rounded-lg bg-[var(--color-bg-primary)] hover:bg-[var(--color-border)] text-[var(--color-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                    title="Pindah ke kanan/selanjutnya"
                                >
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>

                            <button
                                onClick={() => onRemoveImage(index)}
                                disabled={isSaving}
                                className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-400 disabled:opacity-40 transition-colors"
                                title="Hapus slide ini"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                ))}

                {/* Add Slide Card */}
                <div
                    onClick={() => inputRef.current?.click()}
                    className="border-2 border-dashed border-[var(--color-border)] hover:border-[var(--color-accent)] hover:bg-[var(--color-accent)]/5 rounded-xl aspect-video flex flex-col items-center justify-center gap-2 cursor-pointer transition-all text-[var(--color-text-secondary)] hover:text-[var(--color-accent)] group p-4 min-h-[140px]"
                >
                    <div className="p-3 rounded-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] group-hover:scale-110 transition-transform">
                        <Plus className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold tracking-wider uppercase text-center">
                        + Tambah Slide
                    </span>
                    <span className="text-[10px] text-[var(--color-text-secondary)] text-center opacity-75">
                        Format 16:9 (Maks. 3MB)
                    </span>
                    <input
                        type="file"
                        ref={inputRef}
                        className="hidden"
                        accept="image/*"
                        onChange={handleFileChange}
                    />
                </div>
            </div>
        </div>
    );
};

// ==================== VIDEO MEDIA MANAGER ====================

interface VideoMediaManagerProps {
    title: string;
    description: string;
    category: 'tartil' | 'tarhim';
    currentVideo?: string;
    onVideoSaved: (filename: string) => void;
    onVideoRemoved: () => void;
    isSaving: boolean;
}

const VideoMediaManager = ({
    title,
    description,
    category,
    currentVideo,
    onVideoSaved,
    onVideoRemoved,
    isSaving
}: VideoMediaManagerProps) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const { showToast } = useToast();
    const [uploadProgress, setUploadProgress] = useState<number | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [isFallback, setIsFallback] = useState(false);
    const [durationSec, setDurationSec] = useState<number | null>(null);

    useEffect(() => {
        let isMounted = true;
        const load = async () => {
            if (!currentVideo) {
                setPreviewUrl(null);
                setDurationSec(null);
                return;
            }
            if (currentVideo.startsWith('http') || currentVideo.startsWith('blob:') || currentVideo.startsWith('asset:')) {
                setPreviewUrl(currentVideo);
                return;
            }
            try {
                const url = await getAssetFileUrl('video', category, currentVideo);
                if (isMounted) {
                    setPreviewUrl(url);
                    setIsFallback(false);
                }
                const sec = await getVideoDuration(category, currentVideo);
                if (isMounted && sec > 0) {
                    setDurationSec(sec);
                }
            } catch (err) {
                console.error(`Failed to load ${category} video preview:`, err);
            }
        };
        load();
        return () => { isMounted = false; };
    }, [currentVideo, category]);

    useEffect(() => {
        const curr = previewUrl;
        return () => {
            if (curr?.startsWith('blob:')) {
                URL.revokeObjectURL(curr);
            }
        };
    }, [previewUrl]);

    const handleLoadError = async () => {
        if (isFallback || !currentVideo) return;
        setIsFallback(true);
        const blobUrl = await loadFallbackBlobUrl('video', category, currentVideo);
        if (blobUrl) {
            setPreviewUrl(blobUrl);
        }
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Reset input immediately so same file can be reselected if needed
        e.target.value = '';

        const validation = await validateMediaFile(file, 'video');
        if (validation.status === 'error') {
            showToast(validation.message || 'File video tidak valid', 'error');
            return;
        }

        try {
            setUploadProgress(0);
            const safeName = `${category}_video_${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
            await saveFileAsset('video', category, safeName, file, (progress) => {
                setUploadProgress(progress);
            });

            // Cleanup previous video from disk if any
            if (currentVideo && currentVideo !== safeName && !currentVideo.startsWith('http') && !currentVideo.startsWith('blob:')) {
                await deleteAsset('video', category, currentVideo).catch(() => {});
            }

            onVideoSaved(safeName);
            showToast('Video tilawah berhasil diunggah!', 'success');
        } catch (err) {
            console.error('Error saving video:', err);
            showToast('Gagal mengunggah video: ' + (err instanceof Error ? err.message : String(err)), 'error');
        } finally {
            setUploadProgress(null);
        }
    };

    const handleRemoveVideo = async () => {
        if (!confirm('Hapus video tilawah ini?')) return;
        try {
            if (currentVideo && !currentVideo.startsWith('http') && !currentVideo.startsWith('blob:')) {
                await deleteAsset('video', category, currentVideo).catch(() => {});
            }
            onVideoRemoved();
            showToast('Video tilawah berhasil dihapus.', 'info');
        } catch (err) {
            console.error('Error removing video:', err);
            showToast('Gagal menghapus video.', 'error');
        }
    };

    return (
        <div className="bg-[var(--color-bg-secondary)] rounded-2xl p-6 border border-[var(--color-border)] shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
                <div>
                    <h4 className="font-bold text-lg text-[var(--color-text-primary)] flex items-center gap-2">
                        <Video className="w-5 h-5 text-[var(--color-accent)]" />
                        {title}
                    </h4>
                    <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">
                        {description}
                    </p>
                </div>
            </div>

            <input
                type="file"
                ref={inputRef}
                className="hidden"
                accept="video/mp4,video/webm,video/mkv,video/*"
                onChange={handleFileChange}
            />

            {uploadProgress !== null ? (
                <div className="p-8 border-2 border-dashed border-[var(--color-accent)]/50 rounded-2xl bg-[var(--color-accent)]/5 flex flex-col items-center justify-center gap-4 text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-[var(--color-accent)]" />
                    <div className="w-full max-w-xs bg-[var(--color-bg-primary)] rounded-full h-3 overflow-hidden border border-[var(--color-border)]">
                        <div
                            className="bg-[var(--color-accent)] h-full transition-all duration-300 rounded-full"
                            style={{ width: `${uploadProgress}%` }}
                        />
                    </div>
                    <span className="text-sm font-bold text-[var(--color-text-primary)]">
                        Mengunggah Video: {uploadProgress}%
                    </span>
                    <span className="text-xs text-[var(--color-text-secondary)]">
                        Sedang menyimpan ke penyimpanan internal...
                    </span>
                </div>
            ) : currentVideo && previewUrl ? (
                <div className="space-y-4">
                    <div className="relative rounded-2xl overflow-hidden bg-black border border-[var(--color-border)] aspect-video max-h-72 flex items-center justify-center group shadow-inner">
                        <video
                            src={previewUrl}
                            controls
                            onError={handleLoadError}
                            className="w-full h-full object-contain"
                        />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex items-center gap-2 text-xs font-mono text-[var(--color-text-secondary)] truncate max-w-md">
                            <span className="font-bold text-[var(--color-text-primary)]">File:</span>
                            <span className="truncate">{currentVideo}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => inputRef.current?.click()}
                                disabled={isSaving}
                                className="px-4 py-2 bg-[var(--color-accent)] hover:bg-[var(--color-accent)]/80 text-[var(--color-accent-content)] rounded-xl text-sm font-semibold transition-colors inline-flex items-center gap-2 disabled:opacity-50 shadow-sm"
                            >
                                <Upload className="w-4 h-4" />
                                Ganti Video
                            </button>
                            <button
                                type="button"
                                onClick={handleRemoveVideo}
                                disabled={isSaving}
                                className="px-4 py-2 bg-red-500/15 hover:bg-red-500/25 text-red-400 rounded-xl text-sm font-semibold transition-colors inline-flex items-center gap-2 disabled:opacity-50"
                            >
                                <Trash2 className="w-4 h-4" />
                                Hapus Video
                            </button>
                        </div>
                    </div>

                    {/* Durasi & Info Sinkronisasi Otomatis */}
                    {durationSec && durationSec > 0 && (
                        category === 'tarhim' ? (
                            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3.5 flex items-start gap-3 text-xs text-amber-300">
                                <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <span className="font-bold text-amber-200">
                                            Durasi Video Terdeteksi: {Math.floor(durationSec / 60)}m {Math.round(durationSec % 60)}s
                                        </span>
                                        <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 rounded text-[10px] font-bold uppercase tracking-wider">
                                            Auto-Sync Presisi
                                        </span>
                                    </div>
                                    <p className="text-amber-200/80 leading-relaxed">
                                        Sistem secara otomatis menyesuaikan: Video Tarhim akan mulai diputar tepat <strong>{Math.floor(durationSec / 60)} menit {Math.round(durationSec % 60)} detik</strong> sebelum adzan (video Tartil otomatis berhenti saat itu), dan video Tarhim akan selesai <strong>persis di detik 00:00</strong> saat masuk waktu adzan.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3.5 flex items-start gap-3 text-xs text-emerald-300">
                                <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <span className="font-bold text-emerald-200">
                                            Durasi Video Terdeteksi: {Math.floor(durationSec / 60)}m {Math.round(durationSec % 60)}s
                                        </span>
                                    </div>
                                    <p className="text-emerald-200/80 leading-relaxed">
                                        Waktu mulai Tartil ditentukan dari durasi di Menu Pengaturan Sholat. Video Tartil akan berputar dan otomatis berhenti seketika saat video Tarhim mulai diputar.
                                    </p>
                                </div>
                            </div>
                        )
                    )}
                </div>
            ) : (
                <div
                    onClick={() => inputRef.current?.click()}
                    className="border-2 border-dashed border-[var(--color-border)] hover:border-[var(--color-accent)] rounded-2xl p-8 flex flex-col items-center justify-center gap-3 cursor-pointer bg-[var(--color-bg-primary)]/40 hover:bg-[var(--color-bg-primary)]/80 transition-all text-center group"
                >
                    <div className="p-4 rounded-2xl bg-[var(--color-bg-secondary)] group-hover:scale-110 transition-transform shadow-sm">
                        <Video className="w-8 h-8 text-[var(--color-accent)]" />
                    </div>
                    <div>
                        <p className="font-bold text-base text-[var(--color-text-primary)]">
                            Pilih File Video Tilawah (.mp4)
                        </p>
                        <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                            Disarankan format MP4 (H.264), resolusi 720p atau 1080p. Audio tilawah dari video otomatis diputar saat state berlangsung.
                        </p>
                    </div>
                    <button
                        type="button"
                        className="mt-2 px-5 py-2.5 bg-[var(--color-accent)] hover:bg-[var(--color-accent)]/80 text-[var(--color-accent-content)] rounded-xl text-sm font-bold shadow-md transition-all inline-flex items-center gap-2 pointer-events-none"
                    >
                        <Upload className="w-4 h-4" />
                        Unggah Video
                    </button>
                </div>
            )}
        </div>
    );
};

// ==================== MAIN COMPONENT ====================

const MediaSettingsForm = () => {
    const { settings, setSettings } = useAppState();
    const { showToast } = useToast();
    const [isSaving, setIsSaving] = useState(false);

    const updateMedia = async (updates: Partial<typeof settings.media>) => {
        setIsSaving(true);
        try {
            await setSettings((prev: any) => ({
                ...prev,
                media: {
                    ...prev.media,
                    ...updates
                }
            }));
            showToast('Media berhasil disimpan', 'success');
        } catch (error) {
            console.error('Failed to save media settings:', error);
            showToast('Gagal menyimpan. Coba lagi.', 'error');
        } finally {
            setIsSaving(false);
        }
    };

    // Generic upload for single images
    const handleUpload = (field: keyof typeof settings.media) => (file: File) => {
        if (!file.type.includes('image')) {
            showToast('Format file tidak valid! Hanya file gambar yang diperbolehkan.', 'error');
            return;
        }

        const MAX_SIZE = 3 * 1024 * 1024;
        if (file.size > MAX_SIZE) {
            showToast('Ukuran file terlalu besar! Maksimal 3MB.', 'error');
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            updateMedia({ [field]: reader.result as string });
        };
        reader.onerror = () => {
            showToast('Gagal membaca file gambar.', 'error');
        };
        reader.readAsDataURL(file);
    };

    const handleRemove = (field: keyof typeof settings.media) => () => {
        if (confirm('Hapus gambar ini?')) {
            updateMedia({ [field]: undefined });
        }
    };

    // Multi-Slide Handlers (Tartil & Tarhim)
    const handleAddSlideImage = (field: 'tartilImages' | 'tarhimImages') => (file: File) => {
        if (!file.type.includes('image')) {
            showToast('Format file tidak valid! Hanya file gambar yang diperbolehkan.', 'error');
            return;
        }

        const MAX_SIZE = 3 * 1024 * 1024;
        if (file.size > MAX_SIZE) {
            showToast('Ukuran file terlalu besar! Maksimal 3MB.', 'error');
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            const dataUrl = reader.result as string;
            const currentList = (settings.media?.[field] && settings.media[field]!.length > 0)
                ? [...settings.media[field]!]
                : (field === 'tartilImages' && settings.media?.tartilImage
                    ? [settings.media.tartilImage]
                    : field === 'tarhimImages' && settings.media?.tarhimImage
                    ? [settings.media.tarhimImage]
                    : []);

            const updatedList = [...currentList, dataUrl];
            const legacyField = field === 'tartilImages' ? 'tartilImage' : 'tarhimImage';
            updateMedia({
                [field]: updatedList,
                [legacyField]: updatedList[0] || undefined
            });
        };
        reader.onerror = () => {
            showToast('Gagal membaca file gambar.', 'error');
        };
        reader.readAsDataURL(file);
    };

    const handleRemoveSlideImage = (field: 'tartilImages' | 'tarhimImages', index: number) => {
        if (!confirm('Hapus slide gambar ini?')) return;
        const currentList = [...(settings.media?.[field] || [])];
        const updatedList = currentList.filter((_, idx) => idx !== index);
        const legacyField = field === 'tartilImages' ? 'tartilImage' : 'tarhimImage';
        updateMedia({
            [field]: updatedList,
            [legacyField]: updatedList[0] || undefined
        });
    };

    const handleReorderSlideImage = (field: 'tartilImages' | 'tarhimImages', index: number, direction: 'up' | 'down') => {
        const currentList = [...(settings.media?.[field] || [])];
        const targetIndex = direction === 'up' ? index - 1 : index + 1;
        if (targetIndex < 0 || targetIndex >= currentList.length) return;

        const [movedItem] = currentList.splice(index, 1);
        currentList.splice(targetIndex, 0, movedItem);

        const legacyField = field === 'tartilImages' ? 'tartilImage' : 'tarhimImage';
        updateMedia({
            [field]: currentList,
            [legacyField]: currentList[0] || undefined
        });
    };

    // Resolved slide lists (with backward compatibility migration fallback)
    const tartilSlides = useMemo(() => {
        if (settings.media?.tartilImages && settings.media.tartilImages.length > 0) {
            return settings.media.tartilImages;
        }
        if (settings.media?.tartilImage) {
            return [settings.media.tartilImage];
        }
        return [];
    }, [settings.media]);

    const tarhimSlides = useMemo(() => {
        if (settings.media?.tarhimImages && settings.media.tarhimImages.length > 0) {
            return settings.media.tarhimImages;
        }
        if (settings.media?.tarhimImage) {
            return [settings.media.tarhimImage];
        }
        return [];
    }, [settings.media]);

    const otherMediaSections = [
        {
            category: 'Khutbah & Ceramah',
            icon: <BookOpen className="w-5 h-5 text-emerald-500" />,
            items: [
                { id: 'khutbahJumatImage', title: 'Khutbah Jumat', description: 'Latar belakang saat Khutbah Jumat berlangsung.' },
                { id: 'khutbahIdulFitriImage', title: 'Khutbah Idul Fitri', description: 'Latar belakang saat Khutbah Idul Fitri.' },
                { id: 'khutbahIdulAdhaImage', title: 'Khutbah Idul Adha', description: 'Latar belakang saat Khutbah Idul Adha.' },
                { id: 'ceramahTarawihImage', title: 'Ceramah Ramadhan', description: 'Latar belakang saat Ceramah Tarawih/Ramadhan.' },
            ]
        },
        {
            category: 'Pelaksanaan Sholat',
            icon: <Clock className="w-5 h-5 text-amber-500" />,
            items: [
                { id: 'sholat5WaktuImage', title: 'Sholat 5 Waktu', description: 'Latar belakang saat Sholat Rawatib berlangsung.' },
                { id: 'sholatJumatImage', title: 'Sholat Jumat', description: 'Latar belakang saat Sholat Jumat berlangsung.' },
                { id: 'sholatIdulFitriImage', title: 'Sholat Idul Fitri', description: 'Latar belakang saat Sholat Idul Fitri.' },
                { id: 'sholatIdulAdhaImage', title: 'Sholat Idul Adha', description: 'Latar belakang saat Sholat Idul Adha.' },
                { id: 'sholatTarawihWitirImage', title: 'Sholat Tarawih & Witir', description: 'Latar belakang saat Sholat Tarawih & Witir.' },
            ]
        }
    ];

    const doaAdzanEnabled = settings.media?.doaAdzanEnabled ?? true;
    const doaAdzanDuration = settings.media?.doaAdzanDuration ?? 45;

    return (
        <div className="space-y-12 animate-fade-in max-w-5xl">
            {/* Header */}
            <header className="flex items-center justify-between bg-[var(--color-bg-secondary)] p-6 rounded-3xl border border-[var(--color-border)] shadow-sm">
                <div className="space-y-1">
                    <h3 className="text-2xl font-black text-[var(--color-text-primary)] flex items-center gap-3">
                        <ImageIcon className="w-8 h-8 text-[var(--color-accent)]" />
                        Galeri Media
                    </h3>
                    <p className="text-[var(--color-text-secondary)] text-sm italic">
                        Kelola slide Tartil & Tarhim, do'a setelah adzan, serta gambar latar belakang untuk setiap keadaan.
                    </p>
                </div>
                <div className="flex items-center gap-4">
                    {isSaving && (
                        <div className="flex items-center gap-2 text-[var(--color-text-secondary)]">
                            <Loader2 className="w-4 h-4 animate-spin text-[var(--color-accent)]" />
                            <span className="text-sm font-bold">Menyimpan...</span>
                        </div>
                    )}
                </div>
            </header>

            {/* ================= SECTION 1: MEDIA UMUM ================= */}
            <section className="space-y-6">
                <div className="flex items-center gap-3 border-b border-[var(--color-border)] pb-4">
                    <div className="p-2 bg-[var(--color-bg-secondary)] rounded-xl">
                        <ImageIcon className="w-5 h-5 text-blue-500" />
                    </div>
                    <div>
                        <h4 className="text-lg font-black text-[var(--color-text-primary)] uppercase tracking-tight">
                            Media Umum
                        </h4>
                        <p className="text-xs text-[var(--color-text-secondary)]">
                            Pengaturan Do'a Setelah Adzan dan Multi-Slide untuk Tartil & Tarhim
                        </p>
                    </div>
                </div>

                {/* --- 1.1 Do'a Setelah Adzan Card --- */}
                <div className="bg-[var(--color-bg-secondary)] rounded-2xl p-6 border border-[var(--color-border)] shadow-sm space-y-6">
                    {/* Header with Toggle & Duration */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
                        <div className="space-y-1">
                            <div className="flex items-center gap-3">
                                <h4 className="font-black text-xl text-[var(--color-text-primary)] flex items-center gap-2">
                                    <Sparkles className="w-5 h-5 text-amber-400" />
                                    Do'a Setelah Adzan
                                </h4>
                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                                    doaAdzanEnabled 
                                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' 
                                        : 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30'
                                }`}>
                                    {doaAdzanEnabled ? 'Aktif' : 'Nonaktif'}
                                </span>
                            </div>
                            <p className="text-sm text-[var(--color-text-secondary)]">
                                Menampilkan slide do'a dengan transisi bergulir dari bawah ke atas setelah adzan selesai.
                            </p>
                        </div>

                        {/* Controls: Duration & Toggle */}
                        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
                            {/* Duration Stepper (only shown when active) */}
                            {doaAdzanEnabled && (
                                <CompactStepper
                                    icon={<Clock className="w-4 h-4 text-[var(--color-accent)] shrink-0" />}
                                    label="Durasi"
                                    value={doaAdzanDuration}
                                    onChange={(val) => updateMedia({ doaAdzanDuration: val })}
                                    min={15}
                                    max={120}
                                    step={5}
                                    unit="detik"
                                />
                            )}

                            {/* Enable Toggle */}
                            <button
                                type="button"
                                onClick={() => updateMedia({ doaAdzanEnabled: !doaAdzanEnabled })}
                                className={`px-4 py-2 rounded-xl text-xs font-bold tracking-wider uppercase transition-all inline-flex items-center gap-2 border shadow-sm ${
                                    doaAdzanEnabled
                                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                                        : 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30 hover:bg-zinc-500/30'
                                }`}
                            >
                                {doaAdzanEnabled ? (
                                    <>
                                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                        Aktif
                                    </>
                                ) : (
                                    'Nonaktif'
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Image Card for Do'a Setelah Adzan (hidden when disabled) */}
                    {doaAdzanEnabled && (
                        <ImageCard
                            title="Gambar Do'a Setelah Adzan (Opsional)"
                            description={settings.media?.doaAdzanImage 
                                ? "Gambar kustom sedang digunakan untuk tampilan Do'a Setelah Adzan." 
                                : "Saat ini menggunakan desain Teks Arab + Artinya bawaan sistem yang sangat elegan. Anda dapat mengunggah gambar kustom jika ingin menggantinya."
                            }
                            image={settings.media?.doaAdzanImage}
                            onUpload={handleUpload('doaAdzanImage')}
                            onRemove={handleRemove('doaAdzanImage')}
                            isSaving={isSaving}
                            badge={!settings.media?.doaAdzanImage ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Teks Arab Bawaan Aktif
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30">
                                    <ImageIcon className="w-3.5 h-3.5" />
                                    Gambar Kustom Aktif
                                </span>
                            )}
                        />
                    )}
                </div>

                {/* --- 1.2 Tartil Media Section (Switch between Slide Gambar and Video) --- */}
                <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--color-bg-secondary)] p-4 rounded-2xl border border-[var(--color-border)]">
                        <div>
                            <h4 className="font-bold text-base text-[var(--color-text-primary)] flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-accent)]" />
                                Mode Tampilan Tartil Qur'an
                            </h4>
                            <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                                Pilih apakah ingin menampilkan kumpulan slide gambar atau video tilawah berputar.
                            </p>
                        </div>
                        <div className="flex items-center p-1 bg-[var(--color-bg-primary)] rounded-xl border border-[var(--color-border)] shrink-0 self-start sm:self-auto">
                            <button
                                type="button"
                                onClick={() => updateMedia({ tartilMediaType: 'image' })}
                                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                                    (settings.media?.tartilMediaType || 'image') === 'image'
                                        ? 'bg-[var(--color-accent)] text-white shadow-sm'
                                        : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                                }`}
                            >
                                <ImageIcon className="w-4 h-4" />
                                Slide Gambar
                            </button>
                            <button
                                type="button"
                                onClick={() => updateMedia({ tartilMediaType: 'video' })}
                                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                                    settings.media?.tartilMediaType === 'video'
                                        ? 'bg-[var(--color-accent)] text-white shadow-sm'
                                        : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                                }`}
                            >
                                <Video className="w-4 h-4" />
                                Video Tilawah
                            </button>
                        </div>
                    </div>

                    {(settings.media?.tartilMediaType || 'image') === 'image' ? (
                        <MultiImageSlideManager
                            title="Slide Tartil Qur'an"
                            description="Unggah dan kelola slide gambar yang akan berputar bergantian saat Tartil Qur'an berlangsung."
                            images={tartilSlides}
                            interval={settings.media?.tartilSlideInterval || 12}
                            onAddImage={handleAddSlideImage('tartilImages')}
                            onRemoveImage={(idx) => handleRemoveSlideImage('tartilImages', idx)}
                            onReorderImage={(idx, dir) => handleReorderSlideImage('tartilImages', idx, dir)}
                            onUpdateInterval={(val) => updateMedia({ tartilSlideInterval: val })}
                            isSaving={isSaving}
                        />
                    ) : (
                        <VideoMediaManager
                            title="Video Tilawah Tartil Qur'an"
                            description="Video latar belakang saat Tartil Qur'an. Suara tilawah dari video otomatis diputar menggantikan audio MP3 bawaan."
                            category="tartil"
                            currentVideo={settings.media?.tartilVideo}
                            onVideoSaved={(filename) => updateMedia({ tartilVideo: filename })}
                            onVideoRemoved={() => updateMedia({ tartilVideo: undefined })}
                            isSaving={isSaving}
                        />
                    )}
                </div>

                {/* --- 1.3 Tarhim Media Section (Switch between Slide Gambar and Video) --- */}
                <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--color-bg-secondary)] p-4 rounded-2xl border border-[var(--color-border)]">
                        <div>
                            <h4 className="font-bold text-base text-[var(--color-text-primary)] flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                                Mode Tampilan Tarhim Menjelang Adzan
                            </h4>
                            <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                                Pilih apakah ingin menampilkan kumpulan slide gambar atau video tilawah/tarhim berputar.
                            </p>
                        </div>
                        <div className="flex items-center p-1 bg-[var(--color-bg-primary)] rounded-xl border border-[var(--color-border)] shrink-0 self-start sm:self-auto">
                            <button
                                type="button"
                                onClick={() => updateMedia({ tarhimMediaType: 'image' })}
                                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                                    (settings.media?.tarhimMediaType || 'image') === 'image'
                                        ? 'bg-[var(--color-accent)] text-white shadow-sm'
                                        : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                                }`}
                            >
                                <ImageIcon className="w-4 h-4" />
                                Slide Gambar
                            </button>
                            <button
                                type="button"
                                onClick={() => updateMedia({ tarhimMediaType: 'video' })}
                                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                                    settings.media?.tarhimMediaType === 'video'
                                        ? 'bg-[var(--color-accent)] text-white shadow-sm'
                                        : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                                }`}
                            >
                                <Video className="w-4 h-4" />
                                Video Tilawah
                            </button>
                        </div>
                    </div>

                    {(settings.media?.tarhimMediaType || 'image') === 'image' ? (
                        <MultiImageSlideManager
                            title="Slide Tarhim Menjelang Adzan"
                            description="Unggah dan kelola slide gambar yang akan berputar bergantian saat waktu Tarhim menjelang adzan."
                            images={tarhimSlides}
                            interval={settings.media?.tarhimSlideInterval || 12}
                            onAddImage={handleAddSlideImage('tarhimImages')}
                            onRemoveImage={(idx) => handleRemoveSlideImage('tarhimImages', idx)}
                            onReorderImage={(idx, dir) => handleReorderSlideImage('tarhimImages', idx, dir)}
                            onUpdateInterval={(val) => updateMedia({ tarhimSlideInterval: val })}
                            isSaving={isSaving}
                        />
                    ) : (
                        <VideoMediaManager
                            title="Video Tilawah Tarhim"
                            description="Video latar belakang saat waktu Tarhim menjelang adzan. Suara tilawah dari video otomatis diputar menggantikan audio MP3 bawaan."
                            category="tarhim"
                            currentVideo={settings.media?.tarhimVideo}
                            onVideoSaved={(filename) => updateMedia({ tarhimVideo: filename })}
                            onVideoRemoved={() => updateMedia({ tarhimVideo: undefined })}
                            isSaving={isSaving}
                        />
                    )}
                </div>
            </section>

            {/* ================= OTHER SECTIONS (Khutbah & Pelaksanaan Sholat) ================= */}
            {otherMediaSections.map((section) => (
                <section key={section.category} className="space-y-6">
                    <div className="flex items-center gap-3 border-b border-[var(--color-border)] pb-4">
                        <div className="p-2 bg-[var(--color-bg-secondary)] rounded-xl">
                            {section.icon}
                        </div>
                        <h4 className="text-lg font-black text-[var(--color-text-primary)] uppercase tracking-tight">
                            {section.category}
                        </h4>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {section.items.map((item) => (
                            <ImageCard
                                key={item.id}
                                title={item.title}
                                description={item.description}
                                image={(settings.media as any)[item.id]}
                                onUpload={handleUpload(item.id as keyof typeof settings.media)}
                                onRemove={handleRemove(item.id as keyof typeof settings.media)}
                                isSaving={isSaving}
                            />
                        ))}
                    </div>
                </section>
            ))}

            {/* Tips & Recommendations Note */}
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-6 flex flex-col gap-2">
                <div className="flex items-center gap-2 text-amber-500">
                    <Moon className="w-5 h-5" />
                    <span className="font-bold uppercase tracking-widest text-xs">Panduan & Rekomendasi Gambar</span>
                </div>
                <p className="text-sm text-amber-400/90 leading-relaxed italic">
                    Gunakan gambar berorientasi landscape dengan rasio <strong>16:9</strong> (seperti 1920x1080) agar memenuhi layar TV dengan sempurna tanpa terpotong.
                    Format file yang didukung: <strong>PNG, JPG, JPEG, WebP</strong> (maksimal 3MB per file).
                </p>
            </div>
        </div>
    );
};

export default MediaSettingsForm;
