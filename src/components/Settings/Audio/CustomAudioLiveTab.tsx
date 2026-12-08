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
    <div className="space-y-6">
        <div className="bg-[var(--color-bg-secondary)] rounded-xl p-6 border border-[var(--color-border)] shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div
                        className={`p-2.5 rounded-lg ${
                            live?.enabled
                                ? 'bg-rose-500/20 text-rose-400'
                                : 'bg-[var(--color-accent)]/20 text-[var(--color-accent)]'
                        }`}
                    >
                        <Zap className={`w-5 h-5 ${live?.enabled ? 'animate-pulse' : ''}`} />
                    </div>
                    <div>
                        <div className="flex items-center gap-2.5">
                            <h4 className="font-bold text-[var(--color-text-primary)]">Siaran Langsung</h4>
                            {live?.enabled && (
                                <span className="px-2 py-0.5 bg-rose-500 text-white text-[10px] font-bold rounded-full animate-pulse">
                                    ON AIR
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-[var(--color-text-secondary)]">
                            Putar audio pengumuman secara langsung ke speaker masjid
                        </p>
                    </div>
                </div>

                <div className="flex items-center">
                    {live?.enabled ? (
                        <button
                            type="button"
                            onClick={onToggleLive}
                            className="flex items-center gap-2 px-5 py-2.5 bg-rose-500 hover:bg-rose-600 text-white rounded-lg font-bold text-xs transition-all shadow-sm"
                        >
                            <Square className="w-4 h-4 fill-current" />
                            Hentikan Siaran
                        </button>
                    ) : (
                        <button
                            type="button"
                            disabled={!live?.selectedFile}
                            onClick={onToggleLive}
                            className="flex items-center gap-2 px-5 py-2.5 bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-[var(--color-bg-secondary)] rounded-lg font-bold text-xs transition-all shadow-sm"
                        >
                            <Play className="w-4 h-4 fill-current" />
                            Mulai Sekarang
                        </button>
                    )}
                </div>
            </div>

            {live?.enabled && live?.startTime && (
                <div className="p-4 bg-[var(--color-bg-primary)] rounded-xl border border-[var(--color-border)]">
                    <LiveProgressMonitor startTime={live.startTime} durationMinutes={live.duration} />
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 bg-[var(--color-bg-primary)]/60 p-5 rounded-xl border border-[var(--color-border)]">
                <div className="space-y-2">
                    <label className="block text-xs font-bold text-[var(--color-text-primary)]">
                        Pilih File Audio
                    </label>
                    <div className="relative">
                        <select
                            value={live?.selectedFile || ''}
                            onChange={(e) => onUpdateLive({ selectedFile: e.target.value })}
                            className="w-full appearance-none bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3.5 py-2.5 pr-9 outline-none text-xs font-semibold text-[var(--color-text-primary)] focus:border-[var(--color-accent)] transition-all cursor-pointer"
                        >
                            <option value="">-- Pilih File MP3 --</option>
                            {customFiles.map((f) => (
                                <option key={f.name} value={f.name}>
                                    {f.name.replace(/_/g, ' ')}
                                </option>
                            ))}
                        </select>
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--color-text-secondary)]">
                            <ChevronDown className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--color-text-secondary)]">
                        <Info className="w-3.5 h-3.5 text-[var(--color-accent)] shrink-0" />
                        <span>Pilih file audio yang sudah diunggah di tab Library Audio.</span>
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="block text-xs font-bold text-[var(--color-text-primary)]">
                        Durasi Maksimal
                    </label>
                    <div className="relative">
                        <input
                            type="number"
                            min={1}
                            max={120}
                            value={live?.duration || 5}
                            onChange={(e) => onUpdateLive({ duration: parseInt(e.target.value) || 1 })}
                            className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3.5 py-2.5 pr-16 outline-none text-sm font-mono font-bold text-[var(--color-text-primary)] focus:border-[var(--color-accent)] transition-all"
                        />
                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[var(--color-text-secondary)]">
                            Menit
                        </span>
                    </div>
                    <p className="text-[11px] text-[var(--color-text-secondary)]">
                        Sistem akan berhenti otomatis setelah durasi habis.
                    </p>
                </div>
            </div>
        </div>
    </div>
);
