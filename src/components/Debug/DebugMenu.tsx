import { useMemo, useState } from 'react';
import { X, LayoutTemplate, Layers } from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';
import { useAppState } from '../../contexts/AppStateContext';
import {
    AppState,
    SlideshowGroup,
    resolveActiveSlideshowGroup,
    resolveFullscreenHudGroup,
} from '../../types/appState';
import { UNIFIED_SLIDESHOW_STATES } from '../Settings/Slideshow/slideshowStateCatalog';
import FullscreenShell from '../Screens/FullScreen/shared/FullscreenShell';
import FullscreenGroupHudOverlay from '../Screens/Shared/FullscreenGroupHudOverlay';
import {
    RAMADHAN_THEME,
    RamadhanJadwalSlide,
    RamadhanKeuanganSlide,
    RamadhanLaporanAkhirSlide,
    RamadhanPetugasSlide,
    RamadhanTakjilSlide,
} from '../Screens/FullScreen/TarawihContent';
import InfoImageSlide from '../Screens/FullScreen/shared/InfoImageSlide';
import { JUMAT_THEME, JumatKeuanganSlide, JumatPetugasSlide } from '../Screens/FullScreen/WaktuJumatContent';
import { EID_FITRI_THEME, EidKeuanganSlide, EidPetugasSlide } from '../Screens/FullScreen/IdulFitriContent';
import { EID_ADHA_THEME, EidAdhaPetugasSlide, QurbanGroupSlide } from '../Screens/FullScreen/IdulAdhaContent';
import OnlineFinanceSlide from '../Screens/FullScreen/shared/OnlineFinanceSlide';
import InfaqQrSlide from '../Screens/FullScreen/shared/InfaqQrSlide';
import FinanceQrSlide from '../Screens/FullScreen/shared/FinanceQrSlide';
import BigAnalogClock from '../Screens/Shared/BigAnalogClock';
import WelcomeMasjidSlide from '../Screens/Shared/WelcomeMasjidSlide';
import { ModalShell } from '../ui';

interface DebugMenuProps {
    isOpen: boolean;
    onClose: () => void;
}

const SLIDESHOW_SYNC_OPTIONS: Array<{ key: string; label: string; isArea?: boolean; supportsHud: boolean }> = [
    { key: 'all', label: 'Semua Slide Aktif (Library)', supportsHud: false },
    ...UNIFIED_SLIDESHOW_STATES.flatMap((entry) => {
        const supportsHud = entry.supportsHud !== false;
        const rows: Array<{ key: string; label: string; isArea?: boolean; supportsHud: boolean }> = [];
        if (entry.areaKey) {
            rows.push({
                key: entry.areaKey,
                label: `${entry.label} — Layar Utama`,
                isArea: true,
                supportsHud,
            });
        }
        rows.push({
            key: entry.fullscreenKey,
            label: entry.areaKey ? `${entry.label} — Fullscreen` : entry.label,
            isArea: false,
            supportsHud,
        });
        return rows;
    }),
];

