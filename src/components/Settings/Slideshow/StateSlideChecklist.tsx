import { CheckSquare, Square } from 'lucide-react';
import { Slide } from '../../../types/appState';

interface StateSlideChecklistProps {
    stateLabel: string;
    isDualView: boolean;
    isFullscreenSurface: boolean;
    librarySlides: Slide[];
    currentSlideIds: string[];
    onToggleSlide: (slideId: string) => void;
    onSelectAll: () => void;
    onClearAll: () => void;
}

export const StateSlideChecklist = ({
    stateLabel,
    isDualView,
    isFullscreenSurface,
    librarySlides,
    currentSlideIds,
    onToggleSlide,
    onSelectAll,
    onClearAll,
}: StateSlideChecklistProps) => (
    <div className="p-5 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
                <h5 className="text-sm font-black text-[var(--color-text-primary)]">
                    1. Pilih Slide dari Library ({currentSlideIds.length}/{librarySlides.length})
                </h5>
                <p className="text-[11px] text-[var(--color-text-secondary)]">
                    Centang lebih dari 1 slide untuk diputar di{' '}
                    <strong>
                        {stateLabel}
                        {isDualView ? (isFullscreenSurface ? ' — Fullscreen' : ' — Layar Utama (Area Slide)') : ''}
                    </strong>.
                </p>
            </div>
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    onClick={onSelectAll}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 text-[11px] font-bold border border-emerald-500/30"
                >
                    Pilih Semua
                </button>
                <button
                    type="button"
                    onClick={onClearAll}
                    className="px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-[11px] font-bold border border-rose-500/20"
                >
                    Kosongkan
                </button>
            </div>
        </div>

        {librarySlides.length === 0 ? (
            <p className="text-xs text-[var(--color-text-secondary)] italic">
                Belum ada slide di Library. Tambahkan melalui tab Library Slideshow di atas.
            </p>
        ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                {librarySlides.map((slide) => {
                    const checked = currentSlideIds.includes(slide.id);
                    return (
                        <button
                            key={slide.id}
                            type="button"
                            onClick={() => onToggleSlide(slide.id)}
                            className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                                checked
                                    ? 'bg-[var(--color-accent)]/15 border-[var(--color-accent)] text-[var(--color-text-primary)]'
                                    : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/40'
                            }`}
                        >
                            {checked ? (
                                <CheckSquare className="w-4 h-4 text-[var(--color-accent)] shrink-0" />
                            ) : (
                                <Square className="w-4 h-4 shrink-0 opacity-60" />
                            )}
                            <div className="min-w-0 flex-1">
                                <div className="text-xs font-bold truncate">
                                    {slide.title?.trim() || slide.type.replace(/_/g, ' ').toUpperCase()}
                                </div>
                                <div className="flex items-center gap-1.5 text-[10px] opacity-75 truncate mt-0.5">
                                    <span className="font-mono px-1 py-0.2 rounded bg-black/25 border border-white/10 truncate max-w-[140px]">
                                        ID: {slide.id}
                                    </span>
                                    <span>• {slide.type} • {slide.duration}s</span>
                                </div>
                            </div>
                        </button>
                    );
                })}
            </div>
        )}
    </div>
);
