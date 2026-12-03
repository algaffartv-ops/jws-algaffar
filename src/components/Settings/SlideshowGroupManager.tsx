import { useMemo, useState } from 'react';
import { FolderKanban, Layers, Library, Image as ImageIcon } from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import {
    SlideshowGroup,
    StateRollingConfig,
} from '../../types/appState';
import SlideSettingsForm from './SlideSettingsForm';
import {
    UNIFIED_SLIDESHOW_STATES,
    assignGroupToState,
} from './Slideshow/slideshowStateCatalog';
import { StateListSidebar } from './Slideshow/StateListSidebar';
import { RollingCycleEditor } from './Slideshow/RollingCycleEditor';
import { StateGroupSelector } from './Slideshow/StateGroupSelector';
import { LibraryGroupManager } from './Slideshow/LibraryGroupManager';

const SlideshowGroupManager = () => {
    const { settings, setSettings } = useAppState();
    const [activeMode, setActiveMode] = useState<'states' | 'library'>('states');
    const [librarySubTab, setLibrarySubTab] = useState<'slides' | 'groups'>('slides');
    const [selectedUnifiedId, setSelectedUnifiedId] = useState<string>(UNIFIED_SLIDESHOW_STATES[0].id);
    const [activeSurface, setActiveSurface] = useState<'area' | 'fullscreen'>('area');

    const groups: SlideshowGroup[] = settings.slideshowGroups || [];
    const librarySlides = settings.slides?.slides || [];
    const overlayItems = settings.overlayTextList || [];
    const defaultEnabledSlideCount = librarySlides.filter((s) => s.enabled).length;

    const selectedEntry =
        UNIFIED_SLIDESHOW_STATES.find((s) => s.id === selectedUnifiedId) || UNIFIED_SLIDESHOW_STATES[0];

    const isDualView = Boolean(selectedEntry.areaKey);
    const effectiveSurface: 'area' | 'fullscreen' = isDualView ? activeSurface : 'fullscreen';
    const activeRuntimeKey =
        effectiveSurface === 'area' && selectedEntry.areaKey
            ? selectedEntry.areaKey
            : selectedEntry.fullscreenKey;
    const isFullscreenSurface = effectiveSurface === 'fullscreen';
    const supportsHud = selectedEntry.supportsHud !== false;

    const findGroupForKey = (stateKey: string): SlideshowGroup | undefined =>
        groups.find((g) => g.targetStates.includes(stateKey));

    const currentGroup = findGroupForKey(activeRuntimeKey);

    // Rolling config for dual-view states (Standby, Idul Fitri, Idul Adha)
    const rollingConfig: StateRollingConfig = useMemo(() => {
        const base = settings.standbySlideshow;
        if (selectedEntry.rollingBucket === 'idul_fitri' && base.idulFitriRolling) {
            return base.idulFitriRolling;
        }
        if (selectedEntry.rollingBucket === 'idul_adha' && base.idulAdhaRolling) {
            return base.idulAdhaRolling;
        }
        return {
            enabled: base.enabled,
            durationMain: base.durationMain || 180,
            repeatCount: base.repeatCount || 1,
        };
    }, [settings.standbySlideshow, selectedEntry.rollingBucket]);

    const updateRollingConfig = (patch: Partial<StateRollingConfig>) => {
        const next: StateRollingConfig = { ...rollingConfig, ...patch };
        if (selectedEntry.rollingBucket === 'idul_fitri') {
            setSettings({
                ...settings,
                standbySlideshow: {
                    ...settings.standbySlideshow,
                    idulFitriRolling: next,
                },
            });
        } else if (selectedEntry.rollingBucket === 'idul_adha') {
            setSettings({
                ...settings,
                standbySlideshow: {
                    ...settings.standbySlideshow,
                    idulAdhaRolling: next,
                },
            });
        } else {
            setSettings({
                ...settings,
                standbySlideshow: {
                    ...settings.standbySlideshow,
                    enabled: next.enabled,
                    durationMain: next.durationMain,
                    repeatCount: next.repeatCount,
                },
            });
        }
    };

    const handleSelectGroupForState = (groupId: string | null) => {
        const nextGroups = assignGroupToState(groups, activeRuntimeKey, groupId);
        setSettings({
            ...settings,
            slideshowGroups: nextGroups,
        });
    };

    const handleUpdateLibraryGroups = (nextGroups: SlideshowGroup[]) => {
        setSettings({
            ...settings,
            slideshowGroups: nextGroups,
        });
    };

    const handleOpenLibraryGroups = () => {
        setActiveMode('library');
        setLibrarySubTab('groups');
    };

    return (
        <div className="space-y-6">
            {/* Top Mode Switcher: State Slideshow (Call Group) vs Library Slideshow (Slides & Named Groups + HUD) */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-2 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)]">
                <div className="flex gap-2">
                    <button
                        type="button"
                        data-active={activeMode === 'states' ? 'true' : undefined}
                        onClick={() => setActiveMode('states')}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all ${
                            activeMode === 'states'
                                ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)] shadow'
                                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                        }`}
                    >
                        <Layers className="w-4 h-4" />
                        State Slideshow ({UNIFIED_SLIDESHOW_STATES.length} State)
                    </button>
                    <button
                        type="button"
                        data-active={activeMode === 'library' ? 'true' : undefined}
                        onClick={() => setActiveMode('library')}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all ${
                            activeMode === 'library'
                                ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)] shadow'
                                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                        }`}
                    >
                        <Library className="w-4 h-4" />
                        Library Slideshow ({librarySlides.length} Slide • {groups.length} Group)
                    </button>
                </div>

                {activeMode === 'states' && currentGroup && (
                    <button
                        type="button"
                        onClick={() => handleSelectGroupForState(null)}
                        className="px-3.5 py-2 rounded-xl bg-[var(--color-bg-primary)] hover:bg-white/10 border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] text-xs font-bold transition-all"
                    >
                        Reset ke Default State Ini
                    </button>
                )}
            </div>

            {activeMode === 'library' ? (
                <div className="space-y-5">
                    {/* Sub-tab Library: Daftar Slide vs Group Slideshow & Konten HUD */}
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            data-active={librarySubTab === 'slides' ? 'true' : undefined}
                            onClick={() => setLibrarySubTab('slides')}
                            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black border transition-all ${
                                librarySubTab === 'slides'
                                    ? 'bg-[var(--color-accent)]/15 border-[var(--color-accent)] text-[var(--color-text-primary)]'
                                    : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                            }`}
                        >
                            <ImageIcon className="w-4 h-4 text-[var(--color-accent)]" />
                            Daftar Slide ({librarySlides.length})
                        </button>
                        <button
                            type="button"
                            data-active={librarySubTab === 'groups' ? 'true' : undefined}
                            onClick={() => setLibrarySubTab('groups')}
                            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black border transition-all ${
                                librarySubTab === 'groups'
                                    ? 'bg-[var(--color-accent)]/15 border-[var(--color-accent)] text-[var(--color-text-primary)]'
                                    : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                            }`}
                        >
                            <FolderKanban className="w-4 h-4 text-[var(--color-accent)]" />
                            Group Slideshow &amp; Konten HUD ({groups.length})
                        </button>
                    </div>

                    {librarySubTab === 'slides' ? (
                        <SlideSettingsForm />
                    ) : (
                        <LibraryGroupManager
                            groups={groups}
                            librarySlides={librarySlides}
                            overlayItems={overlayItems}
                            onUpdateGroups={handleUpdateLibraryGroups}
                        />
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <StateListSidebar
                        states={UNIFIED_SLIDESHOW_STATES}
                        selectedId={selectedEntry.id}
                        defaultEnabledSlideCount={defaultEnabledSlideCount}
                        findGroupForKey={findGroupForKey}
                        onSelectState={(entry) => {
                            setSelectedUnifiedId(entry.id);
                            if (!entry.areaKey) setActiveSurface('fullscreen');
                        }}
                    />

                    {/* RIGHT: Rolling Config (for Dual-View) + Group Name Caller (No HUD settings here) */}
                    <div className="lg:col-span-8 space-y-5">
                        <div className="p-5 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <div className="text-[11px] font-black uppercase tracking-widest text-[var(--color-accent)]">
                                    State Slideshow Terpilih
                                </div>
                                <h4 className="text-xl font-black text-[var(--color-text-primary)] mt-0.5">
                                    {selectedEntry.label}
                                </h4>
                                <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                                    {selectedEntry.subtitle}
                                </p>
                            </div>
                            <span className="px-3 py-1 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-xs font-mono font-bold text-[var(--color-text-secondary)]">
                                key: {activeRuntimeKey}
                            </span>
                        </div>

                        {isDualView && (
                            <RollingCycleEditor
                                stateLabel={selectedEntry.label}
                                rollingConfig={rollingConfig}
                                effectiveSurface={effectiveSurface}
                                onUpdateRolling={updateRollingConfig}
                                onSelectSurface={setActiveSurface}
                            />
                        )}

                        <StateGroupSelector
                            stateLabel={selectedEntry.label}
                            activeRuntimeKey={activeRuntimeKey}
                            isDualView={isDualView}
                            isFullscreenSurface={isFullscreenSurface}
                            supportsHud={supportsHud}
                            groups={groups}
                            selectedGroup={currentGroup}
                            defaultEnabledSlideCount={defaultEnabledSlideCount}
                            onSelectGroup={handleSelectGroupForState}
                            onOpenLibraryGroups={handleOpenLibraryGroups}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

export default SlideshowGroupManager;
