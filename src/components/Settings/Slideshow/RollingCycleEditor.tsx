import { Maximize2, Monitor, RefreshCw } from 'lucide-react';
import { StateRollingConfig } from '../../../types/appState';

interface RollingCycleEditorProps {
    stateLabel: string;
    rollingConfig: StateRollingConfig;
    effectiveSurface: 'area' | 'fullscreen';
    onUpdateRolling: (patch: Partial<StateRollingConfig>) => void;
    onSelectSurface: (surface: 'area' | 'fullscreen') => void;
}

export const RollingCycleEditor = ({
    stateLabel,
    rollingConfig,
    effectiveSurface,
    onUpdateRolling,
    onSelectSurface,
}: RollingCycleEditorProps) => (
    <>
        {/* Rolling / Pergantian Layar Utama <-> Fullscreen (Dual-View States: Standby, Idul Fitri, Idul Adha) */}
        <div className="p-5 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] space-y-4">
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div
                        className={`p-2 rounded-xl ${
                            rollingConfig.enabled
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-white/5 text-[var(--color-text-secondary)]'
                        }`}
                    >
                        <RefreshCw className="w-4 h-4" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h5 className="text-sm font-black text-[var(--color-text-primary)]">
                                Rolling Layar Utama ↔ Fullscreen ({stateLabel})
                            </h5>
                            <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                                    rollingConfig.enabled
                                        ? 'bg-emerald-500/20 text-emerald-400'
                                        : 'bg-zinc-600/30 text-zinc-400'
                                }`}
                            >
                                {rollingConfig.enabled ? 'AKTIF' : 'NON-AKTIF'}
                            </span>
                        </div>
                        <p className="text-[11px] text-[var(--color-text-secondary)]">
                            Bergantian otomatis antara tampilan Area Slideshow di Layar Utama dengan tayangan Fullscreen.
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    role="switch"
                    aria-checked={rollingConfig.enabled}
                    onClick={() => onUpdateRolling({ enabled: !rollingConfig.enabled })}
                    className={`w-12 h-6 rounded-full relative transition-colors shrink-0 ${
                        rollingConfig.enabled ? 'bg-emerald-500' : 'bg-zinc-600'
                    }`}
                >
                    <div
                        className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                            rollingConfig.enabled ? 'left-7' : 'left-1'
                        }`}
                    />
                </button>
            </div>

            {rollingConfig.enabled && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[var(--color-border)]">
                    <div className="p-3.5 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[var(--color-text-secondary)]">
                                Durasi Layar Utama (Area Slide)
                            </span>
                            <span className="text-xs font-mono font-black text-[var(--color-accent)]">
                                {rollingConfig.durationMain} dtk ({Math.round((rollingConfig.durationMain / 60) * 10) / 10} mnt)
                            </span>
                        </div>
                        <input
                            type="range"
                            min={30}
                            max={600}
                            step={15}
                            value={rollingConfig.durationMain}
                            onChange={(e) =>
                                onUpdateRolling({ durationMain: parseInt(e.target.value, 10) || 180 })
                            }
                            className="w-full accent-[var(--color-accent)]"
                        />
                    </div>

                    <div className="p-3.5 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[var(--color-text-secondary)]">
                                Putaran Siklus Fullscreen
                            </span>
                            <span className="text-xs font-mono font-black text-[var(--color-accent)]">
                                {rollingConfig.repeatCount}× Siklus Slide
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            {[1, 2, 3, 4, 5].map((cnt) => (
                                <button
                                    key={cnt}
                                    type="button"
                                    data-active={rollingConfig.repeatCount === cnt ? 'true' : undefined}
                                    onClick={() => onUpdateRolling({ repeatCount: cnt })}
                                    className={`flex-1 py-1.5 rounded-lg text-xs font-black border transition-all ${
                                        rollingConfig.repeatCount === cnt
                                            ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)] border-[var(--color-accent)]'
                                            : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] text-[var(--color-text-secondary)]'
                                    }`}
                                >
                                    {cnt}×
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>

        {/* Dual-View Surface Tabs (#1 Layar Utama vs #2 Fullscreen) */}
        <div className="grid grid-cols-2 gap-3">
            <button
                type="button"
                data-active={effectiveSurface === 'area' ? 'true' : undefined}
                onClick={() => onSelectSurface('area')}
                className={`p-3.5 rounded-2xl border-2 text-left transition-all flex items-center gap-3 ${
                    effectiveSurface === 'area'
                        ? 'bg-emerald-500/15 border-emerald-400 text-[var(--color-text-primary)] shadow'
                        : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-emerald-400/40'
                }`}
            >
                <div
                    className={`p-2 rounded-xl ${
                        effectiveSurface === 'area' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/5'
                    }`}
                >
                    <Monitor className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                    <div className="text-xs font-black">1. Layar Utama (Area Slide)</div>
                    <div className="text-[11px] opacity-75 truncate">
                        Slide yang tampil di kotak slideshow utama
                    </div>
                </div>
            </button>

            <button
                type="button"
                data-active={effectiveSurface === 'fullscreen' ? 'true' : undefined}
                onClick={() => onSelectSurface('fullscreen')}
                className={`p-3.5 rounded-2xl border-2 text-left transition-all flex items-center gap-3 ${
                    effectiveSurface === 'fullscreen'
                        ? 'bg-sky-500/15 border-sky-400 text-[var(--color-text-primary)] shadow'
                        : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-sky-400/40'
                }`}
            >
                <div
                    className={`p-2 rounded-xl ${
                        effectiveSurface === 'fullscreen' ? 'bg-sky-500/20 text-sky-400' : 'bg-white/5'
                    }`}
                >
                    <Maximize2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                    <div className="text-xs font-black">2. Slide Fullscreen</div>
                    <div className="text-[11px] opacity-75 truncate">
                        Slide &amp; HUD saat tampil layar penuh
                    </div>
                </div>
            </button>
        </div>
    </>
);
