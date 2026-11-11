import { useState } from 'react';
import {
    Layout,
    Palette,
    MapPin,
    Image as ImageIcon,
    Wifi,
    Smartphone,
    Bell,
    Moon,
    Power,
    RefreshCw,
    Settings,
    ChevronUp,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Undo2
} from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useLayout } from '../../contexts/LayoutContext';
import { usePrayerTime } from '../../contexts/PrayerTimeContext';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { emit } from '@tauri-apps/api/event';
import { RemoteCommandAction } from '../../types/remote';
import { logger } from '../../utils/logger';

/**
 * RemoteDashboard - Mobile Web Interface
 * Designed to look premium, elegant, and modern.
 */
const RemoteDashboard = () => {
    const [activeTab, setActiveTab] = useState('umum');
    const { settings, updateSettings, setCurrentState } = useAppState();
    const { currentTheme, setCurrentTheme, availableThemes } = useTheme();
    const { currentLayout, setCurrentLayout } = useLayout();
    const { now, nextPrayer } = usePrayerTime();

    // Identity Handlers
    const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        updateSettings({
            ...settings,
            brand: { ...settings.brand, name: e.target.value }
        });
    };

    const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        updateSettings({
            ...settings,
            brand: { ...settings.brand, address: e.target.value }
        });
    };

    const sendCommand = async (action: RemoteCommandAction, payload: any = {}) => {
        try {
            await emit('remote-command', { action, ...payload });
            // Subtle haptic feedback if available (requires mobile browser support)
            if ('vibrate' in navigator) {
                navigator.vibrate(10);
            }
        } catch (error) {
            logger.error('Failed to send remote command', error instanceof Error ? error : new Error(String(error)));
        }
    };

    return (
        <div className="min-h-screen bg-[#0a0a0c] text-slate-100 font-sans p-4 pb-24 md:max-w-md md:mx-auto">
            {/* Header Area */}
            <header className="flex items-center justify-between mb-8 pt-4">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-emerald-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
                        <Smartphone className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold tracking-tight">Smart JWS</h1>
                        <p className="text-xs text-slate-500 flex items-center gap-1">
                            <Wifi className="w-3 h-3 text-emerald-500" /> Terhubung
                        </p>
                    </div>
                </div>
                <button
                    onClick={() => setCurrentState('standby')}
                    className="w-10 h-10 rounded-full bg-slate-800/50 flex items-center justify-center border border-white/5 hover:bg-red-500/20 hover:border-red-500/50 transition-colors"
                >
                    <Power className="w-5 h-5 text-red-400" />
                </button>
            </header>

            {/* Quick Stats Card */}
            <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10 p-6 mb-8 shadow-2xl">
                <div className="absolute top-[-20%] right-[-10%] w-40 h-40 bg-blue-500/10 rounded-full blur-3xl"></div>
                <div className="relative z-10 flex justify-between items-center">
                    <div>
                        <p className="text-slate-400 text-sm mb-1 uppercase tracking-widest font-semibold">
                            {nextPrayer ? `Menuju ${nextPrayer.name}` : 'Informasi Waktu'}
                        </p>
                        <h2 className="text-4xl font-black text-white leading-none">
                            {format(now, 'HH:mm')}
                        </h2>
                    </div>
                    <div className="text-right">
                        <p className="text-xs text-slate-500 mb-1">
                            {format(now, 'EEEE', { locale: id })}
                        </p>
                        <p className="text-sm font-medium">
                            {format(now, 'd MMMM yyyy', { locale: id })}
                        </p>
                    </div>
                </div>
            </div>

            {/* Control Sections */}
            <div className={`space-y-6 ${activeTab !== 'umum' ? 'hidden' : ''}`}>

                {/* Section: Identitas Masjid */}
                <section>
                    <div className="flex items-center justify-between mb-4 px-2">
                        <h3 className="text-sm font-bold uppercase tracking-widest text-slate-500">Identitas</h3>
                    </div>
                    <div className="bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-3xl p-5 space-y-4">
                        <div className="space-y-1">
                            <label className="text-xs text-slate-500 ml-1">Nama Masjid</label>
                            <div className="flex items-center gap-3 bg-white/5 rounded-2xl p-3 border border-white/5 focus-within:border-blue-500 transition-colors">
                                <MapPin className="w-5 h-5 text-blue-400" />
                                <input
                                    type="text"
                                    value={settings.brand.name}
                                    onChange={handleNameChange}
                                    className="bg-transparent border-none outline-none w-full text-sm font-medium text-white placeholder-slate-600"
                                    placeholder="Nama Masjid"
                                />
                            </div>
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs text-slate-500 ml-1">Alamat</label>
                            <div className="flex items-center gap-3 bg-white/5 rounded-2xl p-3 border border-white/5 focus-within:border-blue-500 transition-colors">
                                <MapPin className="w-5 h-5 text-white/20" />
                                <input
                                    type="text"
                                    value={settings.brand.address}
                                    onChange={handleAddressChange}
                                    className="bg-transparent border-none outline-none w-full text-sm font-medium text-white placeholder-slate-600"
                                    placeholder="Alamat Lengkap"
                                />
                            </div>
                        </div>
                    </div>
                </section>

                {/* Section: Visual Styling Grid */}
                <section>
                    <div className="flex items-center justify-between mb-4 px-2">
                        <h3 className="text-sm font-bold uppercase tracking-widest text-slate-500">Tampilan</h3>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        {/* Theme Tool - Quick Cycle */}
                        <button
                            onClick={() => {
                                const currentIndex = availableThemes.findIndex(t => t.id === currentTheme);
                                const nextIndex = (currentIndex + 1) % availableThemes.length;
                                setCurrentTheme(availableThemes[nextIndex].id);
                            }}
                            className="bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/20 rounded-3xl p-4 flex flex-col items-center gap-3 hover:scale-[1.02] active:scale-95 transition-all text-center"
                        >
                            <div className="w-10 h-10 rounded-xl bg-indigo-500 flex items-center justify-center shadow-lg shadow-indigo-500/40">
                                <Palette className="w-6 h-6 text-white" />
                            </div>
                            <div>
                                <span className="font-bold text-sm block">Tema Warna</span>
                                <span className="text-[10px] text-indigo-300 capitalize">{availableThemes.find(t => t.id === currentTheme)?.name}</span>
                            </div>
                        </button>

                        {/* Layout Tool */}
                        <button
                            onClick={() => {
                                const layouts = ['horizontal', 'vertical-left', 'vertical-right'] as const;
                                const currentIndex = layouts.indexOf(currentLayout);
                                const nextIndex = (currentIndex + 1) % layouts.length;
                                setCurrentLayout(layouts[nextIndex]);
                            }}
                            className="bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 border border-emerald-500/20 rounded-3xl p-4 flex flex-col items-center gap-3 hover:scale-[1.02] active:scale-95 transition-all text-center"
                        >
                            <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/40">
                                <Layout className="w-6 h-6 text-white" />
                            </div>
                            <div>
                                <span className="font-bold text-sm block">Tata Letak</span>
                                <span className="text-[10px] text-emerald-300 capitalize">{currentLayout.replace('-', ' ')}</span>
                            </div>
                        </button>
                    </div>
                </section>
                {/* Section: Running Text Speed */}
                <section>
                    <div className="flex items-center justify-between mb-4 px-2">
                        <h3 className="text-sm font-bold uppercase tracking-widest text-slate-500">Kecepatan Teks</h3>
                    </div>
                    <div className="bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-3xl p-5">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-sm font-medium text-white">Level: {settings.overlayTextSpeed || 5}</span>
                            <div className="flex gap-2">
                                <span className="text-[10px] text-slate-500">Lambat</span>
                                <span className="text-[10px] text-slate-500">Cepat</span>
                            </div>
                        </div>
                        <input
                            type="range"
                            min="1"
                            max="10"
                            step="1"
                            value={settings.overlayTextSpeed || 5}
                            onChange={(e) => updateSettings({ ...settings, overlayTextSpeed: parseInt(e.target.value) })}
                            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                        />
                    </div>
                </section>

                {/* Section: Action Buttons */}
                <section>
                    <div className="flex items-center justify-between mb-4 px-2">
                        <h3 className="text-sm font-bold uppercase tracking-widest text-slate-500">Navigasi D-Pad TV</h3>
                    </div>

                    {/* Digital D-Pad */}
                    <div className="bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-[2.5rem] p-8 flex flex-col items-center gap-4 mb-6 shadow-inner">
                        <div className="flex gap-4">
                            <button
                                onClick={() => sendCommand('nav_up')}
                                className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center border border-white/5 active:bg-blue-600 active:scale-95 transition-all shadow-lg"
                            >
                                <ChevronUp className="w-8 h-8 text-white" />
                            </button>
                        </div>
                        <div className="flex gap-4 items-center">
                            <button
                                onClick={() => sendCommand('nav_left')}
                                className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center border border-white/5 active:bg-blue-600 active:scale-95 transition-all shadow-lg"
                            >
                                <ChevronLeft className="w-8 h-8 text-white" />
                            </button>
                            <button
                                onClick={() => sendCommand('nav_enter')}
                                className="w-20 h-20 rounded-3xl bg-blue-600 flex items-center justify-center border border-blue-400/30 active:scale-90 transition-all shadow-[0_0_30px_rgba(37,99,235,0.4)]"
                            >
                                <span className="font-black text-white text-lg italic">OK</span>
                            </button>
                            <button
                                onClick={() => sendCommand('nav_right')}
                                className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center border border-white/5 active:bg-blue-600 active:scale-95 transition-all shadow-lg"
                            >
                                <ChevronRight className="w-8 h-8 text-white" />
                            </button>
                        </div>
                        <div className="flex gap-6">
                            <button
                                onClick={() => sendCommand('nav_down')}
                                className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center border border-white/5 active:bg-blue-600 active:scale-95 transition-all shadow-lg"
                            >
                                <ChevronDown className="w-8 h-8 text-white" />
                            </button>
                        </div>

                        <div className="grid grid-cols-2 gap-4 w-full mt-4">
                            <button
                                onClick={() => sendCommand('nav_back')}
                                className="flex items-center justify-center gap-2 bg-slate-800/80 p-4 rounded-2xl text-xs font-bold border border-white/5 active:bg-red-500/30 transition-colors"
                            >
                                <Undo2 className="w-4 h-4 text-red-400" /> BACK
                            </button>
                            <button
                                onClick={() => sendCommand('open_settings')}
                                className="flex items-center justify-center gap-2 bg-slate-800/80 p-4 rounded-2xl text-xs font-bold border border-white/5 active:bg-blue-500/30 transition-colors"
                            >
                                <Settings className="w-4 h-4 text-blue-400" /> MENU
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <button
                            onClick={() => sendCommand('test_adzan')}
                            className="flex items-center justify-center gap-2 bg-slate-800 text-white p-4 rounded-2xl text-sm font-bold border border-white/5 active:bg-slate-700 transition-colors"
                        >
                            <Bell className="w-4 h-4 text-yellow-400" /> Tes Adzan
                        </button>
                        <button
                            onClick={() => sendCommand('screensaver')}
                            className="flex items-center justify-center gap-2 bg-slate-800 text-white p-4 rounded-2xl text-sm font-bold border border-white/5 active:bg-slate-700 transition-colors"
                        >
                            <Moon className="w-4 h-4 text-blue-300" /> Screensaver
                        </button>
                        <button
                            onClick={() => sendCommand('play_infaq')}
                            className="flex items-center justify-center gap-2 bg-slate-800 text-white p-4 rounded-2xl text-sm font-bold border border-white/5 active:bg-slate-700 transition-colors"
                        >
                            <span>🪙</span> QR Infaq
                        </button>
                        <button
                            onClick={() => sendCommand('play_finance_qr')}
                            className="flex items-center justify-center gap-2 bg-emerald-950/60 text-emerald-300 p-4 rounded-2xl text-sm font-bold border border-emerald-500/40 active:scale-95 transition-all shadow-lg shadow-emerald-950/40"
                        >
                            <span>📱</span> QR Keuangan
                        </button>
                        <button
                            onClick={() => sendCommand('play_jumat_qr')}
                            className="flex items-center justify-center gap-2 bg-teal-950/60 text-teal-300 p-4 rounded-2xl text-sm font-bold border border-teal-500/40 active:scale-95 transition-all shadow-lg shadow-teal-950/40 col-span-2 sm:col-span-1"
                        >
                            <span>🕌</span> QR Jum'at
                        </button>
                    </div>
                </section>
            </div>

            {/* Media Tab Contents */}
            {activeTab === 'media' && (
                <div className="space-y-6 animate-fade-in">
                    <section>
                        <div className="flex items-center justify-between mb-4 px-2">
                            <h3 className="text-sm font-bold uppercase tracking-widest text-slate-500">Kontrol Tartil/Tarhim</h3>
                        </div>
                        <div className="bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-3xl p-6 space-y-6">
                            <div className="flex justify-between items-center bg-white/5 p-4 rounded-2xl">
                                <div>
                                    <h4 className="font-bold text-white">Audio Tartil</h4>
                                    <p className="text-[10px] text-slate-400">Putar audio tartil sekarang</p>
                                </div>
                                <button
                                    onClick={() => setCurrentState('tartil')}
                                    className="p-3 bg-blue-600 rounded-xl shadow-lg shadow-blue-500/20 active:scale-95 transition-all"
                                >
                                    <Bell className="w-5 h-5 text-white" />
                                </button>
                            </div>
                            <div className="flex justify-between items-center bg-white/5 p-4 rounded-2xl">
                                <div>
                                    <h4 className="font-bold text-white">Audio Tarhim</h4>
                                    <p className="text-[10px] text-slate-400">Putar audio tarhim sekarang</p>
                                </div>
                                <button
                                    onClick={() => setCurrentState('tarhim')}
                                    className="p-3 bg-emerald-600 rounded-xl shadow-lg shadow-emerald-500/20 active:scale-95 transition-all"
                                >
                                    <Bell className="w-5 h-5 text-white" />
                                </button>
                            </div>
                        </div>
                    </section>

                    <section>
                        <div className="flex items-center justify-between mb-4 px-2">
                            <h3 className="text-sm font-bold uppercase tracking-widest text-slate-500">Live Stream</h3>
                        </div>
                        <div className="grid grid-cols-2 gap-4 bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-3xl p-6">
                            <button
                                onClick={() => sendCommand('set_live_source', { videoId: 'Cm1v4bteXbI' })}
                                className="bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/20 rounded-2xl p-4 flex flex-col items-center gap-2 active:scale-95 transition-all text-center"
                            >
                                <span className="text-2xl">🕋</span>
                                <span className="font-bold text-xs">Makkah Live</span>
                            </button>
                            <button
                                onClick={() => sendCommand('set_live_source', { videoId: '9A1S0xAPVIs' })}
                                className="bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/20 rounded-2xl p-4 flex flex-col items-center gap-2 active:scale-95 transition-all text-center"
                            >
                                <span className="text-2xl">🕌</span>
                                <span className="font-bold text-xs">Madinah Live</span>
                            </button>
                        </div>
                    </section>
                </div>
            )}

            {/* Server Tab Contents */}
            {activeTab === 'jaringan' && (
                <div className="space-y-6 animate-fade-in">
                    <section>
                        <div className="flex items-center justify-between mb-4 px-2">
                            <h3 className="text-sm font-bold uppercase tracking-widest text-slate-500">System Control</h3>
                        </div>
                        <div className="bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-3xl p-4 space-y-3">
                            <button
                                onClick={() => sendCommand('refresh')}
                                className="w-full flex items-center justify-between p-4 bg-white/5 rounded-2xl hover:bg-white/10 active:scale-98 transition-all"
                            >
                                <div className="flex items-center gap-3">
                                    <RefreshCw className="w-5 h-5 text-emerald-400" />
                                    <span className="font-medium">Refresh App</span>
                                </div>
                                <RefreshCw className="w-4 h-4 text-slate-600" />
                            </button>
                            <button
                                onClick={() => sendCommand('stop')}
                                className="w-full flex items-center justify-between p-4 bg-white/5 rounded-2xl hover:bg-red-500/10 active:scale-98 transition-all"
                            >
                                <div className="flex items-center gap-3">
                                    <Power className="w-5 h-5 text-red-400" />
                                    <span className="font-medium text-red-100">Standby Mode</span>
                                </div>
                                <RefreshCw className="w-4 h-4 text-slate-600" />
                            </button>
                        </div>
                    </section>
                </div>
            )}

            {/* Save Button Mockup (Real save happens on input blur/change in current implementation) */}
            <div className="fixed bottom-24 left-4 right-4 md:max-w-md md:mx-auto pointer-events-none opacity-0">
                <button className="w-full bg-blue-600 text-white py-4 rounded-[1.5rem] font-bold shadow-2xl">
                    Saved Automatically
                </button>
            </div>

            {/* Navigation Tabs (Mobile Style) */}
            <nav className="fixed bottom-0 left-0 right-0 bg-slate-900/80 backdrop-blur-2xl border-t border-white/5 px-8 pt-2 pb-6 flex justify-between items-center z-50 md:max-w-md md:mx-auto">
                <button onClick={() => setActiveTab('umum')} className={`flex flex-col items-center gap-1 ${activeTab === 'umum' ? 'text-blue-500' : 'text-slate-500'}`}>
                    <Settings className="w-6 h-6" />
                    <span className="text-[10px] font-bold uppercase tracking-tighter">Umum</span>
                </button>
                <button onClick={() => setActiveTab('media')} className={`flex flex-col items-center gap-1 ${activeTab === 'media' ? 'text-blue-500' : 'text-slate-500'}`}>
                    <ImageIcon className="w-6 h-6" />
                    <span className="text-[10px] font-bold uppercase tracking-tighter">Media</span>
                </button>
                <button onClick={() => setActiveTab('jaringan')} className={`flex flex-col items-center gap-1 ${activeTab === 'jaringan' ? 'text-blue-500' : 'text-slate-500'}`}>
                    <Wifi className="w-6 h-6" />
                    <span className="text-[10px] font-bold uppercase tracking-tighter">Server</span>
                </button>
            </nav>
        </div>
    );
};

export default RemoteDashboard;
