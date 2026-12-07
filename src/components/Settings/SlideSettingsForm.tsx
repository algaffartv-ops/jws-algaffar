/**
 * Slide Settings Form Component
 * Manage slideshow content: text (with rich formatting), images, videos, and system slides.
 */

import { useState, useEffect } from 'react';
import {
    ImageIcon,
    Video,
    FileText,
    Users,
    Wallet,
    UtensilsCrossed,
    Book,
    Clock,
    TrendingUp,
    QrCode,
    Sparkles,
} from 'lucide-react';
import {
    Slide,
    SlideType,
    SlideSettings,
    DEFAULT_SLIDE_SETTINGS,
    DEFAULT_TEXT_STYLE,
} from '../../types/appState';
import { useAppState } from '../../contexts/AppStateContext';
import { useToast } from '../../contexts/ToastContext';
import { SlideEditorCard } from './Slideshow/SlideEditorCard';

const generateId = () => `slide_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

const SYSTEM_SLIDE_PRESETS: Array<{
    type: SlideType;
    label: string;
    icon: typeof Sparkles;
    colorClass: string;
}> = [
    { type: 'welcome', label: 'Sambutan Masjid', icon: Sparkles, colorClass: 'bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 border-yellow-500/20' },
    { type: 'analog_clock', label: 'Jam Analog', icon: Clock, colorClass: 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border-amber-500/20' },
    { type: 'jumat_petugas', label: "Petugas Jum'at", icon: Users, colorClass: 'bg-slate-500/10 hover:bg-slate-500/20 text-slate-300 border-slate-500/20' },
    { type: 'jumat_keuangan', label: "Kas Infaq Jum'at", icon: Wallet, colorClass: 'bg-slate-500/10 hover:bg-slate-500/20 text-slate-300 border-slate-500/20' },
    { type: 'ramadhan_petugas', label: 'Petugas Ramadhan', icon: Users, colorClass: 'bg-slate-500/10 hover:bg-slate-500/20 text-slate-300 border-slate-500/20' },
    { type: 'ramadhan_keuangan', label: 'Keuangan Ramadhan', icon: Wallet, colorClass: 'bg-slate-500/10 hover:bg-slate-500/20 text-slate-300 border-slate-500/20' },
    { type: 'ramadhan_takjil', label: "Ta'jil", icon: UtensilsCrossed, colorClass: 'bg-slate-500/10 hover:bg-slate-500/20 text-slate-300 border-slate-500/20' },
    { type: 'idulfitri_petugas', label: 'Petugas Idul Fitri', icon: Users, colorClass: 'bg-slate-500/10 hover:bg-slate-500/20 text-slate-300 border-slate-500/20' },
    { type: 'iduladha_petugas', label: 'Petugas Idul Adha', icon: Users, colorClass: 'bg-slate-500/10 hover:bg-slate-500/20 text-slate-300 border-slate-500/20' },
    { type: 'iduladha_qurban', label: 'Daftar Qurban', icon: Book, colorClass: 'bg-slate-500/10 hover:bg-slate-500/20 text-slate-300 border-slate-500/20' },
    { type: 'ramadhan_jadwal', label: 'Jadwal Ramadhan', icon: Clock, colorClass: 'bg-slate-500/10 hover:bg-slate-500/20 text-slate-300 border-slate-500/20' },
    { type: 'ramadhan_laporan_akhir', label: 'Laporan Akhir', icon: Wallet, colorClass: 'bg-slate-500/10 hover:bg-slate-500/20 text-slate-300 border-slate-500/20' },
    { type: 'online_finance', label: 'Kas Umum (Online)', icon: TrendingUp, colorClass: 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/20' },
    { type: 'qr_infaq', label: 'QR Infaq', icon: QrCode, colorClass: 'bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border-blue-500/20' },
    { type: 'qr_finance', label: 'QR Kas Online', icon: QrCode, colorClass: 'bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border-blue-500/20' },
];

const SLIDE_BASE_TITLES: Partial<Record<SlideType, string>> = {
    text: 'Slide Teks',
    image: 'Slide Gambar',
    video: 'Slide Video',
    live: 'YouTube Live',
    welcome: 'Sambutan Masjid',
    analog_clock: 'Jam Analog',
    jumat_petugas: "Petugas Jum'at",
    jumat_keuangan: "Kas Infaq Jum'at",
    ramadhan_petugas: 'Petugas Tarawih',
    ramadhan_keuangan: 'Keuangan Ramadhan',
    ramadhan_takjil: "Daftar Ta'jil",
    ramadhan_jadwal: 'Jadwal Ramadhan',
    ramadhan_laporan_akhir: 'Laporan Akhir Ramadhan',
    idulfitri_petugas: 'Petugas Idul Fitri',
    iduladha_petugas: 'Petugas Idul Adha',
    iduladha_qurban: 'Daftar Qurban',
    online_finance: 'Kas Umum (Online)',
    qr_infaq: 'QR Infaq',
    qr_finance: 'QR Kas Online',
};

const getDefaultSlideTitle = (type: SlideType, existingSlides: Slide[]): string => {
    const base = SLIDE_BASE_TITLES[type] || type.replace(/_/g, ' ');
    const used = new Set(existingSlides.map((s) => (s.title || '').trim().toLowerCase()));
    if (!used.has(base.toLowerCase())) return base;
    let counter = 2;
    while (used.has(`${base} #${counter}`.toLowerCase())) {
        counter += 1;
    }
    return `${base} #${counter}`;
};

