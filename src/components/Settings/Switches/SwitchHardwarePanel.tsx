import React from 'react';
import { Wifi } from 'lucide-react';
import { SwitchSettings } from '../../../types/switchSettings';

export interface SwitchHardwarePanelProps {
    switchSettings: SwitchSettings;
    isAndroid: boolean;
    onChange: (next: SwitchSettings) => void;
}

export const SwitchHardwarePanel: React.FC<SwitchHardwarePanelProps> = ({
    switchSettings,
    isAndroid,
    onChange,
}) => (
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
                                <span className="text-[10px] bg-emerald-500 text-black font-extrabold px-2 py-0.5 rounded-full uppercase">
                                    Android TV
                                </span>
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
                            onChange={(e) => onChange({ ...switchSettings, relayMode: 'wifi', relayIp: e.target.value })}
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
