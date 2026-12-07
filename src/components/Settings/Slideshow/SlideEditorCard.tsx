import React, { useState, useRef } from 'react';
import {
    Trash2,
    ChevronUp,
    ChevronDown,
    Upload,
    Loader2,
    Bold,
    Italic,
    AlignLeft,
    AlignCenter,
    AlignRight,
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
    Palette,
    Eye,
    Sparkles,
} from 'lucide-react';
import {
    Slide,
    TextStyle,
    TextAlign,
    FontFamily,
    FontSize,
    DEFAULT_TEXT_STYLE,
    FONT_SIZE_CLASSES,
    FONT_FAMILY_CLASSES,
    TEXT_ALIGN_CLASSES,
} from '../../../types/appState';
import { useToast } from '../../../contexts/ToastContext';
import { saveAsset, saveOptimizedAsset, validateMediaFile } from '../../../utils/assetManager';
import { isSlideWithinResolutionLimit } from '../../../utils/slideFilter';
import { SlideMediaPreview } from './SlideMediaPreview';

const FONT_SIZES: FontSize[] = ['base', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl'];

const SLIDE_TYPE_TITLES: Record<string, string> = {
    analog_clock: 'Jam Analog Besar',
    welcome: 'Ucapan Selamat Datang di Masjid',
    jumat_petugas: "Petugas Jum'at",
    jumat_keuangan: "Kas Infaq Jum'at",
    ramadhan_petugas: 'Petugas Tarawih',
    ramadhan_keuangan: 'Keuangan Ramadhan',
    ramadhan_takjil: "Daftar Ta'jil",
    idulfitri_petugas: 'Petugas Idul Fitri',
    iduladha_petugas: 'Petugas Idul Adha',
    iduladha_qurban: 'Daftar Qurban',
    ramadhan_jadwal: 'Jadwal Ramadhan',
    ramadhan_laporan_akhir: 'Laporan Akhir Ramadhan',
    online_finance: 'Kas Umum Masjid (Google Sheets)',
    qr_infaq: 'QR Code Infaq',
    qr_finance: 'QR Code Kas Online',
};

export interface SlideEditorCardProps {
    slide: Slide;
    existingIds?: string[];
    defaultExpanded?: boolean;
    onUpdate: (slide: Slide) => void;
    onDelete: () => void;
    onMoveUp?: () => void;
    onMoveDown?: () => void;
    isFirst: boolean;
    isLast: boolean;
    maxVideoResolution?: '720p' | '1080p' | '4k' | 'unlimited';
}

export const SlideEditorCard: React.FC<SlideEditorCardProps> = ({
    slide,
    existingIds = [],
    defaultExpanded = false,
    onUpdate,
    onDelete,
    onMoveUp,
    onMoveDown,
    isFirst,
    isLast,
    maxVideoResolution = '1080p',
}) => {
    const [isExpanded, setIsExpanded] = useState(defaultExpanded);
    const [isUploading, setIsUploading] = useState(false);
    const [idDraft, setIdDraft] = useState(slide.id);
    const [idError, setIdError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { showToast } = useToast();
    const textStyle = slide.textStyle || DEFAULT_TEXT_STYLE;

    React.useEffect(() => {
        setIdDraft(slide.id);
        setIdError(null);
    }, [slide.id]);

    const commitIdChange = () => {
        const sanitized = idDraft.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
        if (!sanitized) {
            setIdError('ID slide tidak boleh kosong');
            setIdDraft(slide.id);
            return;
        }
        if (sanitized !== slide.id && existingIds.includes(sanitized)) {
            setIdError(`ID "${sanitized}" sudah dipakai slide lain`);
            return;
        }
        setIdError(null);
        setIdDraft(sanitized);
        if (sanitized !== slide.id) {
            onUpdate({ ...slide, id: sanitized });
        }
    };

    const updateTextStyle = (updates: Partial<TextStyle>) => {
        onUpdate({
            ...slide,
            textStyle: { ...textStyle, ...updates },
        });
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        try {
            const validation = await validateMediaFile(file, slide.type === 'image' ? 'image' : 'video');
            if (validation.status === 'error') {
                showToast(validation.message || 'Gagal validasi file', 'error');
                return;
            }

            const arrayBuffer = await file.arrayBuffer();
            const data = new Uint8Array(arrayBuffer);
            const filename = `${Date.now()}_${file.name.replace(/\s+/g, '_')}`;

            if (slide.type === 'image') {
                await saveOptimizedAsset('image', 'slides', filename, data);
            } else {
                await saveAsset('video', 'slides', filename, data);
            }

            const baseTitleFromFile = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
            const hasGenericTitle = !slide.title?.trim() || /^(Slide )?(Gambar|Video)(\s+#\d+)?$/i.test(slide.title.trim());

            onUpdate({
                ...slide,
                title: hasGenericTitle && baseTitleFromFile ? baseTitleFromFile : slide.title,
                content: filename,
                resolution: validation.resolution,
            });
            showToast('File berhasil diunggah', 'success');
        } catch (err) {
            console.error('Upload failed:', err);
            showToast('Gagal mengunggah file', 'error');
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const isFilteredByResolution = !isSlideWithinResolutionLimit(slide, maxVideoResolution);
    const defaultTitle =
        slide.type === 'text'
            ? slide.content || 'Slide Teks Kosong'
            : SLIDE_TYPE_TITLES[slide.type] || `${slide.type.replace('_', ' ')} slide`;
    const slideTitle = slide.title?.trim() || defaultTitle;

    return (
        <div className="bg-[var(--color-bg-primary)] rounded-xl border border-[var(--color-border)] overflow-hidden">
            {/* Header */}
            <div
                className="flex items-center justify-between p-3 cursor-pointer hover:bg-[var(--color-bg-secondary)]/50"
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div
                        className={`p-2 rounded-lg flex-shrink-0 ${
                            slide.type === 'text'
                                ? 'bg-blue-500/20 text-blue-400'
                                : slide.type === 'image'
                                  ? 'bg-emerald-500/20 text-emerald-400'
                                  : slide.type === 'video'
                                    ? 'bg-purple-500/20 text-purple-400'
                                    : slide.type === 'analog_clock'
                                      ? 'bg-amber-500/20 text-amber-400'
                                      : slide.type === 'welcome'
                                        ? 'bg-yellow-500/20 text-yellow-400'
                                        : 'bg-slate-500/20 text-slate-400'
                        }`}
                    >
                        {slide.type === 'text' && <FileText className="w-5 h-5" />}
                        {slide.type === 'image' && <ImageIcon className="w-5 h-5" />}
                        {slide.type === 'video' && <Video className="w-5 h-5" />}
                        {slide.type === 'analog_clock' && <Clock className="w-5 h-5" />}
                        {slide.type === 'welcome' && <Sparkles className="w-5 h-5" />}
                        {!['text', 'image', 'video', 'analog_clock', 'welcome'].includes(slide.type) && (
                            <div className="w-5 h-5 flex items-center justify-center">
                                {slide.type.includes('petugas') && <Users size={18} />}
                                {slide.type.includes('keuangan') && <Wallet size={18} />}
                                {slide.type.includes('takjil') && <UtensilsCrossed size={18} />}
                                {slide.type.includes('qurban') && <Book size={18} />}
                                {slide.type === 'ramadhan_jadwal' && <Clock size={16} />}
                                {slide.type === 'ramadhan_laporan_akhir' && <Wallet size={16} />}
                                {slide.type === 'online_finance' && <TrendingUp size={16} />}
                                {(slide.type === 'qr_infaq' || slide.type === 'qr_finance') && (
                                    <QrCode size={16} />
                                )}
                            </div>
                        )}
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-[var(--color-text-primary)] truncate">
                                {slideTitle}
                            </span>

                            <span className="font-mono text-[10px] px-1.5 py-0.5 bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded text-[var(--color-text-secondary)]">
                                ID: {slide.id}
                            </span>

                            {slide.resolution && (
                                <span className="text-[10px] px-1.5 py-0.5 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded text-[var(--color-text-secondary)]">
                                    {slide.resolution.width}x{slide.resolution.height}
                                </span>
                            )}

                            {isFilteredByResolution && (
                                <span className="text-[10px] px-1.5 py-0.5 bg-red-500/20 border border-red-500/50 rounded text-red-400 font-bold animate-pulse">
                                    Terfilter (Resolusi Tinggi)
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-[var(--color-text-secondary)]">
                            {slide.type} • {slide.duration}s • {slide.enabled ? 'Aktif' : 'Nonaktif'}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    {!isFirst && (
                        <button
                            type="button"
                            onClick={onMoveUp}
                            className="p-1.5 rounded hover:bg-white/10 text-[var(--color-text-secondary)]"
                        >
                            <ChevronUp size={16} />
                        </button>
                    )}
                    {!isLast && (
                        <button
                            type="button"
                            onClick={onMoveDown}
                            className="p-1.5 rounded hover:bg-white/10 text-[var(--color-text-secondary)]"
                        >
                            <ChevronDown size={16} />
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onDelete}
                        className="p-1.5 rounded hover:bg-red-500/20 text-red-400 ml-1"
                    >
                        <Trash2 size={16} />
                    </button>
                </div>
            </div>

            {isExpanded && (
                <div className="p-4 border-t border-[var(--color-border)] space-y-4 animate-slide-down">
                    {/* Identitas Slide: Nama/Judul & ID Slide */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 rounded-xl bg-[var(--color-bg-secondary)]/50 border border-[var(--color-border)]">
                        <div>
                            <label className="text-[11px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider block mb-1">
                                Nama / Judul Slide
                            </label>
                            <input
                                type="text"
                                value={slide.title || ''}
                                onChange={(e) => onUpdate({ ...slide, title: e.target.value })}
                                placeholder={defaultTitle}
                                aria-label="Nama / Judul Slide"
                                className="w-full px-3 py-1.5 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg text-sm text-[var(--color-text-primary)] font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
                            />
                            <p className="text-[10px] text-[var(--color-text-secondary)] mt-1">
                                Ditampilkan di daftar slide &amp; checklist Group Slide.
                            </p>
                        </div>

                        <div>
                            <label className="text-[11px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider block mb-1">
                                ID Slide
                            </label>
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={idDraft}
                                    onChange={(e) => {
                                        setIdDraft(e.target.value);
                                        setIdError(null);
                                    }}
                                    onBlur={commitIdChange}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            commitIdChange();
                                        }
                                    }}
                                    placeholder="contoh: promo_ramadhan"
                                    aria-label="ID Slide"
                                    className="flex-1 px-3 py-1.5 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg text-xs font-mono text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
                                />
                                {idDraft !== slide.id && (
                                    <button
                                        type="button"
                                        onClick={commitIdChange}
                                        className="px-2.5 py-1.5 rounded-lg bg-[var(--color-accent)] text-white text-xs font-bold shrink-0"
                                    >
                                        Terapkan
                                    </button>
                                )}
                            </div>
                            {idError ? (
                                <p className="text-[10px] text-red-400 font-semibold mt-1">{idError}</p>
                            ) : (
                                <p className="text-[10px] text-[var(--color-text-secondary)] mt-1">
                                    Gunakan huruf, angka, _ atau - (otomatis sinkron ke group saat disimpan).
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={slide.enabled}
                                onChange={(e) => onUpdate({ ...slide, enabled: e.target.checked })}
                                className="w-4 h-4 rounded accent-[var(--color-accent)]"
                            />
                            <span className="text-sm font-medium">Aktifkan Slide</span>
                        </label>
                        <div className="w-px h-4 bg-[var(--color-border)] lg:block hidden" />
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-[var(--color-text-secondary)]">Durasi:</span>
                            <div className="flex items-center gap-1">
                                <input
                                    type="number"
                                    min="1"
                                    value={slide.duration}
                                    onChange={(e) =>
                                        onUpdate({ ...slide, duration: parseInt(e.target.value) || 10 })
                                    }
                                    className="w-16 px-2 py-1 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded text-sm text-center"
                                />
                                <span className="text-xs text-[var(--color-text-secondary)]">dtk</span>
                            </div>
                        </div>
                    </div>

                    {slide.type === 'welcome' && (
                        <div className="space-y-4 pt-4 border-t border-[var(--color-border)]/50">
                            <div>
                                <label className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1">
                                    Teks Sambutan (Mendukung placeholder {'{{Nama Masjid}}'} dan {'{{Alamat Masjid}}'}):
                                </label>
                                <textarea
                                    value={slide.content}
                                    onChange={(e) => onUpdate({ ...slide, content: e.target.value })}
                                    placeholder="SELAMAT DATANG DI MASJID {{Nama Masjid}}&#10;{{Alamat Masjid}}&#10;SELAMA BERADA DI DALAM MASJID&#10;HARAP TENANG DAN KHIDMAT"
                                    rows={4}
                                    className="w-full px-4 py-3 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] text-[var(--color-text-primary)] outline-none focus:ring-2 focus:ring-[var(--color-accent)] font-mono text-sm leading-relaxed"
                                />
                            </div>
                            <div className="p-3 bg-emerald-950/40 rounded-xl border border-emerald-500/30 text-xs text-emerald-300">
                                💡 <strong>Tips:</strong> Baris 1: Judul Sambutan, Baris 2: Alamat, Baris 3 &amp; 4: Pesan adab/ketertiban masjid.
                            </div>
                        </div>
                    )}

                    {slide.type === 'analog_clock' && (
                        <div className="p-4 bg-amber-950/30 rounded-xl border border-amber-500/30 text-xs text-amber-200 flex items-center gap-3">
                            <Clock className="w-8 h-8 text-amber-400 flex-shrink-0" />
                            <div>
                                <p className="font-bold">Jam Analog Besar</p>
                                <p className="opacity-80">
                                    Menampilkan jam analog berornamen emas &amp; hijau zamrud dengan jarum jam, menit, dan detik real-time.
                                </p>
                            </div>
                        </div>
                    )}

                    {slide.type === 'text' && (
                        <div className="space-y-4 pt-4 border-t border-[var(--color-border)]/50">
                            <textarea
                                value={slide.content}
                                onChange={(e) => onUpdate({ ...slide, content: e.target.value })}
                                placeholder="Tulis teks slide di sini..."
                                rows={3}
                                className="w-full px-4 py-3 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] text-[var(--color-text-primary)] outline-none focus:ring-2 focus:ring-[var(--color-accent)] transition-all"
                            />

                            <div className="flex flex-wrap items-center gap-2 p-2 bg-[var(--color-bg-secondary)]/50 rounded-xl border border-[var(--color-border)] text-[var(--color-text-primary)]">
                                <button
                                    type="button"
                                    onClick={() => updateTextStyle({ bold: !textStyle.bold })}
                                    className={`p-2 rounded-lg ${
                                        textStyle.bold
                                            ? 'bg-[var(--color-accent)] text-white'
                                            : 'text-[var(--color-text-secondary)] hover:bg-white/10'
                                    }`}
                                >
                                    <Bold size={18} />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => updateTextStyle({ italic: !textStyle.italic })}
                                    className={`p-2 rounded-lg ${
                                        textStyle.italic
                                            ? 'bg-[var(--color-accent)] text-white'
                                            : 'text-[var(--color-text-secondary)] hover:bg-white/10'
                                    }`}
                                >
                                    <Italic size={18} />
                                </button>
                                <div className="w-px h-6 bg-[var(--color-border)] mx-1" />
                                <button
                                    type="button"
                                    onClick={() => updateTextStyle({ textAlign: 'left' })}
                                    className={`p-2 rounded-lg ${
                                        textStyle.textAlign === 'left'
                                            ? 'bg-[var(--color-accent)] text-white'
                                            : 'text-[var(--color-text-secondary)] hover:bg-white/10'
                                    }`}
                                >
                                    <AlignLeft size={18} />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => updateTextStyle({ textAlign: 'center' })}
                                    className={`p-2 rounded-lg ${
                                        textStyle.textAlign === 'center'
                                            ? 'bg-[var(--color-accent)] text-white'
                                            : 'text-[var(--color-text-secondary)] hover:bg-white/10'
                                    }`}
                                >
                                    <AlignCenter size={18} />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => updateTextStyle({ textAlign: 'right' })}
                                    className={`p-2 rounded-lg ${
                                        textStyle.textAlign === 'right'
                                            ? 'bg-[var(--color-accent)] text-white'
                                            : 'text-[var(--color-text-secondary)] hover:bg-white/10'
                                    }`}
                                >
                                    <AlignRight size={18} />
                                </button>
                                <div className="w-px h-6 bg-[var(--color-border)] mx-1" />
                                <select
                                    value={textStyle.fontSize}
                                    onChange={(e) => updateTextStyle({ fontSize: e.target.value as FontSize })}
                                    className="bg-transparent text-sm py-1 outline-none"
                                >
                                    {FONT_SIZES.map((s) => (
                                        <option key={s} value={s}>
                                            {s.toUpperCase()}
                                        </option>
                                    ))}
                                </select>
                                <div className="w-px h-6 bg-[var(--color-border)] mx-1" />
                                <div className="flex items-center gap-2">
                                    <Palette size={16} className="text-[var(--color-text-secondary)]" />
                                    <input
                                        type="color"
                                        value={textStyle.fontColor}
                                        onChange={(e) => updateTextStyle({ fontColor: e.target.value })}
                                        className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                                    />
                                </div>
                            </div>

                            <div className="p-4 bg-[var(--color-bg-secondary)]/50 rounded-xl border border-[var(--color-border)]/30">
                                <p className="text-[10px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2 flex items-center gap-1">
                                    <Eye size={12} /> Pratinjau
                                </p>
                                <div className="min-h-[60px] flex items-center justify-center bg-black/20 rounded-lg overflow-hidden p-4">
                                    <p
                                        className={`
                                            ${FONT_SIZE_CLASSES[textStyle.fontSize]}
                                            ${FONT_FAMILY_CLASSES[textStyle.fontFamily as FontFamily] || 'font-roboto'}
                                            ${TEXT_ALIGN_CLASSES[textStyle.textAlign as TextAlign] || 'text-center'}
                                            ${textStyle.bold ? 'font-bold' : ''}
                                            ${textStyle.italic ? 'italic' : ''}
                                            transition-all duration-300
                                        `}
                                        style={{ color: textStyle.fontColor }}
                                    >
                                        {slide.content || 'Teks Pratinjau...'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {(slide.type === 'image' || slide.type === 'video') && (
                        <div className="space-y-4 pt-4 border-t border-[var(--color-border)]/50">
                            <div className="flex items-center gap-4">
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept={slide.type === 'image' ? 'image/*' : 'video/*'}
                                    onChange={handleFileUpload}
                                    className="hidden"
                                />
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isUploading}
                                    className="px-6 py-2.5 bg-gradient-to-r from-[var(--color-accent)] to-[var(--color-accent-hover)] text-white font-bold rounded-xl shadow-lg hover:shadow-[var(--color-accent)]/20 transition-all flex items-center gap-2 active:scale-95 disabled:opacity-50"
                                >
                                    {isUploading ? (
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                    ) : (
                                        <Upload className="w-5 h-5" />
                                    )}
                                    Upload {slide.type === 'image' ? 'Gambar' : 'Video'}
                                </button>
                                {slide.content && (
                                    <span className="text-xs text-[var(--color-text-secondary)] truncate flex-1">
                                        File: {slide.content}
                                    </span>
                                )}
                            </div>
                            <SlideMediaPreview slide={slide} />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