const SlideSettingsForm = () => {
    const { settings: globalSettings, setSettings: setGlobalSettings } = useAppState();
    const { showToast } = useToast();
    const [settings, setSettings] = useState<SlideSettings>(globalSettings.slides || DEFAULT_SLIDE_SETTINGS);
    const [isSaving, setIsSaving] = useState(false);
    // Track originalId -> currentId so renamed slide IDs propagate cleanly to slideshowGroups on save
    const [originalIdByCurrent, setOriginalIdByCurrent] = useState<Record<string, string>>({});
    const [lastRenamedId, setLastRenamedId] = useState<string | null>(null);

    useEffect(() => {
        setSettings(globalSettings.slides || DEFAULT_SLIDE_SETTINGS);
        setOriginalIdByCurrent({});
        setLastRenamedId(null);
    }, [globalSettings.slides]);

    const handleSave = async () => {
        setIsSaving(true);
        try {
            const reverseRenameMap = new Map<string, string>();
            Object.entries(originalIdByCurrent).forEach(([currentId, origId]) => {
                if (origId && currentId && origId !== currentId) {
                    reverseRenameMap.set(origId, currentId);
                }
            });

            const updatedGroups = reverseRenameMap.size > 0
                ? (globalSettings.slideshowGroups || []).map((g) => ({
                    ...g,
                    slideIds: g.slideIds.map((id) => reverseRenameMap.get(id) ?? id),
                }))
                : globalSettings.slideshowGroups;

            await setGlobalSettings({
                ...globalSettings,
                slides: settings,
                slideshowGroups: updatedGroups,
            });
            setOriginalIdByCurrent({});
            showToast('Pengaturan Slideshow berhasil disimpan', 'success');
        } catch (err) {
            console.error('Failed to save slides:', err);
            showToast('Gagal menyimpan pengaturan', 'error');
        } finally {
            setIsSaving(false);
        }
    };

    const addSlide = (type: SlideType) => {
        const newSlide: Slide = {
            id: generateId(),
            type,
            title: getDefaultSlideTitle(type, settings.slides),
            content:
                type === 'welcome'
                    ? 'SELAMAT DATANG DI MASJID {{Nama Masjid}}\n{{Alamat Masjid}}\nSELAMA BERADA DI DALAM MASJID\nHARAP TENANG DAN KHIDMAT'
                    : type === 'analog_clock'
                      ? 'Jam Analog Besar'
                      : '',
            duration: type === 'analog_clock' ? 20 : settings.defaultDuration,
            enabled: true,
            showInFullscreen: true,
            showInArea: true,
            showInRamadhan: type === 'welcome' || type === 'analog_clock',
            showInIdulFitri: type === 'welcome' || type === 'analog_clock',
            showInIdulAdha: type === 'welcome' || type === 'analog_clock',
            showInJumat: type === 'welcome' || type === 'analog_clock',
            textStyle: type === 'text' ? { ...DEFAULT_TEXT_STYLE } : undefined,
        };
        setSettings((prev) => ({
            ...prev,
            slides: [...prev.slides, newSlide],
        }));
    };

    const updateSlide = (index: number, slide: Slide) => {
        const previousSlide = settings.slides[index];
        if (previousSlide && previousSlide.id !== slide.id) {
            setOriginalIdByCurrent((prevMap) => {
                const nextMap = { ...prevMap };
                const rootOriginalId = nextMap[previousSlide.id] ?? previousSlide.id;
                delete nextMap[previousSlide.id];
                nextMap[slide.id] = rootOriginalId;
                return nextMap;
            });
            setLastRenamedId(slide.id);
        }
        setSettings((prev) => ({
            ...prev,
            slides: prev.slides.map((s, i) => (i === index ? slide : s)),
        }));
    };

    const deleteSlide = (index: number) => {
        if (!confirm('Hapus slide ini?')) return;
        setSettings((prev) => ({
            ...prev,
            slides: prev.slides.filter((_, i) => i !== index),
        }));
    };

    const moveSlide = (index: number, direction: 'up' | 'down') => {
        const newIndex = direction === 'up' ? index - 1 : index + 1;
        setSettings((prev) => {
            const slides = [...prev.slides];
            [slides[index], slides[newIndex]] = [slides[newIndex], slides[index]];
            return { ...prev, slides };
        });
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-1">Pengaturan Slideshow</h3>
                    <p className="text-sm text-[var(--color-text-secondary)] opacity-70">
                        Kelola konten slide dan konfigurasi mode standby
                    </p>
                </div>
            </div>

            <div className="space-y-6 animate-fade-in">
                <div className="flex flex-wrap items-center gap-4 p-4 bg-[var(--color-bg-secondary)] rounded-xl border border-[var(--color-border)]">
                    <label className="flex items-center gap-2 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={settings.autoPlay}
                            onChange={(e) => setSettings((prev) => ({ ...prev, autoPlay: e.target.checked }))}
                            className="w-4 h-4 rounded accent-[var(--color-accent)]"
                        />
                        <span className="text-sm font-medium">Auto-play</span>
                    </label>
                    <div className="w-px h-4 bg-[var(--color-border)] mx-2" />
                    <div className="flex items-center gap-2">
                        <span className="text-sm text-[var(--color-text-secondary)]">Durasi default:</span>
                        <input
                            type="number"
                            value={settings.defaultDuration}
                            onChange={(e) =>
                                setSettings((prev) => ({ ...prev, defaultDuration: parseInt(e.target.value) || 10 }))
                            }
                            min={1}
                            max={300}
                            className="w-16 px-3 py-1.5 text-sm rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-[var(--color-text-primary)] focus:ring-2 focus:ring-[var(--color-accent)] outline-none"
                        />
                        <span className="text-xs text-[var(--color-text-secondary)]">detik</span>
                    </div>
                    <div className="w-px h-4 bg-[var(--color-border)] mx-2" />
                    <div className="flex items-center gap-2">
                        <span className="text-sm text-[var(--color-text-secondary)]">Batas Resolusi Video:</span>
                        <select
                            value={settings.maxVideoResolution || '1080p'}
                            onChange={(e) =>
                                setSettings((prev) => ({
                                    ...prev,
                                    maxVideoResolution: e.target.value as SlideSettings['maxVideoResolution'],
                                }))
                            }
                            className="px-3 py-1.5 text-sm rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-[var(--color-text-primary)] focus:ring-2 focus:ring-[var(--color-accent)] outline-none cursor-pointer"
                        >
                            <option value="720p">HD (720p)</option>
                            <option value="1080p">Full HD (1080p)</option>
                            <option value="4k">Ultra HD (4K)</option>
                            <option value="unlimited">Tanpa Batas</option>
                        </select>
                    </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-[var(--color-border)]/50">
                    <span className="text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">
                        Tambah Slide Dasar:
                    </span>
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => addSlide('text')}
                            className="flex items-center gap-2 px-4 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-xl transition-all border border-blue-500/20 active:scale-95"
                        >
                            <FileText className="w-4 h-4" />
                            <span className="text-sm font-bold">Teks</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => addSlide('image')}
                            className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-xl transition-all border border-emerald-500/20 active:scale-95"
                        >
                            <ImageIcon className="w-4 h-4" />
                            <span className="text-sm font-bold">Gambar</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => addSlide('video')}
                            className="flex items-center gap-2 px-4 py-2 bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 rounded-xl transition-all border border-purple-500/20 active:scale-95"
                        >
                            <Video className="w-4 h-4" />
                            <span className="text-sm font-bold">Video</span>
                        </button>
                    </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-[var(--color-border)]/50">
                    <span className="text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">
                        Tambah Slide Sistem:
                    </span>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        {SYSTEM_SLIDE_PRESETS.map((preset) => {
                            const Icon = preset.icon;
                            return (
                                <button
                                    key={preset.type}
                                    type="button"
                                    onClick={() => addSlide(preset.type)}
                                    className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all border text-xs font-bold ${preset.colorClass}`}
                                >
                                    <Icon size={14} /> {preset.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {settings.slides.length === 0 ? (
                    <div className="text-center py-16 bg-[var(--color-bg-secondary)]/30 rounded-3xl border-2 border-dashed border-[var(--color-border)] text-[var(--color-text-secondary)]">
                        <ImageIcon className="w-12 h-12 mx-auto mb-4 opacity-20" />
                        <p className="font-medium">Belum ada slide. Tambahkan slide di atas!</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {settings.slides.map((slide, index) => (
                            <SlideEditorCard
                                key={slide.id}
                                slide={slide}
                                existingIds={settings.slides.map((s) => s.id)}
                                defaultExpanded={lastRenamedId === slide.id}
                                onUpdate={(updatedSlide) => updateSlide(index, updatedSlide)}
                                onDelete={() => deleteSlide(index)}
                                onMoveUp={() => moveSlide(index, 'up')}
                                onMoveDown={() => moveSlide(index, 'down')}
                                isFirst={index === 0}
                                isLast={index === settings.slides.length - 1}
                                maxVideoResolution={settings.maxVideoResolution}
                            />
                        ))}
                    </div>
                )}

                <button
                    type="button"
                    onClick={handleSave}
                    disabled={isSaving}
                    className="w-full py-4 bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white font-bold rounded-2xl transition-all shadow-lg active:scale-95 disabled:opacity-50 mt-8"
                >
                    {isSaving ? 'Menyimpan...' : 'Simpan Daftar Slide'}
                </button>
            </div>
        </div>
    );
};

export default SlideSettingsForm;
