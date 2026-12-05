import React from 'react';
import { Wifi, Cpu, Usb } from 'lucide-react';
import {
    BOARD_PROFILES,
    BoardProfile,
    SwitchSettings,
    normalizeBoardProfile,
} from '../../../types/switchSettings';

export interface SwitchHardwarePanelProps {
    switchSettings: SwitchSettings;
    isAndroid: boolean;
    onChange: (next: SwitchSettings) => void;
}

export const SwitchHardwarePanel: React.FC<SwitchHardwarePanelProps> = ({
    switchSettings,
    isAndroid,
    onChange,
}) => {
    const activeProfile = normalizeBoardProfile(switchSettings.boardProfile);
    const activeProfileMeta = BOARD_PROFILES.find((p) => p.id === activeProfile) ?? BOARD_PROFILES[0];
    const isUsbHidProfile = activeProfile === 'usb_relay';

    const handleSelectProfile = (profile: BoardProfile) => {
        onChange({
            ...switchSettings,
            boardProfile: profile,
            relayMode: profile === 'usb_relay' ? 'serial' : switchSettings.relayMode,
        });
    };

    return (
        <div className="space-y-6 pb-20">
            {/* Profil Board Relay */}
            <div className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <Cpu size={18} className="text-blue-400" />
                            Profil Board Relay
                        </h3>
                        <p className="text-xs text-white/50 mt-0.5">
                            Pilih tipe modul relay untuk menentukan jumlah channel aktif ({activeProfileMeta.channels} Channel).
                        </p>
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                        {activeProfileMeta.channels} Channel
                    </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {BOARD_PROFILES.map((profile) => {
                        const isSelected = activeProfile === profile.id;
                        return (
                            <button
                                key={profile.id}
                                type="button"
                                onClick={() => handleSelectProfile(profile.id)}
                                className={`p-4 rounded-2xl border text-left transition-all ${
                                    isSelected
                                        ? 'bg-blue-600/20 border-blue-500 text-white shadow-lg shadow-blue-900/20'
                                        : 'bg-black/30 border-white/10 text-white/60 hover:bg-white/5 hover:text-white'
                                }`}
                            >
                                <div className="flex items-center justify-between mb-1">
                                    <span className="font-bold text-sm">{profile.label}</span>
                                    <span
                                        className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                                            isSelected
                                                ? 'bg-blue-500 text-white'
                                                : 'bg-white/10 text-white/60'
                                        }`}
                                    >
                                        {profile.channels} CH
                                    </span>
                                </div>
                                <p className="text-[11px] opacity-75 leading-snug">{profile.description}</p>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Koneksi Hardware */}
            <div className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-6">
                {isUsbHidProfile ? (
                    <div className="space-y-5">
                        <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-start gap-3">
                            <div className="p-2 bg-blue-500/20 rounded-xl text-blue-400 shrink-0">
                                <Usb size={20} />
                            </div>
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="font-bold text-blue-300 text-sm">
                                        Mode USB HID / Relay 2 Channel Aktif
                                    </span>
                                    <span className="text-[10px] bg-blue-500 text-white font-extrabold px-2 py-0.5 rounded-full uppercase">
                                        2 Channel
                                    </span>
                                </div>
                                <p className="text-xs text-white/70 leading-relaxed">
                                    Hanya PIN 1 dan PIN 2 yang aktif. Koneksi dikirim melalui port USB dengan protokol biner USB Relay (LCUS / HID).
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                            <div className="space-y-3">
                                <label className="text-sm text-white/60 font-medium">Port USB / Serial</label>
                                <input
                                    type="text"
                                    value={switchSettings.usbPort}
                                    onChange={(e) => onChange({ ...switchSettings, relayMode: 'serial', usbPort: e.target.value })}
                                    className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white focus:border-blue-500 outline-none font-mono"
                                    placeholder="/dev/ttyUSB0 atau COM3"
                                />
                            </div>
                            <div className="space-y-3">
                                <label className="text-sm text-white/60 font-medium">Baud Rate</label>
                                <select
                                    value={switchSettings.baudRate}
                                    onChange={(e) => onChange({ ...switchSettings, baudRate: parseInt(e.target.value) })}
                                    className="w-full border border-white/10 rounded-xl p-3 focus:border-blue-500 outline-none bg-black/40 text-white"
                                >
                                    <option value={9600}>9600</option>
                                    <option value={115200}>115200</option>
                                </select>
                            </div>
                        </div>
                    </div>
                ) : isAndroid ? (
                    <div className="space-y-6">
                        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3">
                            <div className="p-2 bg-emerald-500/20 rounded-xl text-emerald-400 shrink-0">
                                <Wifi size={20} />
                            </div>
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="font-bold text-emerald-400 text-sm">
                                        Mode WiFi ({activeProfileMeta.label}) Aktif
                                    </span>
                                    <span className="text-[10px] bg-emerald-500 text-black font-extrabold px-2 py-0.5 rounded-full uppercase">
                                        Android TV
                                    </span>
                                </div>
                                <p className="text-xs text-white/70 leading-relaxed">
                                    Kontrol saklar otomatis terhubung secara nirkabel melalui board Relay WiFi ({activeProfileMeta.label}).
                                </p>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <label className="text-sm text-white/70 font-medium flex items-center justify-between">
                                <span>Alamat IP Relay ({activeProfileMeta.label})</span>
                                <span className="text-xs text-blue-400 font-mono">Port Default: 80</span>
                            </label>
                            <input
                                type="text"
                                value={switchSettings.relayIp}
                                onChange={(e) => onChange({ ...switchSettings, relayMode: 'wifi', relayIp: e.target.value })}
                                className="w-full bg-black/40 border border-white/10 rounded-xl p-3.5 text-white font-mono focus:border-blue-500 outline-none"
                                placeholder="Contoh: 192.168.1.50"
                            />
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-3">
                            <label className="text-sm text-white/60 font-medium">Mode Koneksi Hardware</label>
                            <div className="flex gap-2 p-1 bg-black/40 rounded-xl">
                                <button
                                    type="button"
                                    onClick={() => onChange({ ...switchSettings, relayMode: 'serial' })}
                                    className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${
                                        switchSettings.relayMode === 'serial'
                                            ? 'bg-blue-600 text-white shadow-lg'
                                            : 'text-white/40'
                                    }`}
                                >
                                    USB SERIAL (PC)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onChange({ ...switchSettings, relayMode: 'wifi' })}
                                    className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${
                                        switchSettings.relayMode === 'wifi'
                                            ? 'bg-blue-600 text-white shadow-lg'
                                            : 'text-white/40'
                                    }`}
                                >
                                    WIFI ({activeProfile === 'wemos_d1' ? 'WEMOS' : 'ESP32'})
                                </button>
                            </div>
                            <p className="text-[10px] text-white/40">
                                * Mendukung {activeProfileMeta.label} via Serial USB (/dev/ttyUSB atau COM) dan WiFi Relay.
                            </p>
                        </div>

                        {switchSettings.relayMode === 'wifi' ? (
                            <div className="space-y-3">
                                <label className="text-sm text-white/60 font-medium">
                                    Alamat IP Relay ({activeProfileMeta.label})
                                </label>
                                <input
                                    type="text"
                                    value={switchSettings.relayIp}
                                    onChange={(e) => onChange({ ...switchSettings, relayIp: e.target.value })}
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
                                        onChange={(e) => onChange({ ...switchSettings, usbPort: e.target.value })}
                                        className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white focus:border-blue-500 outline-none font-mono"
                                        placeholder="/dev/ttyUSB0 atau COM3"
                                    />
                                </div>
                                <div className="space-y-3">
                                    <label className="text-sm text-white/60 font-medium">Baud Rate</label>
                                    <select
                                        value={switchSettings.baudRate}
                                        onChange={(e) => onChange({ ...switchSettings, baudRate: parseInt(e.target.value) })}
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
    );
};
