import React from 'react';
import { Zap, Play, Square, ChevronDown, Info } from 'lucide-react';
import { AppStateSettings } from '../../../types/appState';
import { LiveProgressMonitor } from './LiveProgressMonitor';
import { CustomAudioFileItem } from './CustomAudioLibraryTab';

type CustomAudioLiveState = NonNullable<AppStateSettings['customAudio']>['live'];

export interface CustomAudioLiveTabProps {
    live: CustomAudioLiveState;
    customFiles: CustomAudioFileItem[];
    onToggleLive: () => void;
    onUpdateLive: (patch: Partial<CustomAudioLiveState>) => void;
}

export const CustomAudioLiveTab: React.FC<CustomAudioLiveTabProps> = ({
    live,
    customFiles,
    onToggleLive,
    onUpdateLive,
}) => (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="bg-[var(--color-bg-secondary)] rounded-[2.5rem] p-8 border border-[var(--color-border)] shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-[80px] pointer-events-none" />

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-10 relative z-10">
                <div className="flex items-center gap-6">
                    <div
                        className={`w-20 h-20 rounded-[2rem] flex items-center justify-center transition-all duration-700 ${
                            live?.enabled
                                ? 'bg-emerald-500 shadow-[0_0_40px_rgba(16,185,129,0.4)]'
                                : 'bg-white/5 border border-white/10'
                        }`}
                    >
                        <Zap className={`w-10 h-10 ${live?.enabled ? 'text-white animate-pulse' : 'text-white/10'}`} />
                    </div>
                    <div>
                        <div className="flex items-center gap-3 mb-1">
                            <h3 className="text-3xl font-black text-white tracking-tighter uppercase">Siaran Langsung</h3>
                            {live?.enabled && (
                                <span className="px-3 py-1 bg-rose-500 text-white text-[10px] font-black rounded-full animate-pulse shadow-lg shadow-rose-500/30">
                                    ON AIR
                                </span>
                            )}
                        </div>
                        <p className="text-white/30 text-xs font-bold uppercase tracking-widest">
                            Trigger audio instan ke seluruh sistem
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    {live?.enabled ? (
                        <button
                            type="button"
                            onClick={onToggleLive}
                            className="group flex items-center gap-4 px-12 py-5 bg-rose-500 hover:bg-rose-600 text-white rounded-2xl font-black text-sm transition-all shadow-2xl shadow-rose-500/40 active:scale-95 translate-y-0 hover:-translate-y-1"
                        >
                            <Square className="w-5 h-5 fill-current" />
                            HENTIKAN SIARAN
                        </button>
                    ) : (
                        <button
                            type="button"
                            disabled={!live?.selectedFile}
                            onClick={onToggleLive}
                            className="flex items-center gap-4 px-12 py-5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-20 disabled:grayscale disabled:cursor-not-allowed text-white rounded-2xl font-black text-sm transition-all shadow-2xl shadow-emerald-500/40 active:scale-95 translate-y-0 hover:-translate-y-1"
                        >
                            <Play className="w-5 h-5 fill-current" />
                            MULAI SEKARANG
                        </button>
                    )}
                </div>
            </div>

            {live?.enabled && live?.startTime && (
                <div className="mt-12 p-8 bg-black/20 rounded-[2rem] border border-white/5 backdrop-blur-md shadow-inner">
                    <LiveProgressMonitor startTime={live.startTime} durationMinutes={live.duration} />
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-12 bg-white/5 p-8 rounded-[2rem] border border-white/5">
                <div className="space-y-4">
                    <label className="text-[10px] font-black text-[var(--color-accent)] uppercase tracking-[0.3em] ml-2">
                        Konfigurasi Audio
                    </label>
                    <div className="relative group/sel">
                        <select
                            value={live?.selectedFile || ''}
                            onChange={(e) => onUpdateLive({ selectedFile: e.target.value })}
                            className="w-full appearance-none bg-[var(--color-bg-primary)] border border-white/10 rounded-2xl px-6 py-5 outline-none text-white focus:ring-2 focus:ring-emerald-500/30 transition-all font-black text-sm shadow-xl cursor-pointer"
                        >
                            <option value="">-- PILIH FILE MP3 --</option>
                            {customFiles.map((f) => (
                                <option key={f.name} value={f.name}>
                                    {f.name.replace(/_/g, ' ').toUpperCase()}
                                </option>
                            ))}
                        </select>
                        <div className="absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none text-white/20 group-hover/sel:text-emerald-500 transition-colors">
                            <ChevronDown className="w-5 h-5" />
                        </div>
                    </div>
                    <div className="flex items-center gap-2 mt-2 px-2">
                        <Info className="w-3 h-3 text-emerald-500/50" />
                        <p className="text-[9px] text-white/40 font-bold uppercase tracking-widest">
                            Pilih file audio dari tab Library untuk memutar
                        </p>
                    </div>
                </div>

                <div className="space-y-4">
                    <label className="text-[10px] font-black text-[var(--color-accent)] uppercase tracking-[0.3em] ml-2">
                        Durasi Maksimal
                    </label>
                    <div className="relative group/in">
                        <input
                            type="number"
                            min={1}
                            max={120}
                            value={live?.duration || 5}
                            onChange={(e) => onUpdateLive({ duration: parseInt(e.target.value) || 1 })}
                            className="w-full bg-[var(--color-bg-primary)] border border-white/10 rounded-2xl px-6 py-5 pr-20 outline-none text-white font-mono font-black focus:ring-2 focus:ring-[var(--color-accent)] text-lg transition-all shadow-xl"
                        />
                        <span className="absolute right-6 top-1/2 -translate-y-1/2 text-[10px] font-black text-white/20 uppercase tracking-widest group-hover/in:text-[var(--color-accent)] transition-colors">
                            Menit
                        </span>
                    </div>
                    <p className="text-[10px] text-white/20 font-bold ml-2 italic">
                        * Sistem akan berhenti otomatis setelah durasi habis
                    </p>
                </div>
            </div>
        </div>
    </div>
);
