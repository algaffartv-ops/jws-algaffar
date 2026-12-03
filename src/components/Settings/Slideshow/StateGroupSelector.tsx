import { CheckCircle2, Layers, ArrowRight } from 'lucide-react';
import {
    AREA_HUD_ITEM_IDS,
    HUD_ITEM_META,
    SlideshowGroup,
    resolveStateHudConfig,
} from '../../../types/appState';

interface StateGroupSelectorProps {
    stateLabel: string;
    activeRuntimeKey: string;
    isDualView: boolean;
    isFullscreenSurface: boolean;
    supportsHud: boolean;
    groups: SlideshowGroup[];
    selectedGroup: SlideshowGroup | undefined;
    defaultEnabledSlideCount: number;
    onSelectGroup: (groupId: string | null) => void;
    onOpenLibraryGroups: () => void;
}

export const StateGroupSelector = ({
    stateLabel,
    activeRuntimeKey,
    isDualView,
    isFullscreenSurface,
    supportsHud,
    groups,
    selectedGroup,
    defaultEnabledSlideCount,
    onSelectGroup,
    onOpenLibraryGroups,
}: StateGroupSelectorProps) => {
    const activeHudLabels = (() => {
        if (!supportsHud || !selectedGroup) return [];
        const resolved = resolveStateHudConfig(selectedGroup, isFullscreenSurface);
        return HUD_ITEM_META.filter((m) => {
            if (!isFullscreenSurface && !AREA_HUD_ITEM_IDS.has(m.id)) return false;
            return Boolean(resolved[m.id]?.enabled);
        }).map((m) => m.label);
    })();

    const matchingGroups = groups.filter((grp) => {
        const mode = grp.hudMode || (grp.targetStates.some((k) => k === 'standby' || k.endsWith('_standby')) ? 'area' : 'fullscreen');
        return isFullscreenSurface ? mode === 'fullscreen' : mode === 'area';
    });

    return (
        <div
            className="p-5 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] space-y-4"
            data-testid="state-group-selector"
        >
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h5 className="text-sm font-black text-[var(--color-text-primary)]">
                        Panggil Nama Group Slideshow ({stateLabel}
                        {isDualView ? (isFullscreenSurface ? ' — Fullscreen' : ' — Layar Utama') : ''})
                    </h5>
                    <p className="text-[11px] text-[var(--color-text-secondary)] mt-0.5">
                        {isFullscreenSurface
                            ? 'Menampilkan group dari sub-tampilan 2. Group Tampilan Fullscreen di Library.'
                            : 'Menampilkan group dari sub-tampilan 1. Group Tampilan Layar Utama (Area Slide) di Library.'}
                    </p>
                </div>

                <button
                    type="button"
                    onClick={onOpenLibraryGroups}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--color-bg-primary)] hover:bg-white/10 border border-[var(--color-border)] text-xs font-bold text-[var(--color-accent)] transition-all shrink-0"
                >
                    Kelola Group di Library
                    <ArrowRight className="w-3.5 h-3.5" />
                </button>
            </div>

            {!supportsHud && (
                <div className="px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200">
                    State <strong>{stateLabel}</strong> hanya memutar daftar slide dari Group yang dipanggil tanpa Tambahan Konten HUD.
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Opsi Default (tanpa group khusus) */}
                <button
                    type="button"
                    data-active={!selectedGroup ? 'true' : undefined}
                    onClick={() => onSelectGroup(null)}
                    className={`p-3.5 rounded-xl border text-left transition-all flex items-start justify-between gap-2 ${
                        !selectedGroup
                            ? 'bg-[var(--color-accent)]/15 border-[var(--color-accent)] text-[var(--color-text-primary)] shadow'
                            : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/40'
                    }`}
                >
                    <div className="min-w-0">
                        <div className="text-xs font-black truncate">Default (Semua Slide Aktif)</div>
                        <div className="text-[11px] opacity-75 mt-0.5 truncate">
                            {defaultEnabledSlideCount} slide aktif dari Library • key: {activeRuntimeKey}
                        </div>
                    </div>
                    {!selectedGroup && <CheckCircle2 className="w-4 h-4 text-[var(--color-accent)] shrink-0 mt-0.5" />}
                </button>

                {matchingGroups.map((grp) => {
                    const isSelected = selectedGroup?.id === grp.id;
                    return (
                        <button
                            key={grp.id}
                            type="button"
                            data-active={isSelected ? 'true' : undefined}
                            onClick={() => onSelectGroup(grp.id)}
                            className={`p-3.5 rounded-xl border text-left transition-all flex items-start justify-between gap-2 ${
                                isSelected
                                    ? 'bg-[var(--color-accent)]/15 border-[var(--color-accent)] text-[var(--color-text-primary)] shadow'
                                    : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/40'
                            }`}
                        >
                            <div className="min-w-0">
                                <div className="text-xs font-black truncate flex items-center gap-1.5">
                                    <Layers className="w-3.5 h-3.5 text-[var(--color-accent)] shrink-0" />
                                    <span className="truncate">{grp.name || 'Group Tanpa Nama'}</span>
                                </div>
                                <div className="text-[11px] opacity-75 mt-0.5 truncate">
                                    {grp.slideIds.length} slide •{' '}
                                    {grp.targetStates.length > 0
                                        ? `${grp.targetStates.length} state`
                                        : 'Siap dipanggil'}
                                </div>
                            </div>
                            {isSelected && <CheckCircle2 className="w-4 h-4 text-[var(--color-accent)] shrink-0 mt-0.5" />}
                        </button>
                    );
                })}
            </div>

            {matchingGroups.length === 0 && (
                <div className="p-4 rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-bg-primary)]/50 text-center space-y-2">
                    <p className="text-xs text-[var(--color-text-secondary)]">
                        Belum ada{' '}
                        <strong>
                            {isFullscreenSurface
                                ? '2. Group Tampilan Fullscreen'
                                : '1. Group Tampilan Layar Utama (Area Slide)'}
                        </strong>{' '}
                        di Library.
                    </p>
                </div>
            )}

            {selectedGroup && (
                <div className="p-3.5 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] space-y-1.5">
                    <div className="text-[11px] font-black text-[var(--color-text-primary)]">
                        Ringkasan Group Dipanggil: <span className="text-[var(--color-accent)]">{selectedGroup.name}</span>
                    </div>
                    <div className="text-[11px] text-[var(--color-text-secondary)]">
                        Jumlah Slide: <strong>{selectedGroup.slideIds.length}</strong> slide
                        {supportsHud && (
                            <>
                                {' • '}Konten HUD Aktif:{' '}
                                <strong>{activeHudLabels.length > 0 ? activeHudLabels.join(', ') : 'Tidak ada'}</strong>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};
