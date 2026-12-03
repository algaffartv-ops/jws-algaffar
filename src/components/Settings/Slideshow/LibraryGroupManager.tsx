import { useEffect, useMemo, useState } from 'react';
import { FolderPlus, Layers, Maximize2, Monitor, Trash2 } from 'lucide-react';
import {
    HudItemConfig,
    HudItemId,
    OverlayTextItem,
    Slide,
    SlideshowGroup,
    StateHudConfigMap,
    createDefaultStateHudItems,
    resolveStateHudConfig,
} from '../../../types/appState';
import { syncLegacyGroupFields } from './slideshowStateCatalog';
import { StateSlideChecklist } from './StateSlideChecklist';
import { HudConfigPanel } from './HudConfigPanel';

interface LibraryGroupManagerProps {
    groups: SlideshowGroup[];
    librarySlides: Slide[];
    overlayItems: OverlayTextItem[];
    onUpdateGroups: (nextGroups: SlideshowGroup[]) => void;
}

const inferGroupHudMode = (group: SlideshowGroup): 'area' | 'fullscreen' => {
    if (group.hudMode) return group.hudMode;
    if (group.targetStates.some((k) => k === 'standby' || k.endsWith('_standby'))) {
        return 'area';
    }
    return 'fullscreen';
};

export const LibraryGroupManager = ({
    groups,
    librarySlides,
    overlayItems,
    onUpdateGroups,
}: LibraryGroupManagerProps) => {
    const [displayModeTab, setDisplayModeTab] = useState<'area' | 'fullscreen'>('area');
    const isFullscreenTab = displayModeTab === 'fullscreen';

    const areaGroups = useMemo(
        () => groups.filter((g) => inferGroupHudMode(g) === 'area'),
        [groups]
    );
    const fullscreenGroups = useMemo(
        () => groups.filter((g) => inferGroupHudMode(g) === 'fullscreen'),
        [groups]
    );
    const filteredGroups = isFullscreenTab ? fullscreenGroups : areaGroups;

    const [selectedGroupId, setSelectedGroupId] = useState<string | null>(
        filteredGroups[0]?.id || null
    );

    useEffect(() => {
        if (filteredGroups.length === 0) {
            setSelectedGroupId(null);
        } else if (!selectedGroupId || !filteredGroups.some((g) => g.id === selectedGroupId)) {
            setSelectedGroupId(filteredGroups[0].id);
        }
    }, [filteredGroups, selectedGroupId]);

    const selectedGroup = useMemo(
        () => filteredGroups.find((g) => g.id === selectedGroupId) || null,
        [filteredGroups, selectedGroupId]
    );

    const currentHudItems: StateHudConfigMap = useMemo(
        () => resolveStateHudConfig(selectedGroup, isFullscreenTab),
        [selectedGroup, isFullscreenTab]
    );

    const currentOverlayIds: string[] = useMemo(() => {
        if (!selectedGroup) return [];
        if (selectedGroup.overlayIds !== undefined) return selectedGroup.overlayIds;
        const legacyIds = isFullscreenTab
            ? selectedGroup.fullscreenExtras?.overlayIds
            : selectedGroup.standbyExtras?.overlayIds;
        if (legacyIds && legacyIds.length > 0) return legacyIds;
        return overlayItems.filter((o) => o.enabled).map((o) => o.id);
    }, [selectedGroup, overlayItems, isFullscreenTab]);

    const handleCreateGroup = () => {
        const index = filteredGroups.length + 1;
        const defaultName = isFullscreenTab
            ? `Group Fullscreen ${index}`
            : `Group Layar Utama ${index}`;
        const defaultSlideIds = librarySlides.filter((s) => s.enabled).map((s) => s.id);
        const defaultOverlayIds = overlayItems.filter((o) => o.enabled).map((o) => o.id);
        const defaultHud = createDefaultStateHudItems(isFullscreenTab);
        const newGroup = syncLegacyGroupFields(
            '',
            defaultName,
            defaultSlideIds,
            defaultHud,
            defaultOverlayIds,
            isFullscreenTab,
            {
                id: `group_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                name: defaultName,
                enabled: true,
                slideIds: defaultSlideIds,
                targetStates: [],
                hudMode: isFullscreenTab ? 'fullscreen' : 'area',
                showIdentitySimple: isFullscreenTab,
                showDateCard: isFullscreenTab,
                showClockCard: isFullscreenTab,
                showPrayerCarousel: isFullscreenTab,
                showNextPrayerCard: isFullscreenTab,
            },
            true
        );
        onUpdateGroups([...groups, newGroup]);
        setSelectedGroupId(newGroup.id);
    };

    const handleDeleteGroup = (groupId: string) => {
        const next = groups.filter((g) => g.id !== groupId);
        onUpdateGroups(next);
        if (selectedGroupId === groupId) {
            const nextFiltered = next.filter((g) => inferGroupHudMode(g) === displayModeTab);
            setSelectedGroupId(nextFiltered[0]?.id || null);
        }
    };

    const commitGroupPatch = (
        group: SlideshowGroup,
        slideIds: string[],
        hudItems: StateHudConfigMap,
        overlayIds: string[],
        nameOverride?: string
    ) => {
        const nextGroup = syncLegacyGroupFields(
            '',
            nameOverride ?? group.name,
            slideIds,
            hudItems,
            overlayIds,
            isFullscreenTab,
            {
                ...group,
                name: nameOverride ?? group.name,
                hudMode: isFullscreenTab ? 'fullscreen' : 'area',
            },
            true
        );
        onUpdateGroups(groups.map((g) => (g.id === group.id ? nextGroup : g)));
    };

    const handleToggleSlide = (slideId: string) => {
        if (!selectedGroup) return;
        const nextSlides = selectedGroup.slideIds.includes(slideId)
            ? selectedGroup.slideIds.filter((id) => id !== slideId)
            : [...selectedGroup.slideIds, slideId];
        commitGroupPatch(selectedGroup, nextSlides, currentHudItems, currentOverlayIds);
    };

    const handleUpdateHudItem = (hudId: HudItemId, patch: Partial<HudItemConfig>) => {
        if (!selectedGroup) return;
        const nextHud: StateHudConfigMap = {
            ...currentHudItems,
            [hudId]: {
                ...currentHudItems[hudId],
                ...patch,
            },
        };
        commitGroupPatch(selectedGroup, selectedGroup.slideIds, nextHud, currentOverlayIds);
    };

    const handleToggleOverlayId = (overlayId: string) => {
        if (!selectedGroup) return;
        const nextOverlayIds = currentOverlayIds.includes(overlayId)
            ? currentOverlayIds.filter((id) => id !== overlayId)
            : [...currentOverlayIds, overlayId];
        commitGroupPatch(selectedGroup, selectedGroup.slideIds, currentHudItems, nextOverlayIds);
    };

    return (
        <div className="space-y-4" data-testid="library-group-manager">
            {/* 2 Sub-Group Tampilan: 1. Layar Utama (Area Slide) vs 2. Fullscreen */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                    type="button"
                    data-active={displayModeTab === 'area' ? 'true' : undefined}
                    onClick={() => setDisplayModeTab('area')}
                    className={`p-3.5 rounded-2xl border-2 text-left transition-all flex items-center gap-3 ${
                        displayModeTab === 'area'
                            ? 'bg-emerald-500/15 border-emerald-400 text-[var(--color-text-primary)] shadow'
                            : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-emerald-400/40'
                    }`}
                >
                    <Monitor className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div className="min-w-0">
                        <div className="text-xs font-black truncate">
                            1. Group Tampilan Layar Utama (Area Slide) ({areaGroups.length})
                        </div>
                        <div className="text-[11px] opacity-75 truncate">
                            Nama group, list slide &amp; HUD khusus Area Slide (QR Infaq, QR Keuangan, List Overlay)
                        </div>
                    </div>
                </button>

                <button
                    type="button"
                    data-active={displayModeTab === 'fullscreen' ? 'true' : undefined}
                    onClick={() => setDisplayModeTab('fullscreen')}
                    className={`p-3.5 rounded-2xl border-2 text-left transition-all flex items-center gap-3 ${
                        displayModeTab === 'fullscreen'
                            ? 'bg-sky-500/15 border-sky-400 text-[var(--color-text-primary)] shadow'
                            : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-sky-400/40'
                    }`}
                >
                    <Maximize2 className="w-5 h-5 text-sky-400 shrink-0" />
                    <div className="min-w-0">
                        <div className="text-xs font-black truncate">
                            2. Group Tampilan Fullscreen ({fullscreenGroups.length})
                        </div>
                        <div className="text-[11px] opacity-75 truncate">
                            Nama group, list slide &amp; seluruh Tambahan Konten HUD Fullscreen
                        </div>
                    </div>
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* LEFT: Daftar Group Bernama pada Sub-Group Tampilan aktif */}
                <div className="lg:col-span-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 px-1">
                        <span className="text-[11px] font-black uppercase tracking-wider text-[var(--color-text-secondary)]">
                            {isFullscreenTab
                                ? `Group Fullscreen (${filteredGroups.length})`
                                : `Group Layar Utama (${filteredGroups.length})`}
                        </span>
                        <button
                            type="button"
                            onClick={handleCreateGroup}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-accent-content)] text-xs font-black shadow transition-all"
                        >
                            <FolderPlus className="w-3.5 h-3.5" />
                            Tambah Group
                        </button>
                    </div>

                    {filteredGroups.length === 0 ? (
                        <div className="p-5 rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-bg-secondary)]/50 text-center space-y-2">
                            <Layers className="w-7 h-7 mx-auto text-[var(--color-text-secondary)] opacity-60" />
                            <p className="text-xs font-bold text-[var(--color-text-primary)]">
                                Belum ada {isFullscreenTab ? 'Group Tampilan Fullscreen' : 'Group Tampilan Layar Utama'}
                            </p>
                            <p className="text-[11px] text-[var(--color-text-secondary)]">
                                Klik <strong>Tambah Group</strong> untuk membuat group slide + Konten HUD yang nantinya dipanggil di State Slideshow.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {filteredGroups.map((grp) => {
                                const active = grp.id === selectedGroup?.id;
                                return (
                                    <button
                                        key={grp.id}
                                        type="button"
                                        data-active={active ? 'true' : undefined}
                                        onClick={() => setSelectedGroupId(grp.id)}
                                        className={`w-full p-3.5 rounded-2xl border text-left transition-all flex items-center justify-between gap-2 ${
                                            active
                                                ? 'bg-[var(--color-accent)]/15 border-[var(--color-accent)] shadow'
                                                : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] hover:border-[var(--color-accent)]/50'
                                        }`}
                                    >
                                        <div className="min-w-0">
                                            <div className="text-sm font-black text-[var(--color-text-primary)] truncate">
                                                {grp.name || 'Group Tanpa Nama'}
                                            </div>
                                            <div className="text-[11px] text-[var(--color-text-secondary)] mt-0.5 truncate">
                                                {grp.slideIds.length} slide •{' '}
                                                {grp.targetStates.length > 0
                                                    ? `Dipanggil: ${grp.targetStates.join(', ')}`
                                                    : 'Belum dipanggil state'}
                                            </div>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* RIGHT: Editor Group Terpilih (Nama + List Slide + Konten HUD) */}
                <div className="lg:col-span-8 space-y-5">
                    {!selectedGroup ? (
                        <div className="p-8 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] text-center text-sm text-[var(--color-text-secondary)]">
                            Pilih atau buat Group pada sub-tampilan{' '}
                            <strong>{isFullscreenTab ? 'Fullscreen' : 'Layar Utama (Area Slide)'}</strong>{' '}
                            untuk mengatur Nama Group, List Slide, dan Konten HUD.
                        </div>
                    ) : (
                        <>
                            <div className="p-5 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] space-y-3">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="flex-1 min-w-[220px] space-y-1.5">
                                        <label
                                            htmlFor="library-group-name-input"
                                            className="text-[11px] font-black uppercase tracking-widest text-[var(--color-accent)] block"
                                        >
                                            Nama Group ({isFullscreenTab ? 'Fullscreen' : 'Layar Utama / Area Slide'})
                                        </label>
                                        <input
                                            id="library-group-name-input"
                                            type="text"
                                            value={selectedGroup.name}
                                            onChange={(e) =>
                                                commitGroupPatch(
                                                    selectedGroup,
                                                    selectedGroup.slideIds,
                                                    currentHudItems,
                                                    currentOverlayIds,
                                                    e.target.value
                                                )
                                            }
                                            placeholder={
                                                isFullscreenTab
                                                    ? "Contoh: Fullscreen Jum'at, Fullscreen Tarawih..."
                                                    : 'Contoh: Layar Utama Pagi, Layar Utama Ramadhan...'
                                            }
                                            className="w-full px-3.5 py-2 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-sm font-black text-[var(--color-text-primary)] outline-none focus:border-[var(--color-accent)]"
                                        />
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => handleDeleteGroup(selectedGroup.id)}
                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-400 text-xs font-bold transition-all mt-5"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        Hapus Group
                                    </button>
                                </div>
                            </div>

                            <StateSlideChecklist
                                stateLabel={selectedGroup.name || 'Group'}
                                isDualView={false}
                                isFullscreenSurface={isFullscreenTab}
                                librarySlides={librarySlides}
                                currentSlideIds={selectedGroup.slideIds}
                                onToggleSlide={handleToggleSlide}
                                onSelectAll={() =>
                                    commitGroupPatch(
                                        selectedGroup,
                                        librarySlides.map((s) => s.id),
                                        currentHudItems,
                                        currentOverlayIds
                                    )
                                }
                                onClearAll={() =>
                                    commitGroupPatch(
                                        selectedGroup,
                                        [],
                                        currentHudItems,
                                        currentOverlayIds
                                    )
                                }
                            />

                            <HudConfigPanel
                                stateLabel={selectedGroup.name || 'Group'}
                                isDualView={false}
                                isFullscreenSurface={isFullscreenTab}
                                currentHudItems={currentHudItems}
                                overlayItems={overlayItems}
                                currentOverlayIds={currentOverlayIds}
                                onUpdateHudItem={handleUpdateHudItem}
                                onToggleOverlayId={handleToggleOverlayId}
                            />
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};
