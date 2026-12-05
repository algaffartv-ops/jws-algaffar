import { useState } from 'react';
import { useAppState } from '../../contexts/AppStateContext';
import {
    SwitchSettings,
    SwitchConfig,
    SwitchSchedule,
    getMaxRelayPins,
    normalizeBoardProfile,
} from '../../types/switchSettings';
import { Zap, Tv, Volume2, Save, Play } from 'lucide-react';
import { PrayerId } from '../../types/appState';
import { invoke } from '@tauri-apps/api/core';
import { logger } from '../../utils/logger';
import { useToast } from '../../contexts/ToastContext';
import { usePlatform } from '../../hooks/usePlatform';
import { SwitchHardwarePanel } from './Switches/SwitchHardwarePanel';
import { SwitchDetailPanel } from './Switches/SwitchDetailPanel';

const SwitchSettingsForm = () => {
    const { settings, updateSettings } = useAppState();
    const { isAndroid } = usePlatform();
    const { showToast } = useToast();
    const [switchSettings, setSwitchSettings] = useState<SwitchSettings>(settings.switches);
    const [selectedSwitchId, setSelectedSwitchId] = useState<string | 'hardware'>(switchSettings.switches[0].id);
    const [isTesting, setIsTesting] = useState<boolean>(false);

    const handleSave = () => {
        updateSettings({
            ...settings,
            switches: switchSettings,
        });
        showToast('Pengaturan saklar berhasil disimpan', 'success');
    };

    const handleTestRelay = async (pin: number) => {
        if (isTesting) return;
        setIsTesting(true);
        try {
            logger.info(`Manual Test: Switching Relay PIN ${pin} to ON`, { pin });
            await invoke('control_relay', {
                pin,
                status: true,
                mode: switchSettings.relayMode,
                ip: switchSettings.relayIp,
                port: switchSettings.usbPort,
                baud: switchSettings.baudRate,
                boardProfile: normalizeBoardProfile(switchSettings.boardProfile),
            });

            setTimeout(async () => {
                try {
                    await invoke('control_relay', {
                        pin,
                        status: false,
                        mode: switchSettings.relayMode,
                        ip: switchSettings.relayIp,
                        port: switchSettings.usbPort,
                        baud: switchSettings.baudRate,
                        boardProfile: normalizeBoardProfile(switchSettings.boardProfile),
                    });
                    setIsTesting(false);
                } catch (err) {
                    logger.error('Failed to turn off relay after test', err instanceof Error ? err : new Error(String(err)));
                    setIsTesting(false);
                }
            }, 2000);
        } catch (err) {
            logger.error('Manual test failed', err instanceof Error ? err : new Error(String(err)));
            showToast(`Gagal mengetes saklar: ${err}`, 'error');
            setIsTesting(false);
        }
    };

    const updateSwitch = (id: string, updates: Partial<SwitchConfig>) => {
        setSwitchSettings((prev) => ({
            ...prev,
            switches: prev.switches.map((sw) => (sw.id === id ? { ...sw, ...updates } : sw)),
        }));
    };

    const updateSchedule = (switchId: string, prayerId: PrayerId, updates: Partial<SwitchSchedule>) => {
        const sw = switchSettings.switches.find((s) => s.id === switchId);
        if (!sw) return;

        updateSwitch(switchId, {
            schedules: {
                ...sw.schedules,
                [prayerId]: { ...sw.schedules[prayerId], ...updates },
            },
        });
    };

    const maxPins = getMaxRelayPins(switchSettings.boardProfile);
    const visibleSwitches = switchSettings.switches.filter((sw) => sw.pin >= 1 && sw.pin <= maxPins);
    const selectedSwitch = visibleSwitches.find((sw) => sw.id === selectedSwitchId);
    const isMasterEnabled = switchSettings.enabled ?? true;

    const handleHardwareChange = (next: SwitchSettings) => {
        const nextMax = getMaxRelayPins(next.boardProfile);
        const currentSelected = next.switches.find((sw) => sw.id === selectedSwitchId);
        if (currentSelected && currentSelected.pin > nextMax) {
            setSelectedSwitchId('hardware');
        }
        setSwitchSettings(next);
    };

    const handleToggleMaster = () => {
        const nextEnabled = !isMasterEnabled;
        const updated: SwitchSettings = { ...switchSettings, enabled: nextEnabled };
        setSwitchSettings(updated);
        updateSettings({
            ...settings,
            switches: updated,
        });
        showToast(
            nextEnabled ? 'Fitur Hardware Saklar diaktifkan' : 'Fitur Hardware Saklar dinonaktifkan',
            'info'
        );
    };

    return (
        <div className="flex flex-col h-full gap-5 overflow-hidden">
            {/* Master Toggle Card */}
            <div className="flex items-center justify-between p-4 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] shrink-0">
                <div className="flex items-center gap-3">
                    <div
                        className={`p-2.5 rounded-xl ${
                            isMasterEnabled ? 'bg-blue-500/20 text-blue-400' : 'bg-zinc-600/20 text-zinc-400'
                        }`}
                    >
                        <Zap size={20} />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-[var(--color-text-primary)]">
                                Status Hardware Saklar (Relay Otomatis)
                            </span>
                            <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                                    isMasterEnabled
                                        ? 'bg-emerald-500/20 text-emerald-400'
                                        : 'bg-zinc-600/30 text-zinc-400'
                                }`}
                            >
                                {isMasterEnabled ? 'AKTIF' : 'NON-AKTIF'}
                            </span>
                        </div>
                        <p className="text-xs text-[var(--color-text-secondary)]">
                            Aktifkan untuk mengelola koneksi USB / WiFi dan jadwal otomasi {maxPins} channel relay.
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    role="switch"
                    aria-checked={isMasterEnabled}
                    onClick={handleToggleMaster}
                    className={`w-14 h-8 rounded-full relative transition-colors duration-300 shrink-0 ${
                        isMasterEnabled ? 'bg-emerald-500' : 'bg-zinc-600'
                    }`}
                    title={isMasterEnabled ? 'Nonaktifkan Hardware Saklar' : 'Aktifkan Hardware Saklar'}
                >
                    <div
                        className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all duration-300 ${
                            isMasterEnabled ? 'left-7' : 'left-1'
                        }`}
                    />
                </button>
            </div>

            {!isMasterEnabled ? (
                <div className="p-6 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-sm text-amber-200/80">
                    Fitur <strong>Hardware Saklar</strong> sedang dinonaktifkan. Seluruh jadwal otomasi relay tidak akan dieksekusi sampai saklar di atas diaktifkan.
                </div>
            ) : (
                <div className="flex flex-1 gap-6 overflow-hidden">
                    {/* Left Sidebar */}
                    <div className="w-64 border-r border-white/10 flex flex-col gap-2 pr-4 overflow-y-auto">
                        <button
                            type="button"
                            onClick={() => setSelectedSwitchId('hardware')}
                            className={`flex items-center gap-3 p-3 rounded-xl transition-all ${
                                selectedSwitchId === 'hardware'
                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20'
                                    : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white'
                            }`}
                        >
                            <div className={`p-2 rounded-lg ${selectedSwitchId === 'hardware' ? 'bg-white/20' : 'bg-white/5'}`}>
                                <Tv size={18} />
                            </div>
                            <div className="flex flex-col items-start overflow-hidden">
                                <span className="text-sm font-bold truncate w-full">KONFIGURASI</span>
                                <span className="text-[10px] opacity-60">Mode Hardware</span>
                            </div>
                        </button>

                        <div className="h-px bg-white/10 my-2" />
                        <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-white/40">
                            Channel ({visibleSwitches.length}/{maxPins})
                        </div>
                        {visibleSwitches.map((sw) => (
                            <button
                                key={sw.id}
                                type="button"
                                onClick={() => setSelectedSwitchId(sw.id)}
                                className={`flex items-center gap-3 p-3 rounded-xl transition-all ${
                                    selectedSwitchId === sw.id
                                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20'
                                        : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white'
                                }`}
                            >
                                <div className={`p-2 rounded-lg ${selectedSwitchId === sw.id ? 'bg-white/20' : 'bg-white/5'}`}>
                                    {sw.id.includes('audio') ? (
                                        <Volume2 size={18} />
                                    ) : sw.id.includes('ac') ? (
                                        <Tv size={18} />
                                    ) : (
                                        <Zap size={18} />
                                    )}
                                </div>
                                <div className="flex flex-col items-start overflow-hidden">
                                    <span className="text-sm font-semibold truncate w-full">{sw.label}</span>
                                    <span className="text-[10px] opacity-60">PIN {sw.pin}</span>
                                </div>
                            </button>
                        ))}
                    </div>

                    {/* Right Detail Pane */}
                    <div className="flex-1 flex flex-col overflow-hidden">
                        <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/10 sticky top-0 bg-[#0a0a0a] z-20">
                            <h2 className="text-xl font-bold text-white flex items-center gap-2">
                                {selectedSwitch ? <Zap className="text-blue-500" /> : <Tv className="text-blue-500" />}
                                {selectedSwitch ? `Saklar: ${selectedSwitch.label}` : 'Konfigurasi Hardware'}
                            </h2>
                            <div className="flex items-center gap-3">
                                {selectedSwitch && (
                                    <button
                                        type="button"
                                        onClick={() => handleTestRelay(selectedSwitch.pin)}
                                        disabled={isTesting}
                                        className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold transition-all ${
                                            isTesting
                                                ? 'bg-amber-500/50 text-white cursor-wait'
                                                : 'bg-amber-500 hover:bg-amber-400 text-black shadow-lg shadow-amber-900/20 active:scale-95'
                                        }`}
                                    >
                                        <Play size={18} fill={isTesting ? 'none' : 'currentColor'} />
                                        {isTesting ? 'Mengetes...' : 'Test Saklar'}
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={handleSave}
                                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-bold px-6 py-2.5 rounded-xl transition-all shadow-lg shadow-blue-900/20 active:scale-95"
                                >
                                    <Save size={18} /> Simpan
                                </button>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto pr-2 pb-10">
                            {selectedSwitch ? (
                                <SwitchDetailPanel
                                    selectedSwitch={selectedSwitch}
                                    onUpdateSwitch={(updates) => updateSwitch(selectedSwitch.id, updates)}
                                    onUpdateSchedule={(prayerId, updates) =>
                                        updateSchedule(selectedSwitch.id, prayerId, updates)
                                    }
                                />
                            ) : selectedSwitchId === 'hardware' ? (
                                <SwitchHardwarePanel
                                    switchSettings={switchSettings}
                                    isAndroid={isAndroid}
                                    onChange={handleHardwareChange}
                                />
                            ) : (
                                <div className="flex-1 flex flex-col items-center justify-center text-white/20">
                                    <Zap size={64} className="mb-4 opacity-5" />
                                    <p>Pilih saklar untuk mengatur jadwal</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SwitchSettingsForm;
