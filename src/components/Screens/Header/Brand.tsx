import { memo, useState, useEffect, useRef } from 'react';
import {
    Settings,
    MapPin,
    Palette,
    Clock,
    Layout,
    Grid,
    X,
} from 'lucide-react';
import { useSettings } from '../../../contexts/AppStateContext';
import { useTheme } from '../../../contexts/ThemeContext';
import { useLayout } from '../../../contexts/LayoutContext';
import { LayoutPosition } from '../../../types/layout';
import { AppStateSettings } from '../../../types/appState';

const CLOCK_CYCLE_ORDER: Array<AppStateSettings['clockStyle']> = [
    'classic',
    'golden',
    'glass',
    'wood',
    'neon',
    'segmented',
    'emerald',
    'monochrome',
];

const LAYOUT_CYCLE_ORDER: LayoutPosition[] = [
    'horizontal',
    'vertical-left',
    'vertical-right',
];

interface BrandProps {
    onOpenSettings: () => void;
    onOpenQuickAccess?: () => void;
    variant?: 'default' | 'fullscreen';
}

const Brand = ({ onOpenSettings, onOpenQuickAccess, variant = 'default' }: BrandProps) => {
    const { settings, setSettings } = useSettings();
    const { currentTheme, setRandomTheme } = useTheme();
    const { currentLayout, setCurrentLayout } = useLayout();
    const { name, address, logo, titleFontSize, addressFontSize } = settings.brand;
    const resolvedTitleSize = titleFontSize && titleFontSize >= 18 ? titleFontSize : 44;
    const resolvedAddressSize = addressFontSize && addressFontSize >= 12 ? addressFontSize : 24;
    const resolvedPinSize = Math.max(16, Math.round(resolvedAddressSize * 0.85));

    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const isFullscreen = variant === 'fullscreen';
    const textColorPrimary = isFullscreen ? 'text-white' : 'text-[var(--color-text-primary)]';
    const textColorSecondary = isFullscreen ? 'text-white/70' : 'text-[var(--color-text-secondary)]';

    useEffect(() => {
        if (!isMenuOpen) return;
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsMenuOpen(false);
            }
        };
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setIsMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        window.addEventListener('keydown', handleEsc);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            window.removeEventListener('keydown', handleEsc);
        };
    }, [isMenuOpen]);

    const handleCycleClockStyle = () => {
        const current = settings.clockStyle || 'classic';
        const idx = CLOCK_CYCLE_ORDER.indexOf(current);
        const next = CLOCK_CYCLE_ORDER[(idx + 1) % CLOCK_CYCLE_ORDER.length];
        setSettings((prev) => ({ ...prev, clockStyle: next }));
    };

    const handleCycleLayout = () => {
        const idx = LAYOUT_CYCLE_ORDER.indexOf(currentLayout);
        const next = LAYOUT_CYCLE_ORDER[(idx + 1) % LAYOUT_CYCLE_ORDER.length];
        setCurrentLayout(next);
    };

    return (
        <div ref={containerRef} className="flex flex-col pt-2 relative" data-brand-area="true">
            <button
                type="button"
                onClick={() => setIsMenuOpen((prev) => !prev)}
                className="flex items-center gap-4 group focus-visible:ring-4 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--color-bg-primary)] rounded-2xl p-2 transition-all duration-300 text-left outline-none"
                aria-label="Buka Menu Cepat Logo"
            >
                <div className="flex-shrink-0 relative">
                    {logo ? (
                        <div className={`w-16 h-16 md:w-20 md:h-20 relative rounded-full overflow-hidden border-2 bg-white/10 p-1 shadow-lg transition-all duration-300 ${isMenuOpen ? 'border-[var(--color-accent)] scale-105' : 'border-[var(--color-accent)]/30 group-hover:border-[var(--color-accent)]'}`}>
                            <img
                                src={logo}
                                alt="Logo"
                                className="w-full h-full object-cover rounded-full drop-shadow-md group-hover:scale-110 transition-transform duration-500"
                            />
                            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40 backdrop-blur-[2px]">
                                <Settings className="w-6 h-6 text-white drop-shadow-md animate-spin-slow" />
                            </div>
                        </div>
                    ) : (
                        <div className={`w-14 h-14 rounded-full backdrop-blur-md border flex items-center justify-center transition-all shadow-lg ${isMenuOpen ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)] border-[var(--color-accent)]' : 'bg-white/10 border-white/20 group-hover:bg-[var(--color-accent)] group-hover:text-[var(--color-accent-content)]'}`}>
                            <Settings className="w-7 h-7" />
                        </div>
                    )}
                </div>

                <div className="flex flex-col justify-center min-w-0">
                    <h1
                        style={{ fontSize: `${resolvedTitleSize}px` }}
                        className={`font-bold ${textColorPrimary} leading-tight drop-shadow-sm group-hover:text-[var(--color-accent)] transition-colors duration-300 break-words`}
                    >
                        {name}
                    </h1>
                    {address && (
                        <div className={`flex items-center gap-2 ${textColorSecondary} mt-1`}>
                            <MapPin
                                style={{ width: `${resolvedPinSize}px`, height: `${resolvedPinSize}px` }}
                                className="flex-shrink-0 opacity-70"
                            />
                            <span
                                style={{ fontSize: `${resolvedAddressSize}px` }}
                                className="opacity-90 leading-snug break-words"
                            >
                                {address}
                            </span>
                        </div>
                    )}
                </div>
            </button>

            {/* Floating Quick Menu Card under Logo (matching alGaffar_tv HeaderBar.kt LogoQuickMenuCard) */}
            {isMenuOpen && (
                <div className="absolute top-full left-2 mt-2 w-72 rounded-2xl bg-slate-950/95 backdrop-blur-xl border-2 border-[var(--color-accent)] shadow-[0_20px_50px_rgba(0,0,0,0.75)] p-3.5 z-[9999] space-y-2 animate-fade-in">
                    <div className="flex items-center justify-between px-1.5 pb-1 border-b border-white/10">
                        <span className="text-[11px] font-black tracking-[0.15em] uppercase text-[var(--color-accent)]">
                            MENU CEPAT JWS
                        </span>
                        <button
                            type="button"
                            onClick={() => setIsMenuOpen(false)}
                            className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white"
                            title="Tutup Menu"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={setRandomTheme}
                        className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-slate-900/90 hover:bg-[var(--color-accent)] hover:text-slate-950 text-white border border-white/10 transition-all text-left group"
                    >
                        <Palette className="w-5 h-5 text-[var(--color-accent)] group-hover:text-slate-950 shrink-0" />
                        <div className="min-w-0">
                            <div className="text-sm font-extrabold leading-tight">Tema</div>
                            <div className="text-[11px] opacity-70 truncate">Aktif: {currentTheme}</div>
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={handleCycleClockStyle}
                        className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-slate-900/90 hover:bg-[var(--color-accent)] hover:text-slate-950 text-white border border-white/10 transition-all text-left group"
                    >
                        <Clock className="w-5 h-5 text-[var(--color-accent)] group-hover:text-slate-950 shrink-0" />
                        <div className="min-w-0">
                            <div className="text-sm font-extrabold leading-tight">Gaya Jam</div>
                            <div className="text-[11px] opacity-70 capitalize">Aktif: {settings.clockStyle || 'classic'}</div>
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={handleCycleLayout}
                        className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-slate-900/90 hover:bg-[var(--color-accent)] hover:text-slate-950 text-white border border-white/10 transition-all text-left group"
                    >
                        <Layout className="w-5 h-5 text-[var(--color-accent)] group-hover:text-slate-950 shrink-0" />
                        <div className="min-w-0">
                            <div className="text-sm font-extrabold leading-tight">Layout</div>
                            <div className="text-[11px] opacity-70 capitalize">Aktif: {currentLayout.replace('-', ' ')}</div>
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setIsMenuOpen(false);
                            onOpenQuickAccess?.();
                        }}
                        className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[var(--color-accent)]/20 hover:bg-[var(--color-accent)] hover:text-slate-950 text-white border border-[var(--color-accent)]/50 transition-all text-left group"
                    >
                        <Grid className="w-5 h-5 text-[var(--color-accent)] group-hover:text-slate-950 shrink-0" />
                        <div className="min-w-0">
                            <div className="text-sm font-extrabold leading-tight">Fast Akses</div>
                            <div className="text-[11px] opacity-75">Pintasan cepat & QR Remote (F2)</div>
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setIsMenuOpen(false);
                            onOpenSettings();
                        }}
                        className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[var(--color-accent)]/20 hover:bg-[var(--color-accent)] hover:text-slate-950 text-white border border-[var(--color-accent)]/50 transition-all text-left group"
                    >
                        <Settings className="w-5 h-5 text-[var(--color-accent)] group-hover:text-slate-950 shrink-0" />
                        <div className="min-w-0">
                            <div className="text-sm font-extrabold leading-tight">Pengaturan</div>
                            <div className="text-[11px] opacity-75">Buka pengaturan lengkap (Ctrl+T)</div>
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => setIsMenuOpen(false)}
                        className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white border border-white/10 transition-all text-left group"
                    >
                        <X className="w-5 h-5 shrink-0" />
                        <div className="min-w-0">
                            <div className="text-sm font-extrabold leading-tight">Close</div>
                            <div className="text-[11px] opacity-70">Tutup daftar menu</div>
                        </div>
                    </button>
                </div>
            )}
        </div>
    );
};

export default memo(Brand);
