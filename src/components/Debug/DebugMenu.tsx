import { X, LayoutTemplate } from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';
import { useAppState } from '../../contexts/AppStateContext';
import { AppState } from '../../types/appState';
import FullscreenShell from '../Screens/FullScreen/shared/FullscreenShell';
import { RAMADHAN_THEME, RamadhanKeuanganSlide, RamadhanTakjilSlide } from '../Screens/FullScreen/TarawihContent';
import InfoImageSlide from '../Screens/FullScreen/shared/InfoImageSlide';
import { JUMAT_THEME, JumatKeuanganSlide } from '../Screens/FullScreen/WaktuJumatContent';
import { EID_FITRI_THEME, EidKeuanganSlide } from '../Screens/FullScreen/IdulFitriContent';
import { EID_ADHA_THEME, QurbanGroupSlide } from '../Screens/FullScreen/IdulAdhaContent';
import { useState } from 'react';

interface DebugMenuProps {
    isOpen: boolean;
    onClose: () => void;
}

const DebugMenu = ({ isOpen, onClose }: DebugMenuProps) => {
    const { forceState, currentState, settings, resetToStandby } = useAppState();
    const [previewSlide, setPreviewSlide] = useState<string | null>(null);

    if (!isOpen) {
        if (previewSlide) setPreviewSlide(null);
        return null;
    }

    const handleForce = (state: AppState) => {
        // Gunakan 'fajr' sebagai default prayer untuk preview (beberapa view butuh ini)
        forceState(state, 'fajr');
        onClose();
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

    const renderSlidePreview = () => {
        if (!previewSlide) return null;

        let content = null;
        let theme = JUMAT_THEME; // default

        if (previewSlide === 'ramadhan_keuangan') {
            theme = RAMADHAN_THEME;
            content = <RamadhanKeuanganSlide settings={settings.ramadhan} />;
        } else if (previewSlide === 'ramadhan_takjil') {
            theme = RAMADHAN_THEME;
            content = <RamadhanTakjilSlide settings={settings.ramadhan} />;
        } else if (previewSlide === 'jumat_keuangan') {
            theme = JUMAT_THEME;
            content = <JumatKeuanganSlide settings={settings.jumat} />;
        } else if (previewSlide === 'idulfitri_keuangan') {
            theme = EID_FITRI_THEME;
            content = <EidKeuanganSlide settings={settings.idulFitri} />;
        } else if (previewSlide === 'qurban') {
            theme = EID_ADHA_THEME;
            const group = settings.idulAdha.groups?.[0] || { groupName: 'Contoh Qurban (Kosong)', members: [] };
            content = <QurbanGroupSlide group={group} index={0} />;
        } else if (previewSlide.startsWith('custom_')) {
            const slideId = previewSlide.replace('custom_', '');
            const slide = settings.slides.slides.find(s => s.id === slideId);
            if (slide) {
                // Use default neutral theme for custom slides or standby themes
                theme = { gradient: 'bg-slate-900', blurColors: [], accentColor: 'slate' } as any;
                content = <InfoImageSlide slide={slide} />;
            } else {
                content = <div className="text-white text-2xl">Slide Tidak Ditemukan</div>;
            }
        }

        return (
            <div className="fixed inset-0 z-[10000] bg-black animate-fade-in font-sans">
                <FullscreenShell theme={theme}>
                    <div className="w-full h-full flex items-center justify-center relative">
                        {content}
                        <button
                            onClick={() => setPreviewSlide(null)}
                            className="absolute top-6 right-6 z-50 bg-rose-600/80 hover:bg-rose-600 text-white px-6 py-3 rounded-2xl flex items-center gap-2 border border-rose-400/50 shadow-2xl backdrop-blur-md transition-all hover:scale-105 group"
                        >
                            <X className="w-6 h-6 group-hover:rotate-90 transition-transform" />
                            <span className="font-bold tracking-wider">TUTUP PREVIEW (ESC)</span>
                        </button>
                    </div>
                </FullscreenShell>
            </div>
        );
    };

    if (previewSlide) {
        return renderSlidePreview();
    }

    const customSlides = settings.slides.slides.filter(s => s.enabled);

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 md:p-8 font-sans">
            <div className="bg-slate-900 border border-slate-700 w-full max-w-6xl max-h-full rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-200">
                <div className="flex items-center justify-between p-6 border-b border-slate-700 bg-slate-800">
                    <div className="flex-1">
                        <h2 className="text-2xl font-bold text-emerald-400">UI DEBUG MENU <span className="text-xs bg-slate-700 text-slate-300 px-2 py-1 rounded-md ml-2 font-mono align-middle tracking-widest border border-slate-600">Ctrl+D</span></h2>
                        <p className="text-sm opacity-70 mt-1">Pilih state untuk melompat langsung ke tampilannya (preview) tanpa harus menunggu waktu aslinya.</p>
                        <p className="text-xs text-emerald-500 mt-2 font-mono uppercase tracking-wider">Status saat ini: <span className="bg-black/50 px-3 py-1 rounded-full text-white font-bold">{currentState}</span></p>
                    </div>
                    
                    <div className="flex items-center gap-4">
                        {/* BEEP TEST BUTTON */}
                        <button
                            onClick={() => invoke('play_beep').catch(console.error)}
                            className="px-6 py-3 bg-amber-600/20 hover:bg-amber-600 text-amber-400 hover:text-white rounded-xl transition-all border border-amber-500/30 flex flex-col items-center gap-1 group shadow-lg"
                            title="Test output suara Beep (khusus HDMI)"
                        >
                            <span className="font-black text-lg tracking-tighter">TEST BEEP</span>
                            <span className="text-[10px] font-bold opacity-50 group-hover:opacity-100">BUNYIKAN HDMI</span>
                        </button>

                        <div className="w-px h-12 bg-slate-700 mx-2" />

                        {/* ACTUAL RESET BUTTON */}
                        <button
                            onClick={() => {
                                resetToStandby();
                                onClose();
                            }}
                            className="px-6 py-3 bg-rose-600/20 hover:bg-rose-600 text-rose-400 hover:text-white rounded-xl transition-all border border-rose-500/30 flex flex-col items-center gap-1 group shadow-lg"
                            title="Reset semua status ke standby dan bersihkan penyimpanan"
                        >
                            <span className="font-black text-lg tracking-tighter">RESET SISTEM</span>
                            <span className="text-[10px] font-bold opacity-50 group-hover:opacity-100">BALIK KE STANDBY</span>
                        </button>

                        <div className="w-px h-12 bg-slate-700 mx-2" />

                        <button
                            onClick={onClose}
                            className="p-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl transition-colors border border-slate-600 flex flex-col items-center min-w-[80px]"
                            title="Tutup Menu (Esc)"
                        >
                            <X className="w-6 h-6" />
                            <span className="text-[10px] mt-1 font-bold">TUTUP (ESC)</span>
                        </button>
                    </div>
                </div>
                <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
                    {Object.entries(groupedStates).map(([groupName, states]) => (
                        <div key={groupName} className="bg-slate-800/80 p-5 rounded-xl border border-slate-700 shadow-inner">
                            <h3 className="font-bold text-emerald-300 mb-4 pb-2 border-b border-slate-700 uppercase tracking-wider text-sm">{groupName}</h3>
                            <div className="flex flex-col gap-2">
                                {states.map(state => (
                                    <button
                                        key={state}
                                        onClick={() => handleForce(state)}
                                        className={`px-3 py-2.5 rounded-lg text-left text-sm font-mono truncate transition-all shadow-sm ${currentState === state
                                                ? 'bg-emerald-600 text-white font-bold ring-2 ring-emerald-400 ring-offset-2 ring-offset-slate-800'
                                                : 'bg-slate-700/80 hover:bg-slate-600 border border-slate-600/50 hover:border-slate-500 hover:shadow-md'
                                            }`}
                                    >
                                        {state}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>

                {/* SLIDE PREVIEWS SECTION */}
                <div className="p-6 border-t border-slate-700 bg-slate-800/50">
                    <div className="flex items-center gap-3 mb-4">
                        <LayoutTemplate className="w-6 h-6 text-amber-400" />
                        <h3 className="font-bold text-amber-400 uppercase tracking-wider text-sm">Preview Slide Khusus & Custom</h3>
                    </div>

                    <div className="flex flex-wrap gap-3 mb-6">
                        <button onClick={() => setPreviewSlide('ramadhan_keuangan')} className="bg-amber-600/30 hover:bg-amber-600/80 border border-amber-500/50 text-amber-100 px-4 py-2 rounded-lg text-sm font-semibold transition-colors">Keuangan Tarawih</button>
                        <button onClick={() => setPreviewSlide('ramadhan_takjil')} className="bg-amber-600/30 hover:bg-amber-600/80 border border-amber-500/50 text-amber-100 px-4 py-2 rounded-lg text-sm font-semibold transition-colors">Menu Ta'jil</button>
                        <button onClick={() => setPreviewSlide('jumat_keuangan')} className="bg-emerald-600/30 hover:bg-emerald-600/80 border border-emerald-500/50 text-emerald-100 px-4 py-2 rounded-lg text-sm font-semibold transition-colors">Keuangan Jum'at</button>
                        <button onClick={() => setPreviewSlide('idulfitri_keuangan')} className="bg-indigo-600/30 hover:bg-indigo-600/80 border border-indigo-500/50 text-indigo-100 px-4 py-2 rounded-lg text-sm font-semibold transition-colors">Keuangan Idul Fitri</button>
                        <button onClick={() => setPreviewSlide('qurban')} className="bg-teal-600/30 hover:bg-teal-600/80 border border-teal-500/50 text-teal-100 px-4 py-2 rounded-lg text-sm font-semibold transition-colors">Preview Qurban (Grup 1)</button>
                    </div>

                    <h4 className="text-xs text-slate-400 font-bold uppercase tracking-widest mb-3">Slide Custom Anda:</h4>
                    <div className="flex flex-wrap gap-2">
                        {customSlides.length === 0 && <span className="text-slate-500 text-sm italic">Belum ada slide custom (Foto/Video/Text) yang aktif.</span>}
                        {customSlides.map((slide, idx) => (
                            <button
                                key={slide.id}
                                onClick={() => setPreviewSlide(`custom_${slide.id}`)}
                                className="bg-slate-700 hover:bg-slate-600 border border-slate-600 text-slate-200 px-3 py-1.5 rounded text-xs font-mono transition-colors"
                            >
                                Slide {idx + 1}: {slide.type.toUpperCase()}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DebugMenu;
