/**
 * Slide Settings Form Component
 * Manage slideshow content: text (with rich formatting), images, videos
 */

import { useState, useEffect, useRef } from 'react';
import {
    Trash2, ChevronUp, ChevronDown, Upload, Loader2,
    Bold, Italic, AlignLeft, AlignCenter, AlignRight,
    ImageIcon, Video, FileText, Users, Wallet, UtensilsCrossed, Book, Clock, TrendingUp, QrCode, Palette, Eye, Sparkles
} from 'lucide-react';
import {
    Slide,
    SlideType,
    TextStyle,
    TextAlign,
    FontFamily,
    FontSize,
    SlideSettings,
    DEFAULT_SLIDE_SETTINGS,
    DEFAULT_TEXT_STYLE,
    FONT_SIZE_CLASSES,
    FONT_FAMILY_CLASSES,
    TEXT_ALIGN_CLASSES,
} from '../../types/appState';
import { useAppState } from '../../contexts/AppStateContext';
import { useToast } from '../../contexts/ToastContext';
import { saveAsset, saveOptimizedAsset, getAssetFileUrl, getAssetPath, validateMediaFile } from '../../utils/assetManager';
import { readFile } from '@tauri-apps/plugin-fs';

// Generate unique ID
const generateId = () => `slide_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

// Font size options
const FONT_SIZES: FontSize[] = ['base', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl'];


interface SlideEditorProps {
    slide: Slide;
    onUpdate: (slide: Slide) => void;
    onDelete: () => void;
    onMoveUp?: () => void;
    onMoveDown?: () => void;
    isFirst: boolean;
    isLast: boolean;
    maxVideoResolution?: '720p' | '1080p' | '4k' | 'unlimited';
}

// Media Preview Component
const MediaPreview = ({ slide }: { slide: Slide }) => {
    const [url, setUrl] = useState<string | null>(null);
    const [isFallback, setIsFallback] = useState(false);

    useEffect(() => {
        let active = true;
        const loadUrl = async () => {
            if (!slide.content) return;
            // If already a full URL or blob, use it
            if (slide.content.startsWith('http') || slide.content.startsWith('blob:')) {
                setUrl(slide.content);
                return;
            }

            // Start with Streaming URL
            try {
                const fileUrl = await getAssetFileUrl(
                    slide.type === 'image' ? 'image' : 'video',
                    'slides',
                    slide.content
                );
                if (active) {
                    setUrl(fileUrl);
                    setIsFallback(false);
                }
            } catch (err) {
                console.error("Error loading preview:", err);
            }
        };
        loadUrl();
        return () => { active = false; };
    }, [slide.content, slide.type]);

    useEffect(() => {
        const currentUrl = url;
        return () => {
            if (currentUrl?.startsWith('blob:')) {
                URL.revokeObjectURL(currentUrl);
            }
        };
    }, [url]);

    const handleLoadError = async () => {
        if (isFallback || !slide.content) return; // Prevent infinite loop

        console.warn("Preview load failed (Stream), attempting fallback...", slide.content);
        try {
            const path = await getAssetPath(slide.type === 'image' ? 'image' : 'video', 'slides', slide.content);
            const data = await readFile(path);
            const mimeType = slide.type === 'image'
                ? (slide.content.endsWith('.png') ? 'image/png' : 'image/jpeg')
                : 'video/mp4';

            const blob = new Blob([data], { type: mimeType });
            const blobUrl = URL.createObjectURL(blob);

            setUrl(blobUrl);
            setIsFallback(true);
            console.log("Fallback preview loaded:", blobUrl);
        } catch (err) {
            console.error("Fallback preview failed:", err);
        }
    };

    if (!slide.content || !url) return null;

    return (
        <div className="p-2 bg-[var(--color-bg-secondary)]/50 rounded-lg">
            {slide.type === 'image' ? (
                <img
                    src={url}
                    alt="Preview"
                    className="max-h-32 rounded border border-[var(--color-border)]"
                    onError={handleLoadError}
                />
            ) : (
                <video
                    src={url}
                    className="max-h-32 rounded border border-[var(--color-border)]"
                    controls
                    onError={handleLoadError}
                />
            )}
            {isFallback && <span className="text-[10px] text-yellow-500">Mode Kompatibilitas (Blob)</span>}
        </div>
    );
};

/**
 * Individual Slide Editor
 */
const SlideEditor = ({ slide, onUpdate, onDelete, onMoveUp, onMoveDown, isFirst, isLast, maxVideoResolution = '1080p' }: SlideEditorProps) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { showToast } = useToast();
    const textStyle = slide.textStyle || DEFAULT_TEXT_STYLE;

    const updateTextStyle = (updates: Partial<TextStyle>) => {
        onUpdate({
            ...slide,
            textStyle: { ...textStyle, ...updates }
        });
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        try {
            // Validate & Get Resolution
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

            onUpdate({ 
                ...slide, 
                content: filename,
                resolution: validation.resolution 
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

    return (
        <div className="bg-[var(--color-bg-primary)] rounded-xl border border-[var(--color-border)] overflow-hidden">
            {/* Header / Clickable Area */}
            <div
                className="flex items-center justify-between p-3 cursor-pointer hover:bg-[var(--color-bg-secondary)]/50"
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                    {/* Status & Type Icon */}
                    <div className={`p-2 rounded-lg flex-shrink-0
                        ${slide.type === 'text' ? 'bg-blue-500/20 text-blue-400' :
                            slide.type === 'image' ? 'bg-emerald-500/20 text-emerald-400' :
                                slide.type === 'video' ? 'bg-purple-500/20 text-purple-400' :
                                    slide.type === 'analog_clock' ? 'bg-amber-500/20 text-amber-400' :
                                        slide.type === 'welcome' ? 'bg-yellow-500/20 text-yellow-400' :
                                            'bg-slate-500/20 text-slate-400'}`}>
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
                                {(slide.type === 'qr_infaq' || slide.type === 'qr_finance' || slide.type === 'qr_jumat') && <QrCode size={16} />}
                            </div>
                        )}
                    </div>

                    {/* Preview info */}
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-[var(--color-text-primary)] capitalize truncate">
                                {slide.type === 'text' ? (slide.content || 'Slide Teks Kosong') :
                                    slide.type === 'analog_clock' ? 'Jam Analog Besar' :
                                        slide.type === 'welcome' ? 'Ucapan Selamat Datang di Masjid' :
                                            slide.type === 'jumat_petugas' ? 'Petugas Jum\'at' :
                                                slide.type === 'jumat_keuangan' ? 'Kas Infaq Jum\'at' :
                                                    slide.type === 'qr_jumat' ? 'QR Kas Jum\'at (Offline)' :
                                                        slide.type === 'ramadhan_petugas' ? 'Petugas Tarawih' :
                                                            slide.type === 'ramadhan_keuangan' ? 'Keuangan Ramadhan' :
                                                                slide.type === 'ramadhan_takjil' ? 'Daftar Ta\'jil' :
                                                                    slide.type === 'idulfitri_petugas' ? 'Petugas Idul Fitri' :
                                                                        slide.type === 'iduladha_petugas' ? 'Petugas Idul Adha' :
                                                                            slide.type === 'iduladha_qurban' ? 'Daftar Qurban' :
                                                                                slide.type === 'ramadhan_jadwal' ? 'Jadwal Ramadhan' :
                                                                                    slide.type === 'ramadhan_laporan_akhir' ? 'Laporan Akhir Ramadhan' :
                                                                                        slide.type === 'online_finance' ? 'Kas Umum Masjid (Google Sheets)' :
                                                                                            slide.type === 'qr_infaq' ? 'QR Code Infaq' :
                                                                                                slide.type === 'qr_finance' ? 'QR Code Kas Online' :
                                                                                                    `${slide.type.replace('_', ' ')} slide`}
                            </span>
                            
                            {slide.resolution && (
                                <span className="text-[10px] px-1.5 py-0.5 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded text-[var(--color-text-secondary)]">
                                    {slide.resolution.width}x{slide.resolution.height}
                                </span>
                            )}

                            {/* Filtering Status Indicator */}
                            {(slide.type === 'video' || slide.type === 'image') && slide.resolution && maxVideoResolution !== 'unlimited' && (() => {
                                const maxH = maxVideoResolution === '720p' ? 720 : maxVideoResolution === '1080p' ? 1080 : 2160;
                                const maxW = maxVideoResolution === '720p' ? 1280 : maxVideoResolution === '1080p' ? 1920 : 3840;
                                if (slide.resolution.height > maxH * 1.1 || slide.resolution.width > maxW * 1.1) {
                                    return (
                                        <span className="text-[10px] px-1.5 py-0.5 bg-red-500/20 border border-red-500/50 rounded text-red-400 font-bold animate-pulse">
                                            Terfilter (Resolusi Tinggi)
                                        </span>
                                    );
                                }
                                return null;
                            })()}
                        </div>
                        <p className="text-xs text-[var(--color-text-secondary)]">
                            {slide.duration}s • {slide.enabled ? 'Aktif' : 'Nonaktif'}
                        </p>
                    </div>
                </div>

                {/* Quick Actions */}
                <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                    {!isFirst && (
                        <button onClick={onMoveUp} className="p-1.5 rounded hover:bg-white/10 text-[var(--color-text-secondary)]">
                            <ChevronUp size={16} />
                        </button>
                    )}
                    {!isLast && (
                        <button onClick={onMoveDown} className="p-1.5 rounded hover:bg-white/10 text-[var(--color-text-secondary)]">
                            <ChevronDown size={16} />
                        </button>
                    )}
                    <button onClick={onDelete} className="p-1.5 rounded hover:bg-red-500/20 text-red-400">
                        <Trash2 size={16} />
                    </button>
                </div>
            </div>

            {/* Expanded Content Editor */}
            {isExpanded && (
                <div className="p-4 border-t border-[var(--color-border)] space-y-4 animate-slide-down">
                    {/* Basic Controls */}
                    <div className="flex flex-wrap items-center gap-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={slide.enabled}
                                onChange={e => onUpdate({ ...slide, enabled: e.target.checked })}
                                className="w-4 h-4 rounded accent-[var(--color-accent)]"
                            />
                            <span className="text-sm font-medium">Aktifkan Slide</span>
                        </label>
                        <div className="w-px h-4 bg-[var(--color-border)] lg:block hidden" />
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={slide.showInFullscreen !== false}
                                onChange={e => onUpdate({ ...slide, showInFullscreen: e.target.checked })}
                                className="w-4 h-4 rounded accent-purple-500"
                            />
                            <span className="text-sm">Fullscreen Slide</span>
                        </label>
                        <div className="w-px h-4 bg-[var(--color-border)] lg:block hidden" />
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={slide.showInArea !== false}
                                onChange={e => onUpdate({ ...slide, showInArea: e.target.checked })}
                                className="w-4 h-4 rounded accent-blue-500"
                            />
                            <span className="text-sm">Layar Utama (Area)</span>
                        </label>
                        <div className="w-px h-4 bg-[var(--color-border)] lg:block hidden" />
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-[var(--color-text-secondary)]">Durasi:</span>
                            <div className="flex items-center gap-1">
                                <input
                                    type="number"
                                    min="1"
                                    value={slide.duration}
                                    onChange={e => onUpdate({ ...slide, duration: parseInt(e.target.value) || 10 })}
                                    className="w-16 px-2 py-1 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded text-sm text-center"
                                />
                                <span className="text-xs text-[var(--color-text-secondary)]">dtk</span>
                            </div>
                        </div>
                    </div>

                    {/* Mode Display Selection */}
                    <div className="pt-4 border-t border-[var(--color-border)]/50">
                        <span className="text-[10px] font-bold text-[var(--color-text-secondary)] uppercase tracking-[0.2em] block mb-3">Tampilkan di Mode:</span>
                        <div className="flex flex-wrap gap-4">
                            {(['text', 'image', 'video', 'welcome', 'analog_clock'].includes(slide.type) || slide.type.startsWith('ramadhan_') || ['online_finance', 'qr_infaq', 'qr_finance', 'qr_jumat'].includes(slide.type)) && (
                                <label className="flex items-center gap-2 cursor-pointer group">
                                    <input
                                        type="checkbox"
                                        checked={slide.showInRamadhan}
                                        onChange={e => onUpdate({ ...slide, showInRamadhan: e.target.checked })}
                                        className="w-4 h-4 rounded accent-emerald-500"
                                    />
                                    <span className="text-sm group-hover:text-emerald-400 transition-colors">Ramadhan</span>
                                </label>
                            )}
                            {(['text', 'image', 'video', 'idulfitri_petugas', 'welcome', 'analog_clock'].includes(slide.type) || slide.type === 'ramadhan_laporan_akhir' || ['online_finance', 'qr_infaq', 'qr_finance', 'qr_jumat'].includes(slide.type)) && (
                                <label className="flex items-center gap-2 cursor-pointer group">
                                    <input
                                        type="checkbox"
                                        checked={slide.showInIdulFitri}
                                        onChange={e => onUpdate({ ...slide, showInIdulFitri: e.target.checked })}
                                        className="w-4 h-4 rounded accent-indigo-500"
                                    />
                                    <span className="text-sm group-hover:text-indigo-400 transition-colors">Idul Fitri</span>
                                </label>
                            )}
                            {(['text', 'image', 'video', 'iduladha_petugas', 'iduladha_qurban', 'welcome', 'analog_clock'].includes(slide.type) || ['online_finance', 'qr_infaq', 'qr_finance', 'qr_jumat'].includes(slide.type)) && (
                                <label className="flex items-center gap-2 cursor-pointer group">
                                    <input
                                        type="checkbox"
                                        checked={slide.showInIdulAdha}
                                        onChange={e => onUpdate({ ...slide, showInIdulAdha: e.target.checked })}
                                        className="w-4 h-4 rounded accent-amber-500"
                                    />
                                    <span className="text-sm group-hover:text-amber-400 transition-colors">Idul Adha</span>
                                </label>
                            )}
                            {(['text', 'image', 'video', 'jumat_petugas', 'jumat_keuangan', 'qr_jumat', 'welcome', 'analog_clock'].includes(slide.type) || ['online_finance', 'qr_infaq', 'qr_finance'].includes(slide.type)) && (
                                <label className="flex items-center gap-2 cursor-pointer group">
                                    <input
                                        type="checkbox"
                                        checked={slide.showInJumat}
                                        onChange={e => onUpdate({ ...slide, showInJumat: e.target.checked })}
                                        className="w-4 h-4 rounded accent-cyan-500"
                                    />
                                    <span className="text-sm group-hover:text-cyan-400 transition-colors">Jum'at</span>
                                </label>
                            )}
                        </div>
                    </div>

                    {/* Welcome Slide Editor */}
                    {slide.type === 'welcome' && (
                        <div className="space-y-4 pt-4 border-t border-[var(--color-border)]/50">
                            <div>
                                <label className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1">
                                    Teks Sambutan (Mendukung placeholder {'{{Nama Masjid}}'} dan {'{{Alamat Masjid}}'}):
                                </label>
                                <textarea
                                    value={slide.content}
                                    onChange={e => onUpdate({ ...slide, content: e.target.value })}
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

                    {/* Analog Clock Slide Editor */}
                    {slide.type === 'analog_clock' && (
                        <div className="p-4 bg-amber-950/30 rounded-xl border border-amber-500/30 text-xs text-amber-200 flex items-center gap-3">
                            <Clock className="w-8 h-8 text-amber-400 flex-shrink-0" />
                            <div>
                                <p className="font-bold">Jam Analog Besar</p>
                                <p className="opacity-80">Menampilkan jam analog berornamen emas &amp; hijau zamrud dengan jarum jam, menit, dan detik real-time.</p>
                            </div>
                        </div>
                    )}

                    {/* Text Slide Editor */}
                    {slide.type === 'text' && (
                        <div className="space-y-4 pt-4 border-t border-[var(--color-border)]/50">
                            <textarea
                                value={slide.content}
                                onChange={e => onUpdate({ ...slide, content: e.target.value })}
                                placeholder="Tulis teks slide di sini..."
                                rows={3}
                                className="w-full px-4 py-3 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] text-[var(--color-text-primary)] outline-none focus:ring-2 focus:ring-[var(--color-accent)] transition-all"
                            />

                            {/* Toolbar & Formatting */}
                            <div className="flex flex-wrap items-center gap-2 p-2 bg-[var(--color-bg-secondary)]/50 rounded-xl border border-[var(--color-border)] text-[var(--color-text-primary)]">
                                <button onClick={() => updateTextStyle({ bold: !textStyle.bold })} className={`p-2 rounded-lg ${textStyle.bold ? 'bg-[var(--color-accent)] text-white' : 'text-[var(--color-text-secondary)] hover:bg-white/10'}`}><Bold size={18} /></button>
                                <button onClick={() => updateTextStyle({ italic: !textStyle.italic })} className={`p-2 rounded-lg ${textStyle.italic ? 'bg-[var(--color-accent)] text-white' : 'text-[var(--color-text-secondary)] hover:bg-white/10'}`}><Italic size={18} /></button>
                                <div className="w-px h-6 bg-[var(--color-border)] mx-1" />
                                <button onClick={() => updateTextStyle({ textAlign: 'left' })} className={`p-2 rounded-lg ${textStyle.textAlign === 'left' ? 'bg-[var(--color-accent)] text-white' : 'text-[var(--color-text-secondary)] hover:bg-white/10'}`}><AlignLeft size={18} /></button>
                                <button onClick={() => updateTextStyle({ textAlign: 'center' })} className={`p-2 rounded-lg ${textStyle.textAlign === 'center' ? 'bg-[var(--color-accent)] text-white' : 'text-[var(--color-text-secondary)] hover:bg-white/10'}`}><AlignCenter size={18} /></button>
                                <button onClick={() => updateTextStyle({ textAlign: 'right' })} className={`p-2 rounded-lg ${textStyle.textAlign === 'right' ? 'bg-[var(--color-accent)] text-white' : 'text-[var(--color-text-secondary)] hover:bg-white/10'}`}><AlignRight size={18} /></button>
                                <div className="w-px h-6 bg-[var(--color-border)] mx-1" />
                                <select value={textStyle.fontSize} onChange={e => updateTextStyle({ fontSize: e.target.value as FontSize })} className="bg-transparent text-sm py-1 outline-none">
                                    {FONT_SIZES.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                                </select>
                                <div className="w-px h-6 bg-[var(--color-border)] mx-1" />
                                <div className="flex items-center gap-2">
                                    <Palette size={16} className="text-[var(--color-text-secondary)]" />
                                    <input type="color" value={textStyle.fontColor} onChange={e => updateTextStyle({ fontColor: e.target.value })} className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0" />
                                </div>
                            </div>

                            {/* Preview */}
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

                    {/* Media Upload Editor */}
                    {(slide.type === 'image' || slide.type === 'video') && (
                        <div className="space-y-4 pt-4 border-t border-[var(--color-border)]/50">
                            <div className="flex items-center gap-4">
                                <input ref={fileInputRef} type="file" accept={slide.type === 'image' ? 'image/*' : 'video/*'} onChange={handleFileUpload} className="hidden" />
                                <button 
                                    onClick={() => fileInputRef.current?.click()} 
                                    disabled={isUploading} 
                                    className="px-6 py-2.5 bg-gradient-to-r from-[var(--color-accent)] to-[var(--color-accent-hover)] text-white font-bold rounded-xl shadow-lg hover:shadow-[var(--color-accent)]/20 transition-all flex items-center gap-2 active:scale-95 disabled:opacity-50"
                                >
                                    {isUploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
                                    Upload {slide.type === 'image' ? 'Gambar' : 'Video'}
                                </button>
                                {slide.content && (
                                    <span className="text-xs text-[var(--color-text-secondary)] truncate flex-1">
                                        File: {slide.content}
                                    </span>
                                )}
                            </div>
                            <MediaPreview slide={slide} />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

/**
 * Main Slide Settings Form
 */
const SlideSettingsForm = () => {
    const { settings: globalSettings, setSettings: setGlobalSettings } = useAppState();
    const { showToast } = useToast();
    const [settings, setSettings] = useState<SlideSettings>(globalSettings.slides || DEFAULT_SLIDE_SETTINGS);
    const [isSaving, setIsSaving] = useState(false);

    // Sync with global settings if they change from external source (like remote)
    useEffect(() => {
        setSettings(globalSettings.slides || DEFAULT_SLIDE_SETTINGS);
    }, [globalSettings.slides]);

    // Save settings
    const handleSave = async () => {
        setIsSaving(true);
        try {
            await setGlobalSettings({
                ...globalSettings,
                slides: settings
            });
            // Show feedback
            showToast('Pengaturan Slideshow berhasil disimpan', 'success');
        } catch (err) {
            console.error('Failed to save slides:', err);
            showToast('Gagal menyimpan pengaturan', 'error');
        } finally {
            setIsSaving(false);
        }
    };

    // Add new slide
    const addSlide = (type: SlideType) => {
        const newSlide: Slide = {
            id: generateId(),
            type,
            content: type === 'welcome'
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
        setSettings((prev: SlideSettings) => ({
            ...prev,
            slides: [...prev.slides, newSlide]
        }));
    };

    // Update slide
    const updateSlide = (index: number, slide: Slide) => {
        setSettings((prev: SlideSettings) => ({
            ...prev,
            slides: prev.slides.map((s: Slide, i: number) => i === index ? slide : s)
        }));
    };

    // Delete slide
    const deleteSlide = (index: number) => {
        if (!confirm('Hapus slide ini?')) return;
        setSettings((prev: SlideSettings) => ({
            ...prev,
            slides: prev.slides.filter((_: Slide, i: number) => i !== index)
        }));
    };

    // Move slide
    const moveSlide = (index: number, direction: 'up' | 'down') => {
        const newIndex = direction === 'up' ? index - 1 : index + 1;
        setSettings((prev: SlideSettings) => {
            const slides = [...prev.slides];
            [slides[index], slides[newIndex]] = [slides[newIndex], slides[index]];
            return { ...prev, slides };
        });
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-1">
                        Pengaturan Slideshow
                    </h3>
                    <p className="text-sm text-[var(--color-text-secondary)] opacity-70">
                        Kelola konten slide dan konfigurasi mode standby
                    </p>
                </div>
            </div>

            <div className="space-y-6 animate-fade-in">
                {/* Global Settings */}
                <div className="flex flex-wrap items-center gap-4 p-4 bg-[var(--color-bg-secondary)] rounded-xl border border-[var(--color-border)]">
                    <label className="flex items-center gap-2 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={settings.autoPlay}
                            onChange={e => setSettings((prev: SlideSettings) => ({ ...prev, autoPlay: e.target.checked }))}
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
                            onChange={e => setSettings((prev: SlideSettings) => ({ ...prev, defaultDuration: parseInt(e.target.value) || 10 }))}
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
                            onChange={e => setSettings((prev: SlideSettings) => ({ ...prev, maxVideoResolution: e.target.value as any }))}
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
                    <span className="text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">Tambah Slide Dasar:</span>
                    <div className="flex flex-wrap gap-2">
                        <button
                            onClick={() => addSlide('text')}
                            className="flex items-center gap-2 px-4 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-xl transition-all border border-blue-500/20 active:scale-95"
                        >
                            <FileText className="w-4 h-4" />
                            <span className="text-sm font-bold">Teks</span>
                        </button>
                        <button
                            onClick={() => addSlide('image')}
                            className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-xl transition-all border border-emerald-500/20 active:scale-95"
                        >
                            <ImageIcon className="w-4 h-4" />
                            <span className="text-sm font-bold">Gambar</span>
                        </button>
                        <button
                            onClick={() => addSlide('video')}
                            className="flex items-center gap-2 px-4 py-2 bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 rounded-xl transition-all border border-purple-500/20 active:scale-95"
                        >
                            <Video className="w-4 h-4" />
                            <span className="text-sm font-bold">Video</span>
                        </button>
                    </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-[var(--color-border)]/50">
                    <span className="text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">Tambah Slide Sistem:</span>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        <button onClick={() => addSlide('welcome')} className="flex items-center gap-2 px-3 py-2 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 rounded-lg transition-all border border-yellow-500/20 text-xs font-bold">
                            <Sparkles size={14} /> Sambutan Masjid
                        </button>
                        <button onClick={() => addSlide('analog_clock')} className="flex items-center gap-2 px-3 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 rounded-lg transition-all border border-amber-500/20 text-xs font-bold">
                            <Clock size={14} /> Jam Analog
                        </button>
                        <button onClick={() => addSlide('jumat_petugas')} className="flex items-center gap-2 px-3 py-2 bg-slate-500/10 hover:bg-slate-500/20 text-slate-300 rounded-lg transition-all border border-slate-500/20 text-xs font-bold">
                            <Users size={14} /> Petugas Jum'at
                        </button>
                        <button onClick={() => addSlide('jumat_keuangan')} className="flex items-center gap-2 px-3 py-2 bg-slate-500/10 hover:bg-slate-500/20 text-slate-300 rounded-lg transition-all border border-slate-500/20 text-xs font-bold">
                            <Wallet size={14} /> Kas Infaq Jum'at
                        </button>
                        <button onClick={() => addSlide('ramadhan_petugas')} className="flex items-center gap-2 px-3 py-2 bg-slate-500/10 hover:bg-slate-500/20 text-slate-300 rounded-lg transition-all border border-slate-500/20 text-xs font-bold">
                            <Users size={14} /> Petugas Ramadhan
                        </button>
                        <button onClick={() => addSlide('ramadhan_keuangan')} className="flex items-center gap-2 px-3 py-2 bg-slate-500/10 hover:bg-slate-500/20 text-slate-300 rounded-lg transition-all border border-slate-500/20 text-xs font-bold">
                            <Wallet size={14} /> Keuangan Ramadhan
                        </button>
                        <button onClick={() => addSlide('ramadhan_takjil')} className="flex items-center gap-2 px-3 py-2 bg-slate-500/10 hover:bg-slate-500/20 text-slate-300 rounded-lg transition-all border border-slate-500/20 text-xs font-bold">
                            <UtensilsCrossed size={14} /> Ta'jil
                        </button>
                        <button onClick={() => addSlide('idulfitri_petugas')} className="flex items-center gap-2 px-3 py-2 bg-slate-500/10 hover:bg-slate-500/20 text-slate-300 rounded-lg transition-all border border-slate-500/20 text-xs font-bold">
                            <Users size={14} /> Petugas Idul Fitri
                        </button>
                        <button onClick={() => addSlide('iduladha_petugas')} className="flex items-center gap-2 px-3 py-2 bg-slate-500/10 hover:bg-slate-500/20 text-slate-300 rounded-lg transition-all border border-slate-500/20 text-xs font-bold">
                            <Users size={14} /> Petugas Idul Adha
                        </button>
                        <button onClick={() => addSlide('iduladha_qurban')} className="flex items-center gap-2 px-3 py-2 bg-slate-500/10 hover:bg-slate-500/20 text-slate-300 rounded-lg transition-all border border-slate-500/20 text-xs font-bold">
                            <Book size={14} /> Daftar Qurban
                        </button>
                        <button onClick={() => addSlide('ramadhan_jadwal')} className="flex items-center gap-2 px-3 py-2 bg-slate-500/10 hover:bg-slate-500/20 text-slate-300 rounded-lg transition-all border border-slate-500/20 text-xs font-bold">
                            <Clock size={14} /> Jadwal Ramadhan
                        </button>
                        <button onClick={() => addSlide('ramadhan_laporan_akhir')} className="flex items-center gap-2 px-3 py-2 bg-slate-500/10 hover:bg-slate-500/20 text-slate-300 rounded-lg transition-all border border-slate-500/20 text-xs font-bold">
                            <Wallet size={14} /> Laporan Akhir
                        </button>
                        <button onClick={() => addSlide('online_finance')} className="flex items-center gap-2 px-3 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-lg transition-all border border-emerald-500/20 text-xs font-bold">
                            <TrendingUp size={14} /> Kas Umum (Online)
                        </button>
                        <button onClick={() => addSlide('qr_infaq')} className="flex items-center gap-2 px-3 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-all border border-blue-500/20 text-xs font-bold">
                            <QrCode size={14} /> QR Infaq
                        </button>
                        <button onClick={() => addSlide('qr_jumat')} className="flex items-center gap-2 px-3 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 rounded-lg transition-all border border-emerald-500/20 text-xs font-bold">
                            <QrCode size={14} /> QR Kas Jum'at
                        </button>
                        <button onClick={() => addSlide('qr_finance')} className="flex items-center gap-2 px-3 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-all border border-blue-500/20 text-xs font-bold">
                            <QrCode size={14} /> QR Kas Online
                        </button>
                    </div>
                </div>

                {/* Slides List */}
                {settings.slides.length === 0 ? (
                    <div className="text-center py-16 bg-[var(--color-bg-secondary)]/30 rounded-3xl border-2 border-dashed border-[var(--color-border)] text-[var(--color-text-secondary)]">
                        <ImageIcon className="w-12 h-12 mx-auto mb-4 opacity-20" />
                        <p className="font-medium">Belum ada slide. Tambahkan slide di atas!</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {settings.slides.map((slide, index) => (
                            <SlideEditor
                                key={slide.id}
                                slide={slide}
                                onUpdate={(updatedSlide: Slide) => updateSlide(index, updatedSlide)}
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

                {/* Save Button */}
                <button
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