const DebugMenu = ({ isOpen, onClose }: DebugMenuProps) => {
    const { forceState, currentState, settings, resetToStandby } = useAppState();
    const [previewSlide, setPreviewSlide] = useState<string | null>(null);
    const [syncStateKey, setSyncStateKey] = useState<string>('all');

    const allEnabledSlides = useMemo(
        () => (settings.slides.slides || []).filter((s) => s.enabled),
        [settings.slides.slides]
    );

    const selectedSyncOption = useMemo(
        () => SLIDESHOW_SYNC_OPTIONS.find((o) => o.key === syncStateKey) || SLIDESHOW_SYNC_OPTIONS[0],
        [syncStateKey]
    );

    const selectedSyncGroup: SlideshowGroup | null = useMemo(() => {
        if (syncStateKey === 'all') return null;
        return (
            resolveActiveSlideshowGroup(settings.slideshowGroups, syncStateKey) ||
            resolveFullscreenHudGroup(settings.slideshowGroups, syncStateKey)
        );
    }, [syncStateKey, settings.slideshowGroups]);

    const syncedSlides = useMemo(() => {
        if (syncStateKey === 'all' || !selectedSyncGroup || selectedSyncGroup.slideIds.length === 0) {
            return allEnabledSlides;
        }
        const allowed = new Set(selectedSyncGroup.slideIds);
        return allEnabledSlides.filter((s) => allowed.has(s.id));
    }, [syncStateKey, selectedSyncGroup, allEnabledSlides]);

    if (!isOpen) {
        if (previewSlide) setPreviewSlide(null);
        return null;
    }

    const handleForce = (state: AppState) => {
        // Gunakan 'fajr' sebagai default prayer untuk preview (beberapa view butuh ini)
        forceState(state, 'fajr');
        onClose();
    };

    const getSlideshowStateSummary = (state: AppState): string | null => {
        const syncEntry = SLIDESHOW_SYNC_OPTIONS.find((o) => o.key === state);
        if (!syncEntry) return null;
        const explicitGroup = resolveActiveSlideshowGroup(settings.slideshowGroups, state);
        const grp = explicitGroup || resolveFullscreenHudGroup(settings.slideshowGroups, state);
        const count =
            grp && grp.slideIds.length > 0
                ? allEnabledSlides.filter((s) => grp.slideIds.includes(s.id)).length
                : allEnabledSlides.length;
        const prefix = explicitGroup?.name ? `${explicitGroup.name} • ` : '';
        return syncEntry.supportsHud ? `${prefix}${count} slide • HUD` : `${prefix}${count} slide`;
    };

    const groupedStates: Record<string, AppState[]> = {
        'Reguler / Standar': [
            'standby',
            'screensaver',
            'live',
            'standby_slideshow'
        ],
        'Panggilan Sholat': [
            'tartil',
            'tarhim',
            'adzan',
            'doa_adzan',
            'menunggu_iqomah',
            'pelaksanaan_sholat'
        ],
        'Jumat': [
            'waktu_jumat',
            'khutbah',
            'pelaksanaan_jumat'
        ],
        'Ramadhan': [
            'tarawih',
            'ceramah_tarawih',
            'sholat_tarawih'
        ],
        'Idul Fitri': [
            'idul_fitri',
            'idul_fitri_standby',
            'sholat_idul_fitri',
            'khutbah_idul_fitri'
        ],
        'Idul Adha': [
            'idul_adha',
            'idul_adha_standby',
            'sholat_idul_adha',
            'khutbah_idul_adha'
        ]
    };

    const renderLibrarySlideContent = (slide: any) => {
        switch (slide.type) {
            case 'jumat_petugas':
                return <JumatPetugasSlide settings={settings.jumat} />;
            case 'jumat_keuangan':
                return <JumatKeuanganSlide settings={settings.jumat} />;
            case 'ramadhan_petugas':
                return <RamadhanPetugasSlide settings={settings.ramadhan} />;
            case 'ramadhan_keuangan':
                return <RamadhanKeuanganSlide settings={settings.ramadhan} />;
            case 'ramadhan_takjil':
                return <RamadhanTakjilSlide settings={settings.ramadhan} />;
            case 'ramadhan_jadwal':
                return <RamadhanJadwalSlide settings={settings.ramadhan} />;
            case 'ramadhan_laporan_akhir':
                return <RamadhanLaporanAkhirSlide settings={settings.ramadhan} />;
            case 'idulfitri_petugas':
                return <EidPetugasSlide settings={settings.idulFitri} />;
            case 'iduladha_petugas':
                return <EidAdhaPetugasSlide settings={settings.idulAdha} />;
            case 'iduladha_qurban': {
                const group = settings.idulAdha.groups?.[0] || { groupName: 'Contoh Qurban (Kosong)', members: [] };
                return <QurbanGroupSlide group={group} index={0} />;
            }
            case 'online_finance':
                return <OnlineFinanceSlide />;
            case 'qr_infaq':
                return <InfaqQrSlide />;
            case 'qr_finance':
                return <FinanceQrSlide />;
            case 'analog_clock':
                return <BigAnalogClock />;
            case 'welcome':
                return <WelcomeMasjidSlide slide={slide} />;
            default:
                return <InfoImageSlide slide={slide} />;
        }
    };

    const renderSlidePreview = () => {
        if (!previewSlide) return null;

        let content = null;
        let theme = JUMAT_THEME; // default
        let activeSlideType: string | null = null;

        if (previewSlide === 'ramadhan_keuangan') {
            theme = RAMADHAN_THEME;
            activeSlideType = 'ramadhan_keuangan';
            content = <RamadhanKeuanganSlide settings={settings.ramadhan} />;
        } else if (previewSlide === 'ramadhan_takjil') {
            theme = RAMADHAN_THEME;
            activeSlideType = 'ramadhan_takjil';
            content = <RamadhanTakjilSlide settings={settings.ramadhan} />;
        } else if (previewSlide === 'jumat_keuangan') {
            theme = JUMAT_THEME;
            activeSlideType = 'jumat_keuangan';
            content = <JumatKeuanganSlide settings={settings.jumat} />;
        } else if (previewSlide === 'idulfitri_keuangan') {
            theme = EID_FITRI_THEME;
            activeSlideType = 'ramadhan_laporan_akhir';
            content = <EidKeuanganSlide settings={settings.idulFitri} />;
        } else if (previewSlide === 'qurban') {
            theme = EID_ADHA_THEME;
            activeSlideType = 'qurban_group';
            const group = settings.idulAdha.groups?.[0] || { groupName: 'Contoh Qurban (Kosong)', members: [] };
            content = <QurbanGroupSlide group={group} index={0} />;
        } else if (previewSlide.startsWith('custom_')) {
            const slideId = previewSlide.replace('custom_', '');
            const slide = settings.slides.slides.find((s) => s.id === slideId);
            if (slide) {
                activeSlideType = slide.type;
                theme = { gradient: 'bg-slate-900', blurColors: [], accentColor: 'slate' } as any;
                content = renderLibrarySlideContent(slide);
            } else {
                content = <div className="text-white text-2xl">Slide Tidak Ditemukan</div>;
            }
        }

        const shouldApplyHud = Boolean(selectedSyncOption.supportsHud && selectedSyncGroup);

        return (
            <ModalShell bare zTier="nested" ariaLabel="Preview Slide Fullscreen" backdropClassName="bg-black animate-fade-in font-sans">
                <div className="w-full h-full">
                    <FullscreenShell theme={theme}>
                        <div className="w-full h-full flex items-center justify-center relative">
                            {shouldApplyHud ? (
                                <FullscreenGroupHudOverlay
                                    group={selectedSyncGroup}
                                    activeSlideType={activeSlideType}
                                    isArea={selectedSyncOption.isArea}
                                >
                                    <div className="w-full h-full flex items-center justify-center">
                                        {content}
                                    </div>
                                </FullscreenGroupHudOverlay>
                            ) : (
                                content
                            )}
                            <button
                                type="button"
                                onClick={() => setPreviewSlide(null)}
                                className="absolute top-6 right-6 z-50 bg-rose-600/80 hover:bg-rose-600 text-white px-6 py-3 rounded-2xl flex items-center gap-2 border border-rose-400/50 shadow-2xl backdrop-blur-md transition-all hover:scale-105 group"
                            >
                                <X className="w-6 h-6 group-hover:rotate-90 transition-transform" />
                                <span className="font-bold tracking-wider">TUTUP PREVIEW (ESC)</span>
                            </button>
                        </div>
                    </FullscreenShell>
                </div>
            </ModalShell>
        );
    };

    if (previewSlide) {
        return renderSlidePreview();
    }

    return (
        <ModalShell bare zTier="base" ariaLabel="UI Debug Menu" backdropClassName="bg-black/80 backdrop-blur-sm p-2 sm:p-4 font-sans">
            <div
                data-testid="debug-menu-panel"
                style={{ width: '92%', height: '92%', maxWidth: '1760px', maxHeight: '990px' }}
                className="bg-slate-900 border border-slate-700 w-[90vw] h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-200"
            >
                <div className="shrink-0 flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-slate-700 bg-slate-800">
                    <div className="flex-1 min-w-[260px]">
                        <h2 className="text-2xl font-bold text-emerald-400">UI DEBUG MENU <span className="text-xs bg-slate-700 text-slate-300 px-2 py-1 rounded-md ml-2 font-mono align-middle tracking-widest border border-slate-600">Ctrl+D</span></h2>
                        <p className="text-sm opacity-70 mt-1">Pilih state untuk melompat langsung ke tampilannya (sinkron dengan pengaturan State Slideshow &amp; HUD).</p>
                        <p className="text-xs text-emerald-500 mt-1.5 font-mono uppercase tracking-wider">Status saat ini: <span className="bg-black/50 px-3 py-0.5 rounded-full text-white font-bold">{currentState}</span></p>
                    </div>
                    
                    <div className="flex items-center gap-3 shrink-0">
                        {/* BEEP TEST BUTTON */}
                        <button
                            onClick={() => invoke('play_beep').catch(console.error)}
                            className="px-5 py-2.5 bg-amber-600/20 hover:bg-amber-600 text-amber-400 hover:text-white rounded-xl transition-all border border-amber-500/30 flex flex-col items-center gap-0.5 group shadow-lg"
                            title="Test output suara Beep (khusus HDMI)"
                        >
                            <span className="font-black text-base tracking-tighter">TEST BEEP</span>
                            <span className="text-[10px] font-bold opacity-50 group-hover:opacity-100">BUNYIKAN HDMI</span>
                        </button>

                        <div className="w-px h-10 bg-slate-700" />

                        {/* ACTUAL RESET BUTTON */}
                        <button
                            onClick={() => {
                                resetToStandby();
                                onClose();
                            }}
                            className="px-5 py-2.5 bg-rose-600/20 hover:bg-rose-600 text-rose-400 hover:text-white rounded-xl transition-all border border-rose-500/30 flex flex-col items-center gap-0.5 group shadow-lg"
                            title="Reset semua status ke standby dan bersihkan penyimpanan"
                        >
                            <span className="font-black text-base tracking-tighter">RESET SISTEM</span>
                            <span className="text-[10px] font-bold opacity-50 group-hover:opacity-100">BALIK KE STANDBY</span>
                        </button>

                        <div className="w-px h-10 bg-slate-700" />

                        <button
                            onClick={onClose}
                            className="p-2.5 bg-slate-700 hover:bg-slate-600 text-white rounded-xl transition-colors border border-slate-600 flex flex-col items-center min-w-[78px]"
                            title="Tutup Menu (Esc)"
                        >
                            <X className="w-5 h-5" />
                            <span className="text-[10px] mt-1 font-bold">TUTUP (ESC)</span>
                        </button>
                    </div>
                </div>
                <div className="flex-1 min-h-0 p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
                    {Object.entries(groupedStates).map(([groupName, states]) => (
                        <div key={groupName} className="min-w-0 w-full overflow-hidden bg-slate-800/80 p-3.5 rounded-xl border border-slate-700 shadow-inner">
                            <h3 className="font-bold text-emerald-300 mb-2.5 pb-1.5 border-b border-slate-700 uppercase tracking-wider text-sm truncate">{groupName}</h3>
                            <div className="flex flex-col gap-1.5 min-w-0">
                                {states.map((state) => {
                                    const slideshowBadge = getSlideshowStateSummary(state);
                                    return (
                                        <button
                                            key={state}
                                            onClick={() => handleForce(state)}
                                            className={`w-full min-w-0 overflow-hidden px-3 py-2 rounded-lg text-left text-sm font-mono transition-all shadow-sm flex flex-wrap items-center justify-between gap-2 ${currentState === state
                                                    ? 'bg-emerald-600 text-white font-bold ring-2 ring-emerald-400 ring-offset-2 ring-offset-slate-800'
                                                    : 'bg-slate-700/80 hover:bg-slate-600 border border-slate-600/50 hover:border-slate-500 hover:shadow-md'
                                                }`}
                                        >
                                            <span className="min-w-0 truncate font-semibold">{state}</span>
                                            {slideshowBadge && (
                                                <span
                                                    title={slideshowBadge}
                                                    className={`max-w-full w-fit text-[11px] font-sans font-bold px-2 py-0.5 rounded leading-snug break-words shrink-0 ${
                                                        currentState === state
                                                            ? 'bg-black/25 text-white'
                                                            : 'bg-black/35 text-emerald-300'
                                                    }`}
                                                >
                                                    {slideshowBadge}
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>

                {/* SLIDE PREVIEWS SECTION (Sinkron dengan State Slideshow & Library) */}
                <div className="shrink-0 max-h-[240px] overflow-y-auto px-5 py-3.5 border-t border-slate-700 bg-slate-800/50">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3 min-w-0">
                            <LayoutTemplate className="w-5 h-5 text-amber-400 shrink-0" />
                            <h3 className="font-bold text-amber-400 uppercase tracking-wider text-sm truncate">
                                Preview Slide Khusus &amp; Sinkron Slideshow
                            </h3>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            <Layers className="w-4 h-4 text-emerald-400" />
                            <span className="text-xs font-bold text-slate-300">Sinkron State:</span>
                            <select
                                aria-label="Sinkron State Slideshow"
                                value={syncStateKey}
                                onChange={(e) => setSyncStateKey(e.target.value)}
                                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-600 text-xs font-bold text-emerald-300 outline-none max-w-[280px]"
                            >
                                {SLIDESHOW_SYNC_OPTIONS.map((opt) => (
                                    <option key={opt.key} value={opt.key}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-2.5 mb-4">
                        <button onClick={() => setPreviewSlide('ramadhan_keuangan')} className="bg-amber-600/30 hover:bg-amber-600/80 border border-amber-500/50 text-amber-100 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors">Keuangan Tarawih</button>
                        <button onClick={() => setPreviewSlide('ramadhan_takjil')} className="bg-amber-600/30 hover:bg-amber-600/80 border border-amber-500/50 text-amber-100 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors">Menu Ta'jil</button>
                        <button onClick={() => setPreviewSlide('jumat_keuangan')} className="bg-emerald-600/30 hover:bg-emerald-600/80 border border-emerald-500/50 text-emerald-100 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors">Keuangan Jum'at</button>
                        <button onClick={() => setPreviewSlide('idulfitri_keuangan')} className="bg-indigo-600/30 hover:bg-indigo-600/80 border border-indigo-500/50 text-indigo-100 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors">Keuangan Idul Fitri</button>
                        <button onClick={() => setPreviewSlide('qurban')} className="bg-teal-600/30 hover:bg-teal-600/80 border border-teal-500/50 text-teal-100 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors">Preview Qurban (Grup 1)</button>
                    </div>

                    <h4 className="text-xs text-slate-400 font-bold uppercase tracking-widest mb-2.5">
                        Slide Library {syncStateKey !== 'all' ? `(${selectedSyncOption.label})` : ''} — {syncedSlides.length} Slide:
                    </h4>
                    <div className="flex flex-wrap gap-2 min-w-0">
                        {syncedSlides.length === 0 && (
                            <span className="text-slate-500 text-sm italic">
                                Belum ada slide terpilih/aktif untuk filter state ini.
                            </span>
                        )}
                        {syncedSlides.map((slide, idx) => (
                            <button
                                key={slide.id}
                                onClick={() => setPreviewSlide(`custom_${slide.id}`)}
                                className="max-w-full truncate bg-slate-700 hover:bg-slate-600 border border-slate-600 text-slate-200 px-3 py-1.5 rounded text-xs font-mono transition-colors text-left"
                            >
                                Slide {idx + 1}: {slide.title || slide.type.toUpperCase()} ({slide.duration || 10}s)
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </ModalShell>
    );
};

export default DebugMenu;
