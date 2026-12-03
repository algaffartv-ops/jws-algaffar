import React from 'react';
import { Clock, ExternalLink, Play, Square, RotateCcw, Tv } from 'lucide-react';
import { DEFAULT_LIVE_PRESETS, LiveModeSettings } from '../../../types/appState';
import { extractYouTubeId } from '../../../utils/youtube';
import DebouncedNumberInput from '../Shared/DebouncedNumberInput';

const DURATION_PRESETS = [
    { label: '15 Mnt', value: 15 },
    { label: '30 Mnt', value: 30 },
    { label: '60 Mnt', value: 60 },
    { label: 'Non-stop', value: 0 },
];

export interface LiveDirectPlayPanelProps {
    presets: NonNullable<LiveModeSettings['presets']>;
    directLive: NonNullable<LiveModeSettings['directLive']>;
    isLiveCurrentlyActive: boolean;
    onUpdatePresets: (updates: Partial<NonNullable<LiveModeSettings['presets']>>) => void;
    onUpdateDirectLive: (updates: Partial<NonNullable<LiveModeSettings['directLive']>>) => void;
    onStartDirectLive: () => void;
    onStopDirectLive: () => void;
}

export const LiveDirectPlayPanel: React.FC<LiveDirectPlayPanelProps> = ({
    presets,
    directLive,
    isLiveCurrentlyActive,
    onUpdatePresets,
    onUpdateDirectLive,
    onStartDirectLive,
    onStopDirectLive,
}) => (
    <div className="bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-3xl p-6 sm:p-7 space-y-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-4">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center font-bold">
                    <Tv className="w-5 h-5" />
                </div>
                <div>
                    <h4 className="text-base font-black text-[var(--color-text-primary)]">
                        Pola 1: Putar Langsung (On-Demand)
                    </h4>
                    <p className="text-xs text-[var(--color-text-secondary)]">
                        Putar tayangan live seketika tanpa menunggu jadwal sholat.
                    </p>
                </div>
            </div>
        </div>

        {/* Channel Selector */}
        <div className="space-y-3">
            <label className="text-[11px] font-black text-[var(--color-text-secondary)] uppercase tracking-widest">
                Pilih Saluran Tayang:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                    type="button"
                    onClick={() => onUpdateDirectLive({ channelType: 'makkah' })}
                    className={`p-3.5 rounded-2xl border-2 transition-all flex flex-col justify-between text-left ${
                        directLive.channelType === 'makkah'
                            ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 shadow-sm'
                            : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] hover:border-emerald-500/30 text-[var(--color-text-secondary)]'
                    }`}
                >
                    <div className="flex items-center gap-2 mb-1">
                        <span className="text-lg">🕋</span>
                        <span className="text-xs font-bold text-[var(--color-text-primary)]">Makkah Live</span>
                    </div>
                    <span className="text-[10px] font-mono opacity-60 truncate">
                        ID: {extractYouTubeId(presets.makkahId) || 'Cm1v4bteXbI'}
                    </span>
                </button>

                <button
                    type="button"
                    onClick={() => onUpdateDirectLive({ channelType: 'madinah' })}
                    className={`p-3.5 rounded-2xl border-2 transition-all flex flex-col justify-between text-left ${
                        directLive.channelType === 'madinah'
                            ? 'bg-teal-500/10 border-teal-500 text-teal-400 shadow-sm'
                            : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] hover:border-teal-500/30 text-[var(--color-text-secondary)]'
                    }`}
                >
                    <div className="flex items-center gap-2 mb-1">
                        <span className="text-lg">🕌</span>
                        <span className="text-xs font-bold text-[var(--color-text-primary)]">Madinah Live</span>
                    </div>
                    <span className="text-[10px] font-mono opacity-60 truncate">
                        ID: {extractYouTubeId(presets.madinahId) || '9A1S0xAPVIs'}
                    </span>
                </button>

                <button
                    type="button"
                    onClick={() => onUpdateDirectLive({ channelType: 'custom' })}
                    className={`p-3.5 rounded-2xl border-2 transition-all flex flex-col justify-between text-left ${
                        directLive.channelType === 'custom'
                            ? 'bg-blue-500/10 border-blue-500 text-blue-400 shadow-sm'
                            : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] hover:border-blue-500/30 text-[var(--color-text-secondary)]'
                    }`}
                >
                    <div className="flex items-center gap-2 mb-1">
                        <ExternalLink className="w-4 h-4 text-blue-400" />
                        <span className="text-xs font-bold text-[var(--color-text-primary)]">Kustom</span>
                    </div>
                    <span className="text-[10px] opacity-60">URL / ID Bebas</span>
                </button>
            </div>

            {directLive.channelType === 'makkah' && (
                <div className="mt-3 p-4 bg-[var(--color-bg-primary)] rounded-2xl border border-emerald-500/30 space-y-3 animate-slide-up">
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <label className="text-[11px] font-black text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                                🕋 Link / ID Video YouTube — Makkah Live:
                            </label>
                            <button
                                type="button"
                                onClick={() => onUpdatePresets({ makkahId: DEFAULT_LIVE_PRESETS.makkahId, makkahHlsUrl: '' })}
                                className="text-[11px] text-[var(--color-text-secondary)] hover:text-emerald-400 flex items-center gap-1 transition-colors"
                                title="Kembalikan ke default"
                            >
                                <RotateCcw className="w-3 h-3" />
                                Reset Default
                            </button>
                        </div>
                        <input
                            type="text"
                            value={presets.makkahId || ''}
                            onChange={(e) => onUpdatePresets({ makkahId: e.target.value })}
                            placeholder="Contoh: https://www.youtube.com/watch?v=... atau Video ID"
                            className="w-full bg-[var(--color-bg-secondary)] px-4 py-2.5 rounded-xl border border-[var(--color-border)] text-sm font-mono focus:border-emerald-500 outline-none transition-all"
                        />
                        <p className="text-[11px] text-[var(--color-text-secondary)] font-mono">
                            ID YouTube Aktif: <strong className="text-emerald-400">{extractYouTubeId(presets.makkahId) || '-'}</strong>
                        </p>
                    </div>
                    <div className="space-y-1.5 pt-2 border-t border-[var(--color-border)]">
                        <label className="text-[11px] font-black text-sky-400 uppercase tracking-wider block">
                            📡 URL Stream HLS (.m3u8) — Makkah Live (Opsional / Prioritas):
                        </label>
                        <input
                            type="text"
                            value={presets.makkahHlsUrl || ''}
                            onChange={(e) => onUpdatePresets({ makkahHlsUrl: e.target.value })}
                            placeholder="https://.../makkah.m3u8 (kosongkan jika pakai YouTube)"
                            className="w-full bg-[var(--color-bg-secondary)] px-4 py-2.5 rounded-xl border border-[var(--color-border)] text-sm font-mono focus:border-sky-500 outline-none transition-all"
                        />
                    </div>
                </div>
            )}

            {directLive.channelType === 'madinah' && (
                <div className="mt-3 p-4 bg-[var(--color-bg-primary)] rounded-2xl border border-teal-500/30 space-y-3 animate-slide-up">
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <label className="text-[11px] font-black text-teal-400 uppercase tracking-wider flex items-center gap-1.5">
                                🕌 Link / ID Video YouTube — Madinah Live:
                            </label>
                            <button
                                type="button"
                                onClick={() => onUpdatePresets({ madinahId: DEFAULT_LIVE_PRESETS.madinahId, madinahHlsUrl: '' })}
                                className="text-[11px] text-[var(--color-text-secondary)] hover:text-teal-400 flex items-center gap-1 transition-colors"
                                title="Kembalikan ke default"
                            >
                                <RotateCcw className="w-3 h-3" />
                                Reset Default
                            </button>
                        </div>
                        <input
                            type="text"
                            value={presets.madinahId || ''}
                            onChange={(e) => onUpdatePresets({ madinahId: e.target.value })}
                            placeholder="Contoh: https://www.youtube.com/watch?v=... atau Video ID"
                            className="w-full bg-[var(--color-bg-secondary)] px-4 py-2.5 rounded-xl border border-[var(--color-border)] text-sm font-mono focus:border-teal-500 outline-none transition-all"
                        />
                        <p className="text-[11px] text-[var(--color-text-secondary)] font-mono">
                            ID YouTube Aktif: <strong className="text-teal-400">{extractYouTubeId(presets.madinahId) || '-'}</strong>
                        </p>
                    </div>
                    <div className="space-y-1.5 pt-2 border-t border-[var(--color-border)]">
                        <label className="text-[11px] font-black text-sky-400 uppercase tracking-wider block">
                            📡 URL Stream HLS (.m3u8) — Madinah Live (Opsional / Prioritas):
                        </label>
                        <input
                            type="text"
                            value={presets.madinahHlsUrl || ''}
                            onChange={(e) => onUpdatePresets({ madinahHlsUrl: e.target.value })}
                            placeholder="https://.../madinah.m3u8 (kosongkan jika pakai YouTube)"
                            className="w-full bg-[var(--color-bg-secondary)] px-4 py-2.5 rounded-xl border border-[var(--color-border)] text-sm font-mono focus:border-sky-500 outline-none transition-all"
                        />
                    </div>
                </div>
            )}

            {directLive.channelType === 'custom' && (
                <div className="mt-3 p-4 bg-[var(--color-bg-primary)] rounded-2xl border border-blue-500/30 space-y-3 animate-slide-up">
                    <div className="space-y-1.5">
                        <label className="text-[11px] font-black text-blue-400 uppercase tracking-wider block">
                            Link / ID Video YouTube — Kustom:
                        </label>
                        <input
                            type="text"
                            value={directLive.customId || ''}
                            onChange={(e) => onUpdateDirectLive({ customId: e.target.value })}
                            placeholder="Contoh: https://www.youtube.com/watch?v=... atau Video ID"
                            className="w-full bg-[var(--color-bg-secondary)] px-4 py-2.5 rounded-xl border border-[var(--color-border)] text-sm font-mono focus:border-blue-500 outline-none transition-all"
                        />
                        {directLive.customId && (
                            <p className="text-[11px] text-blue-400 font-mono">
                                ID Terdeteksi: <strong>{extractYouTubeId(directLive.customId)}</strong>
                            </p>
                        )}
                    </div>
                    <div className="space-y-1.5 pt-2 border-t border-[var(--color-border)]">
                        <label className="text-[11px] font-black text-sky-400 uppercase tracking-wider block">
                            📡 URL Stream HLS (.m3u8) — Kustom (Opsional / Prioritas):
                        </label>
                        <input
                            type="text"
                            value={directLive.customHlsUrl || ''}
                            onChange={(e) => onUpdateDirectLive({ customHlsUrl: e.target.value })}
                            placeholder="https://.../stream.m3u8 (kosongkan jika pakai YouTube)"
                            className="w-full bg-[var(--color-bg-secondary)] px-4 py-2.5 rounded-xl border border-[var(--color-border)] text-sm font-mono focus:border-sky-500 outline-none transition-all"
                        />
                    </div>
                </div>
            )}
        </div>

        {/* Duration Configuration */}
        <div className="space-y-3">
            <label className="text-[11px] font-black text-[var(--color-text-secondary)] uppercase tracking-widest flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-blue-400" />
                Durasi Pemutaran Langsung:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {DURATION_PRESETS.map((d) => (
                    <button
                        key={d.value}
                        type="button"
                        onClick={() => onUpdateDirectLive({ duration: d.value })}
                        className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all text-center ${
                            directLive.duration === d.value
                                ? 'bg-blue-500/20 border-blue-500 text-blue-400 shadow-sm'
                                : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-blue-500/30'
                        }`}
                    >
                        {d.label}
                    </button>
                ))}
            </div>
            {directLive.duration > 0 && (
                <div className="w-full sm:w-56 pt-2">
                    <DebouncedNumberInput
                        label="Kustom Durasi (Menit):"
                        value={directLive.duration}
                        onChange={(v) => onUpdateDirectLive({ duration: v })}
                        min={1}
                        max={360}
                    />
                </div>
            )}
        </div>

        {/* Action Trigger Buttons */}
        <div className="pt-4 border-t border-[var(--color-border)] flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-[var(--color-text-secondary)] text-center sm:text-left">
                {isLiveCurrentlyActive
                    ? 'Siaran langsung saat ini sedang tayang di layar display.'
                    : 'Klik tombol untuk langsung memutar siaran live di layar display.'}
            </p>

            <div className="w-full sm:w-auto">
                {isLiveCurrentlyActive ? (
                    <button
                        type="button"
                        onClick={onStopDirectLive}
                        className="w-full sm:w-auto bg-rose-500 hover:bg-rose-600 active:scale-95 text-white px-6 py-3 rounded-2xl text-sm font-black flex items-center justify-center gap-2.5 transition-all shadow-lg shadow-rose-500/25"
                    >
                        <Square className="w-4 h-4 fill-current" />
                        Hentikan Live
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={onStartDirectLive}
                        className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white px-6 py-3 rounded-2xl text-sm font-black flex items-center justify-center gap-2.5 transition-all shadow-lg shadow-emerald-500/25"
                    >
                        <Play className="w-4 h-4 fill-current" />
                        Mulai Putar Langsung
                    </button>
                )}
            </div>
        </div>
    </div>
);
