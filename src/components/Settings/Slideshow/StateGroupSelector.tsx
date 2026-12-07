import { CheckCircle2, Square, CheckSquare, Layers, ArrowRight } from 'lucide-react';
import {
    AREA_HUD_ITEM_IDS,
    HUD_ITEM_META,
    SlideshowGroup,
    getSlideshowGroupSurface,
    resolveStateHudConfig,
} from '../../../types/appState';

interface StateGroupSelectorProps {
    stateLabel: string;
    activeRuntimeKey: string;
    isDualView: boolean;
    isFullscreenSurface: boolean;
    supportsHud: boolean;
    groups: SlideshowGroup[];
    selectedGroups: SlideshowGroup[];
    defaultEnabledSlideCount?: number;
    onToggleGroup: (groupId: string) => void;
    onSelectDefault: () => void;
    onOpenLibraryGroups: () => void;
}

export const StateGroupSelector = ({
    stateLabel,
    activeRuntimeKey,
    isDualView,
    isFullscreenSurface,
    supportsHud,
    groups,
    selectedGroups,
    onToggleGroup,
    onSelectDefault,
    onOpenLibraryGroups,
}: StateGroupSelectorProps) => {
    const matchingGroups = groups.filter((grp) =>
        getSlideshowGroupSurface(grp) === (isFullscreenSurface ? 'fullscreen' : 'area')
    );
    const isDefault = selectedGroups.length === 0;
    // Default = semua group aktif pada surface ini; Custom = group yang dicentang
    const effectiveGroups = isDefault ? matchingGroups.filter((g) => g.enabled) : selectedGroups;
    const effectiveSlideCount = new Set(effectiveGroups.flatMap((g) => g.slideIds)).size;

    const perGroupHudSummaries = (() => {
        if (!supportsHud || effectiveGroups.length === 0) return [];
        return effectiveGroups.map((grp) => {
            const resolved = resolveStateHudConfig(grp, isFullscreenSurface);
            const labels = HUD_ITEM_META.filter((m) => {
                if (!isFullscreenSurface && !AREA_HUD_ITEM_IDS.has(m.id)) return false;
                return Boolean(resolved[m.id]?.enabled);
            }).map((m) => m.label);
            return {
                groupId: grp.id,
                groupName: grp.name || 'Group Tanpa Nama',
                labels,
            };
        });
    })();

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
                {/* Opsi Default: menampilkan SEMUA group pada surface ini */}
                <button
                    type="button"
                    data-active={isDefault ? 'true' : undefined}
                    onClick={onSelectDefault}
                    className={`p-3.5 rounded-xl border text-left transition-all flex items-start justify-between gap-2 ${
                        isDefault
                            ? 'bg-[var(--color-accent)]/15 border-[var(--color-accent)] text-[var(--color-text-primary)] shadow'
                            : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/40'
                    }`}
                >
                    <div className="min-w-0">
                        <div className="text-xs font-black truncate">Default (Semua Group)</div>
                        <div className="text-[11px] opacity-75 mt-0.5 truncate">
                            {matchingGroups.filter((g) => g.enabled).length} group aktif dari Library • key: {activeRuntimeKey}
                        </div>
                    </div>
                    {isDefault && <CheckCircle2 className="w-4 h-4 text-[var(--color-accent)] shrink-0 mt-0.5" />}
                </button>

                {matchingGroups.map((grp) => {
                    const isSelected = selectedGroups.some((g) => g.id === grp.id);
                    return (
                        <button
                            key={grp.id}
                            type="button"
                            data-active={isSelected ? 'true' : undefined}
                            onClick={() => onToggleGroup(grp.id)}
                            role="checkbox"
                            aria-checked={isSelected}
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
                            {isSelected ? (
                                <CheckSquare className="w-4 h-4 text-[var(--color-accent)] shrink-0 mt-0.5" />
                            ) : (
                                <Square className="w-4 h-4 opacity-50 shrink-0 mt-0.5" />
                            )}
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

            {effectiveGroups.length > 0 && (
                <div className="p-3.5 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] space-y-1.5">
                    <div className="text-[11px] font-black text-[var(--color-text-primary)]">
                        {isDefault ? (
                            <>
                                Ringkasan Default —{' '}
                                <span className="text-[var(--color-accent)]">
                                    Semua Group ({effectiveGroups.length})
                                </span>
                            </>
                        ) : (
                            <>
                                Ringkasan {effectiveGroups.length} Group Dipanggil:{' '}
                                <span className="text-[var(--color-accent)]">
                                    {effectiveGroups.map((g) => g.name).join(', ')}
                                </span>
                            </>
                        )}
                    </div>
                    <div className="text-[11px] text-[var(--color-text-secondary)]">
                        Jumlah Slide: <strong>{effectiveSlideCount}</strong> slide
                        {supportsHud && perGroupHudSummaries.length === 1 && (
                            <>
                                {' • '}Konten HUD Aktif:{' '}
                                <strong>
                                    {perGroupHudSummaries[0].labels.length > 0
                                        ? perGroupHudSummaries[0].labels.join(', ')
                                        : 'Tidak ada'}
                                </strong>
                            </>
                        )}
                    </div>
                    {supportsHud && perGroupHudSummaries.length > 1 && (
                        <div className="space-y-0.5 text-[11px] text-[var(--color-text-secondary)]">
                            {perGroupHudSummaries.map((entry) => (
                                <div key={entry.groupId}>
                                    HUD <strong className="text-[var(--color-text-primary)]">{entry.groupName}</strong>:{' '}
                                    {entry.labels.length > 0 ? entry.labels.join(', ') : 'Tidak ada'}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
