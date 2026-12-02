import React, { useRef, useState, useEffect } from 'react';
import {
    Image as ImageIcon, Upload, Trash2, Loader2, BookOpen, Clock, Moon,
    Sparkles, CheckCircle2
} from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import { useToast } from '../../contexts/ToastContext';
import { convertFileSrc } from '@tauri-apps/api/core';
import { appDataDir, join } from '@tauri-apps/api/path';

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
                        Kelola do'a setelah adzan serta gambar latar belakang untuk Khutbah &amp; Pelaksanaan Sholat. (Media Tartil &amp; Tarhim kini dikelola melalui menu Slideshow Info).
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
                            Pengaturan tampilan Do'a Setelah Adzan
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
