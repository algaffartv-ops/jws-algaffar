import { useState } from 'react';
import { useAppState } from '../../contexts/AppStateContext';
import { SwitchSettings, SwitchConfig, SwitchSchedule } from '../../types/switchSettings';
import { Zap, Clock, Tv, Volume2, Save, Play, Wifi } from 'lucide-react';
import { PrayerId } from '../../types/appState';
import { invoke } from '@tauri-apps/api/core';
import { logger } from '../../utils/logger';
import { useToast } from '../../contexts/ToastContext';
import { usePlatform } from '../../hooks/usePlatform';

const PRAYERS: { id: PrayerId; label: string }[] = [
    { id: 'fajr', label: 'Subuh' },
    { id: 'dhuhr', label: 'Dzuhur' },
    { id: 'asr', label: 'Ashar' },
    { id: 'maghrib', label: 'Maghrib' },
    { id: 'isha', label: 'Isya' },
];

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
            switches: switchSettings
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
                baud: switchSettings.baudRate
            });

            // Auto-off after 2 seconds for testing
            setTimeout(async () => {
                try {
                    await invoke('control_relay', {
                        pin,
                        status: false,
                        mode: switchSettings.relayMode,
                        ip: switchSettings.relayIp,
                        port: switchSettings.usbPort,
                        baud: switchSettings.baudRate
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
        setSwitchSettings(prev => ({
            ...prev,
            switches: prev.switches.map(sw => sw.id === id ? { ...sw, ...updates } : sw)
        }));
    };

    const updateSchedule = (switchId: string, prayerId: PrayerId, updates: Partial<SwitchSchedule>) => {
        const sw = switchSettings.switches.find(s => s.id === switchId);
        if (!sw) return;

        updateSwitch(switchId, {
            schedules: {
                ...sw.schedules,
                [prayerId]: { ...sw.schedules[prayerId], ...updates }
            }
        });
    };

    const selectedSwitch = switchSettings.switches.find(sw => sw.id === selectedSwitchId);
    const isMasterEnabled = switchSettings.enabled ?? true;

    const handleToggleMaster = () => {
        const nextEnabled = !isMasterEnabled;
        const updated: SwitchSettings = { ...switchSettings, enabled: nextEnabled };
        setSwitchSettings(updated);
        updateSettings({
            ...settings,
            switches: updated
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
                    <div className={`p-2.5 rounded-xl ${isMasterEnabled ? 'bg-blue-500/20 text-blue-400' : 'bg-zinc-600/20 text-zinc-400'}`}>
                        <Zap size={20} />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-[var(--color-text-primary)]">Status Hardware Saklar (Relay Otomatis)</span>
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${isMasterEnabled ? 'bg-emerald-500/20 text-emerald-400' : 'bg-zinc-600/30 text-zinc-400'}`}>
                                {isMasterEnabled ? 'AKTIF' : 'NON-AKTIF'}
                            </span>
                        </div>
                        <p className="text-xs text-[var(--color-text-secondary)]">
                            Aktifkan untuk mengelola koneksi USB Serial / WiFi ESP32 dan jadwal otomasi 8 channel relay.
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={handleToggleMaster}
                    className={`w-14 h-8 rounded-full relative transition-colors duration-300 shrink-0 ${isMasterEnabled ? 'bg-emerald-500' : 'bg-zinc-600'}`}
                    title={isMasterEnabled ? 'Nonaktifkan Hardware Saklar' : 'Aktifkan Hardware Saklar'}
                >
                    <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all duration-300 ${isMasterEnabled ? 'left-7' : 'left-1'}`} />
                </button>
            </div>

            {!isMasterEnabled ? (
                <div className="p-6 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-sm text-amber-200/80">
                    Fitur <strong>Hardware Saklar</strong> sedang dinonaktifkan. Seluruh jadwal otomasi relay tidak akan dieksekusi sampai saklar di atas diaktifkan.
                </div>
            ) : (
            <div className="flex flex-1 gap-6 overflow-hidden">
            {/* Left Sidebar: Switch List */}
            <div className="w-64 border-r border-white/10 flex flex-col gap-2 pr-4 overflow-y-auto">
                <button
                    onClick={() => setSelectedSwitchId('hardware')}
                    className={`flex items-center gap-3 p-3 rounded-xl transition-all ${selectedSwitchId === 'hardware'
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
                {switchSettings.switches.map((sw) => (
                    <button
                        key={sw.id}
                        onClick={() => setSelectedSwitchId(sw.id)}
                        className={`flex items-center gap-3 p-3 rounded-xl transition-all ${selectedSwitchId === sw.id
                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20'
                            : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white'
                            }`}
                    >
                        <div className={`p-2 rounded-lg ${selectedSwitchId === sw.id ? 'bg-white/20' : 'bg-white/5'}`}>
                            {sw.id.includes('audio') ? <Volume2 size={18} /> :
                                sw.id.includes('ac') ? <Tv size={18} /> : <Zap size={18} />}
                        </div>
                        <div className="flex flex-col items-start overflow-hidden">
                            <span className="text-sm font-semibold truncate w-full">{sw.label}</span>
                            <span className="text-[10px] opacity-60">PIN {sw.pin}</span>
                        </div>
                    </button>
                ))}
            </div>

            {/* Right: Detailed Form */}
            <div className="flex-1 flex flex-col overflow-hidden">
                {/* Fixed Header for Save Button */}
                <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/10 sticky top-0 bg-[#0a0a0a] z-20">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        {selectedSwitch ? <Zap className="text-blue-500" /> : <Tv className="text-blue-500" />}
                        {selectedSwitch ? `Saklar: ${selectedSwitch.label}` : 'Konfigurasi Hardware'}
                    </h2>
                    <div className="flex items-center gap-3">
                        {selectedSwitch && (
                            <button
                                onClick={() => handleTestRelay(selectedSwitch.pin)}
                                disabled={isTesting}
                                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold transition-all ${isTesting
                                    ? 'bg-amber-500/50 text-white cursor-wait'
                                    : 'bg-amber-500 hover:bg-amber-400 text-black shadow-lg shadow-amber-900/20 active:scale-95'
                                    }`}
                            >
                                <Play size={18} fill={isTesting ? 'none' : 'currentColor'} />
                                {isTesting ? 'Mengetes...' : 'Test Saklar'}
                            </button>
                        )}
                        <button
                            onClick={handleSave}
                            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-bold px-6 py-2.5 rounded-xl transition-all shadow-lg shadow-blue-900/20 active:scale-95"
                        >
                            <Save size={18} /> Simpan
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto pr-2 pb-10">
                    {selectedSwitch ? (
                        <div className="space-y-6">
                            {/* Header Section with Editable Label */}
                            <div className="flex items-center justify-between bg-white/5 p-4 rounded-2xl border border-white/10">
                                <div className="flex-1 mr-4">
                                    <label className="text-xs uppercase tracking-wider text-white/40 font-bold mb-1 block">Nama Saklar</label>
                                    <input
                                        type="text"
                                        value={selectedSwitch.label}
                                        onChange={(e) => updateSwitch(selectedSwitch.id, { label: e.target.value.toUpperCase() })}
                                        className="bg-transparent text-xl font-bold text-white border-b border-white/10 focus:border-blue-500/50 focus:outline-none w-full pb-1 transition-colors"
                                        placeholder="Nama Saklar..."
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => updateSwitch(selectedSwitch.id, { enabled: !selectedSwitch.enabled })}
                                    className="flex items-center group outline-none"
                                >
                                    <span className="mr-3 text-sm text-white/60 group-focus:text-white">Aktif</span>
                                    <div className="relative">
                                        <div className={`block w-12 h-7 rounded-full transition-colors focus-within:ring-2 focus-within:ring-blue-500 ${selectedSwitch.enabled ? 'bg-blue-500' : 'bg-white/10'}`}>
                                            <div className={`dot absolute left-1 top-1 bg-white w-5 h-5 rounded-full transition-transform ${selectedSwitch.enabled ? 'translate-x-5' : ''}`}></div>
                                        </div>
                                    </div>
                                </button>
                            </div>

                            {/* Trigger Type Selection (Prayer vs State) */}
                            <div className="flex bg-white/5 p-1 rounded-xl border border-white/5">
                                <button
                                    onClick={() => updateSwitch(selectedSwitch.id, { triggerType: 'prayer' })}
                                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg transition-all text-sm font-bold ${selectedSwitch.triggerType === 'prayer'
                                        ? 'bg-blue-600 text-white shadow-lg'
                                        : 'text-white/40 hover:text-white/60'
                                        }`}
                                >
                                    <Clock size={16} /> Berdasarkan Waktu Sholat
                                </button>
                                <button
                                    onClick={() => {
                                        // Ensure basic state structure exists
                                        const updates: Partial<SwitchConfig> = { triggerType: 'state' };
                                        if (!selectedSwitch.onState) updates.onState = { state: 'adzan', offset: 0 };
                                        if (!selectedSwitch.offState) updates.offState = { state: 'pelaksanaan_sholat', offset: 5 };
                                        updateSwitch(selectedSwitch.id, updates);
                                    }}
                                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg transition-all text-sm font-bold ${selectedSwitch.triggerType === 'state'
                                        ? 'bg-blue-600 text-white shadow-lg'
                                        : 'text-white/40 hover:text-white/60'
                                        }`}
                                >
                                    <Zap size={16} /> Berdasarkan Status Aplikasi
                                </button>
                            </div>

                            {selectedSwitch.triggerType === 'prayer' ? (
                                <div className="grid grid-cols-1 gap-4">
                                    <div className="p-2">
                                        <h4 className="text-sm font-bold text-blue-400 flex items-center gap-2 mb-1">
                                            <Clock size={18} /> Penjadwalan Waktu Sholat
                                        </h4>
                                        <p className="text-xs text-white/40 mb-4">Saklar akan otomatis ON/OFF mengikuti jadwal sholat harian.</p>
                                    </div>
                                    {PRAYERS.map((prayer) => (
                                        <div key={prayer.id} className="bg-white/5 p-5 rounded-2xl border border-white/5 hover:border-white/10 transition-all group">
                                            <div className="flex items-center gap-3 mb-4">
                                                <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-400 group-hover:bg-blue-500 group-hover:text-white transition-all">
                                                    <Clock size={20} />
                                                </div>
                                                <span className="font-bold text-lg text-white">{prayer.label}</span>
                                            </div>

                                            <div className="grid grid-cols-2 gap-6">
                                                <div className="space-y-2">
                                                    <label className="text-xs uppercase tracking-wider text-white/40 font-bold ml-1">Menyala Sebelum (Menit)</label>
                                                    <input
                                                        type="number"
                                                        placeholder="Kosongkan jika tidak dipakai"
                                                        value={selectedSwitch.schedules[prayer.id].onOffset || ''}
                                                        onChange={(e) => updateSchedule(selectedSwitch.id, prayer.id, { onOffset: e.target.value ? parseInt(e.target.value) : null })}
                                                        className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="text-xs uppercase tracking-wider text-white/40 font-bold ml-1">Padam Sesudah (Menit)</label>
                                                    <input
                                                        type="number"
                                                        placeholder="Kosongkan jika tidak dipakai"
                                                        value={selectedSwitch.schedules[prayer.id].offOffset || ''}
                                                        onChange={(e) => updateSchedule(selectedSwitch.id, prayer.id, { offOffset: e.target.value ? parseInt(e.target.value) : null })}
                                                        className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-6">
                                    <div className="space-y-4">
                                        <h4 className="font-bold text-blue-400 flex items-center gap-2">
                                            <Zap size={18} /> Trigger Berdasarkan State
                                        </h4>

                                        <div className="grid grid-cols-2 gap-6">
                                            <div className="space-y-3">
                                                <label className="text-sm text-white/60 font-medium">Kondisi Menyala (ON)</label>
                                                <div className="flex gap-2">
                                                    <select
                                                        value={selectedSwitch.onState?.state}
                                                        onChange={(e) => updateSwitch(selectedSwitch.id, { onState: { ...selectedSwitch.onState!, state: e.target.value } })}
                                                        className="flex-1 border border-white/10 rounded-xl p-3 text-sm"
                                                    >
                                                        <option value="tartil">Saat Tartil</option>
                                                        <option value="adzan">Saat Adzan</option>
                                                        <option value="pelaksanaan_sholat">Saat Sholat</option>
                                                    </select>
                                                    <input
                                                        type="number"
                                                        value={selectedSwitch.onState?.offset}
                                                        onChange={(e) => updateSwitch(selectedSwitch.id, { onState: { ...selectedSwitch.onState!, offset: parseInt(e.target.value) } })}
                                                        className="w-20 bg-black/40 border border-white/10 rounded-xl p-3 text-white text-center text-sm"
                                                    />
                                                </div>
                                                <p className="text-[10px] text-white/40 ml-1 mt-1">* Offset negatif = SEBELUM, positif = SESUDAH</p>
                                            </div>

                                            <div className="space-y-3">
                                                <label className="text-sm text-white/60 font-medium">Kondisi Padam (OFF)</label>
                                                <div className="flex gap-2">
                                                    <select
                                                        value={selectedSwitch.offState?.state}
                                                        onChange={(e) => updateSwitch(selectedSwitch.id, { offState: { ...selectedSwitch.offState!, state: e.target.value } })}
                                                        className="flex-1 border border-white/10 rounded-xl p-3 text-sm"
                                                    >
                                                        <option value="tartil">Saat Tartil</option>
                                                        <option value="adzan">Saat Adzan</option>
                                                        <option value="pelaksanaan_sholat">Saat Sholat</option>
                                                    </select>
                                                    <input
                                                        type="number"
                                                        value={selectedSwitch.offState?.offset}
                                                        onChange={(e) => updateSwitch(selectedSwitch.id, { offState: { ...selectedSwitch.offState!, offset: parseInt(e.target.value) } })}
                                                        className="w-20 bg-black/40 border border-white/10 rounded-xl p-3 text-white text-center text-sm"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : selectedSwitchId === 'hardware' ? (
                        <div className="space-y-6 pb-20">
                            <div className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-6">
                                {isAndroid ? (
                                    <div className="space-y-6">
                                        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3">
                                            <div className="p-2 bg-emerald-500/20 rounded-xl text-emerald-400 shrink-0">
                                                <Wifi size={20} />
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="font-bold text-emerald-400 text-sm">Mode WiFi (ESP32) Aktif</span>
                                                    <span className="text-[10px] bg-emerald-500 text-black font-extrabold px-2 py-0.5 rounded-full uppercase">Android TV</span>
                                                </div>
                                                <p className="text-xs text-white/70 leading-relaxed">
                                                    Pada perangkat Android TV, kontrol saklar otomatis (pengeras suara/lampu) terhubung secara nirkabel melalui board Relay WiFi (ESP32 / ESP8266). Port USB Serial dinonaktifkan khusus untuk stabilitas sistem TV.
                                                </p>
                                            </div>
                                        </div>

                                        <div className="space-y-3">
                                            <label className="text-sm text-white/70 font-medium flex items-center justify-between">
                                                <span>Alamat IP Relay (ESP32)</span>
                                                <span className="text-xs text-blue-400 font-mono">Port Default: 80</span>
                                            </label>
                                            <input
                                                type="text"
                                                value={switchSettings.relayIp}
                                                onChange={(e) => setSwitchSettings({ ...switchSettings, relayMode: 'wifi', relayIp: e.target.value })}
                                                className="w-full bg-black/40 border border-white/10 rounded-xl p-3.5 text-white font-mono focus:border-blue-500 outline-none"
                                                placeholder="Contoh: 192.168.1.50"
                                            />
                                            <p className="text-[11px] text-white/40">
                                                Pastikan board relay ESP32 terhubung ke router WiFi yang sama dengan TV.
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 gap-6">
                                        <div className="space-y-3">
                                            <label className="text-sm text-white/60 font-medium">Mode Koneksi Hardware</label>
                                            <div className="flex gap-2 p-1 bg-black/40 rounded-xl">
                                                <button
                                                    onClick={() => setSwitchSettings({ ...switchSettings, relayMode: 'serial' })}
                                                    className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${switchSettings.relayMode === 'serial' ? 'bg-blue-600 text-white shadow-lg' : 'text-white/40'}`}
                                                >
                                                    USB SERIAL (PC)
                                                </button>
                                                <button
                                                    onClick={() => setSwitchSettings({ ...switchSettings, relayMode: 'wifi' })}
                                                    className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${switchSettings.relayMode === 'wifi' ? 'bg-blue-600 text-white shadow-lg' : 'text-white/40'}`}
                                                >
                                                    WIFI (ESP32)
                                                </button>
                                            </div>
                                            <p className="text-[10px] text-white/40">
                                                * Desktop PC/NUC mendukung Serial USB (/dev/ttyUSB atau COM) dan WiFi Relay.
                                            </p>
                                        </div>

                                        {switchSettings.relayMode === 'wifi' ? (
                                            <div className="space-y-3">
                                                <label className="text-sm text-white/60 font-medium">Alamat IP Relay (ESP32)</label>
                                                <input
                                                    type="text"
                                                    value={switchSettings.relayIp}
                                                    onChange={(e) => setSwitchSettings({ ...switchSettings, relayIp: e.target.value })}
                                                    className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white focus:border-blue-500 outline-none font-mono"
                                                    placeholder="Contoh: 192.168.1.50"
                                                />
                                            </div>
                                        ) : (
                                            <>
                                                <div className="space-y-3">
                                                    <label className="text-sm text-white/60 font-medium">Port Serial (Desktop)</label>
                                                    <input
                                                        type="text"
                                                        value={switchSettings.usbPort}
                                                        onChange={(e) => setSwitchSettings({ ...switchSettings, usbPort: e.target.value })}
                                                        className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white focus:border-blue-500 outline-none font-mono"
                                                        placeholder="/dev/ttyUSB0 atau COM3"
                                                    />
                                                </div>
                                                <div className="space-y-3">
                                                    <label className="text-sm text-white/60 font-medium">Baud Rate</label>
                                                    <select
                                                        value={switchSettings.baudRate}
                                                        onChange={(e) => setSwitchSettings({ ...switchSettings, baudRate: parseInt(e.target.value) })}
                                                        className="w-full border border-white/10 rounded-xl p-3 focus:border-blue-500 outline-none bg-black/40 text-white"
                                                    >
                                                        <option value={9600}>9600</option>
                                                        <option value={115200}>115200</option>
                                                    </select>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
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
