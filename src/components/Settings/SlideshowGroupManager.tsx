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
    assignGroupsToState,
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

    const findGroupsForKey = (stateKey: string): SlideshowGroup[] =>
        groups.filter((g) => g.targetStates.includes(stateKey));

    const currentGroups = findGroupsForKey(activeRuntimeKey);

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

    const handleToggleGroupForState = (groupId: string) => {
        const currentIds = currentGroups.map((g) => g.id);
        const nextIds = currentIds.includes(groupId)
            ? currentIds.filter((id) => id !== groupId)
            : [...currentIds, groupId];
        setSettings({
            ...settings,
            slideshowGroups: assignGroupsToState(groups, activeRuntimeKey, nextIds),
        });
    };

    const handleSelectDefaultForState = () => {
        setSettings({
            ...settings,
            slideshowGroups: assignGroupsToState(groups, activeRuntimeKey, []),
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

                {activeMode === 'states' && currentGroups.length > 0 && (
                    <button
                        type="button"
                        onClick={handleSelectDefaultForState}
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
                        findGroupsForKey={findGroupsForKey}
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
                            selectedGroups={currentGroups}
                            defaultEnabledSlideCount={defaultEnabledSlideCount}
                            onToggleGroup={handleToggleGroupForState}
                            onSelectDefault={handleSelectDefaultForState}
                            onOpenLibraryGroups={handleOpenLibraryGroups}
                        />

                        {/* Pengaturan Otomatis NextPrayer Menjelang Adzan pada Semua Tampilan Fullscreen */}
                        <div className="p-5 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h5 className="text-sm font-black text-[var(--color-text-primary)]">
                                        NextPrayer Otomatis Menjelang Adzan (Fullscreen)
                                    </h5>
                                    <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                                        Menampilkan kartu Hitung Mundur Adzan (UI Slide Utama) di pojok kanan-bawah pada seluruh tampilan Fullscreen &amp; menyembunyikan HUD lain di pojok kanan-bawah.
                                    </p>
                                </div>

                                <label className="flex items-center gap-2 cursor-pointer px-3 py-1.5 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)]">
                                    <input
                                        type="checkbox"
                                        checked={settings.standbySlideshow?.showNextPrayerCard ?? true}
                                        onChange={(e) =>
                                            setSettings({
                                                ...settings,
                                                standbySlideshow: {
                                                    ...settings.standbySlideshow,
                                                    showNextPrayerCard: e.target.checked,
                                                },
                                            })
                                        }
                                        className="w-4 h-4 rounded accent-[var(--color-accent)]"
                                    />
                                    <span className="text-xs font-bold text-[var(--color-text-primary)]">
                                        Aktif
                                    </span>
                                </label>
                            </div>

                            {(settings.standbySlideshow?.showNextPrayerCard ?? true) && (
                                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--color-border)]">
                                    <div>
                                        <span className="text-xs font-bold text-[var(--color-text-primary)] block">
                                            Muncul Menjelang Waktu Adzan (Menit)
                                        </span>
                                        <span className="text-[11px] text-[var(--color-text-secondary)]">
                                            Default: 30 menit sebelum adzan.
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {[15, 30, 45, 60].map((presetMin) => {
                                            const currentMin = settings.standbySlideshow?.nextPrayerThresholdMinutes ?? 30;
                                            return (
                                                <button
                                                    key={presetMin}
                                                    type="button"
                                                    onClick={() =>
                                                        setSettings({
                                                            ...settings,
                                                            standbySlideshow: {
                                                                ...settings.standbySlideshow,
                                                                nextPrayerThresholdMinutes: presetMin,
                                                            },
                                                        })
                                                    }
                                                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all ${
                                                        currentMin === presetMin
                                                            ? 'bg-[var(--color-accent)] text-white border-[var(--color-accent)]'
                                                            : 'bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] border-[var(--color-border)] hover:border-[var(--color-accent)]/50'
                                                    }`}
                                                >
                                                    {presetMin}m
                                                </button>
                                            );
                                        })}
                                        <input
                                            type="number"
                                            min={1}
                                            max={120}
                                            aria-label="Ambang Batas Menit NextPrayer"
                                            value={settings.standbySlideshow?.nextPrayerThresholdMinutes ?? 30}
                                            onChange={(e) => {
                                                const parsed = parseInt(e.target.value, 10);
                                                const clamped = Number.isNaN(parsed)
                                                    ? 30
                                                    : Math.max(1, Math.min(120, parsed));
                                                setSettings({
                                                    ...settings,
                                                    standbySlideshow: {
                                                        ...settings.standbySlideshow,
                                                        nextPrayerThresholdMinutes: clamped,
                                                    },
                                                });
                                            }}
                                            className="w-16 px-2 py-1 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg text-xs font-bold text-center text-[var(--color-text-primary)]"
                                        />
                                        <span className="text-xs text-[var(--color-text-secondary)]">menit</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SlideshowGroupManager;
