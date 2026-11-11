import { useRef, useState } from 'react';
import { Image as ImageIcon, Upload, Trash2, Loader2, BookOpen, Clock, Moon } from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import { useToast } from '../../contexts/ToastContext';

interface ImageCardProps {
    title: string;
    description: string;
    image?: string;
    onUpload: (file: File) => void;
    onRemove: () => void;
    isSaving: boolean;
}

const ImageCard = ({ title, description, image, onUpload, onRemove, isSaving }: ImageCardProps) => {
    const inputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) onUpload(file);
    };

    return (
        <div className="bg-[var(--color-bg-secondary)] rounded-xl p-6 border border-[var(--color-border)]">
            <div className="flex items-start gap-6">
                {/* Preview */}
                <div className="w-40 h-24 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-xl flex items-center justify-center overflow-hidden relative group shrink-0">
                    {image ? (
                        <img
                            src={image}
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
                            className="p-2 bg-white/20 hover:bg-white/40 rounded-full text-white transition-colors"
                            title="Upload Gambar"
                        >
                            <Upload className="w-5 h-5" />
                        </button>
                        {image && (
                            <button
                                onClick={onRemove}
                                className="p-2 bg-red-500/50 hover:bg-red-500/80 rounded-full text-white transition-colors"
                                title="Hapus Gambar"
                            >
                                <Trash2 className="w-5 h-5" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Info */}
                <div className="flex-1">
                    <h4 className="font-bold text-lg text-[var(--color-text-primary)] mb-1">
                        {title}
                    </h4>
                    <p className="text-sm text-[var(--color-text-secondary)] mb-4">
                        {description}
                    </p>
                    <input
                        type="file"
                        ref={inputRef}
                        className="hidden"
                        accept="image/*"
                        onChange={handleFileChange}
                    />
                    <div className="flex gap-2">
                        <button
                            onClick={() => inputRef.current?.click()}
                            disabled={isSaving}
                            className="px-4 py-2 bg-[var(--color-accent)] hover:bg-[var(--color-accent)]/80 text-[var(--color-accent-content)] rounded-lg text-sm font-medium transition-colors inline-flex items-center gap-2 disabled:opacity-50"
                        >
                            <Upload className="w-4 h-4" />
                            Upload
                        </button>
                        {image && (
                            <button
                                onClick={onRemove}
                                disabled={isSaving}
                                className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg text-sm font-medium transition-colors inline-flex items-center gap-2 disabled:opacity-50"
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

    const handleUpload = (field: keyof typeof settings.media) => (file: File) => {
        // Validate file type
        if (!file.type.includes('image')) {
            showToast('Format file tidak valid! Hanya file gambar yang diperbolehkan.', 'error');
            return;
        }

        // Limit file size to 2MB
        const MAX_SIZE = 2 * 1024 * 1024;
        if (file.size > MAX_SIZE) {
            showToast('Ukuran file terlalu besar! Maksimal 2MB.', 'error');
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            updateMedia({ [field]: reader.result as string });
        };
        reader.onerror = () => {
            showToast('Gagal membaca file.', 'error');
        };
        reader.readAsDataURL(file);
    };

    const handleRemove = (field: keyof typeof settings.media) => () => {
        if (confirm('Hapus gambar ini?')) {
            updateMedia({ [field]: undefined });
        }
    };

    const mediaList = [
        {
            category: 'Media Umum',
            icon: <ImageIcon className="w-5 h-5 text-blue-500" />,
            items: [
                { id: 'tartilImage', title: 'Gambar Tartil', description: 'Ditampilkan saat Tartil Qur\'an.' },
                { id: 'tarhimImage', title: 'Gambar Tarhim', description: 'Ditampilkan saat Tarhim menjelang adzan.' },
            ]
        },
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

    return (
        <div className="space-y-12 animate-fade-in max-w-5xl">
            {/* Header */}
            <header className="flex items-center justify-between bg-[var(--color-bg-secondary)] p-6 rounded-3xl border border-[var(--color-border)] shadow-sm">
                <div className="space-y-1">
                    <h3 className="text-2xl font-black text-[var(--color-text-primary)] flex items-center gap-3">
                        <ImageIcon className="w-8 h-8 text-[var(--color-accent)]" />
                        Media Image
                    </h3>
                    <p className="text-[var(--color-text-secondary)] text-sm italic">
                        Upload gambar latar belakang untuk setiap keadaan (state).
                    </p>
                </div>
                <div className="flex items-center gap-4">
                    {isSaving && (
                        <div className="flex items-center gap-2 text-[var(--color-text-secondary)]">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span className="text-sm font-bold">Menyimpan...</span>
                        </div>
                    )}
                </div>
            </header>

            {/* Content Sections */}
            {mediaList.map((section) => (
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

            {/* Note */}
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-6 flex flex-col gap-2">
                <div className="flex items-center gap-2 text-amber-500">
                    <Moon className="w-5 h-5" />
                    <span className="font-bold uppercase tracking-widest text-xs">Tips & Info</span>
                </div>
                <p className="text-sm text-amber-400/90 leading-relaxed italic">
                    Gunakan gambar dengan rasio **16:9** (seperti 1920x1080) untuk hasil terbaik.
                    Format yang didukung: **PNG, JPG, JPEG, WebP**. Maksimal **2MB** per file.
                    Gambar ini akan muncul jika fitur CCTV dinonaktifkan atau kamera tidak terpilih.
                </p>
            </div>
        </div>
    );
};

export default MediaSettingsForm;
