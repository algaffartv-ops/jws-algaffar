import { useMemo, useState } from 'react';
import {
    Layers,
    Library,
    CheckSquare,
    Square,
    Clock,
    Calendar,
    Building2,
    Timer,
    LayoutList,
    QrCode,
    Wallet,
    Type,
    Eye,
    EyeOff,
    ArrowUpDown,
    MoveHorizontal,
    MoveVertical,
    Sparkles,
    Monitor,
    Maximize2,
    RefreshCw,
} from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import {
    CornerPosition,
    HUD_ITEM_META,
    HudItemConfig,
    HudItemId,
    HudShiftDirection,
    SlideshowGroup,
    StateHudConfigMap,
    StateRollingConfig,
    createDefaultStateHudItems,
    resolveStateHudConfig,
} from '../../types/appState';
import SlideSettingsForm from './SlideSettingsForm';

interface UnifiedStateEntry {
    id: string;
    label: string;
    subtitle: string;
    /** Runtime state key for Area Slideshow (Layar Utama), if this state supports dual-view */
    areaKey?: string;
    /** Runtime state key for Fullscreen */
    fullscreenKey: string;
    /** Which rolling config bucket to bind to (for dual-view states) */
    rollingBucket?: 'standby' | 'idul_fitri' | 'idul_adha';
}

const UNIFIED_SLIDESHOW_STATES: UnifiedStateEntry[] = [
    {
        id: 'standby',
        label: 'Standby',
        subtitle: 'Layar Utama (Area Slide) & Fullscreen',
        areaKey: 'standby',
        fullscreenKey: 'standby_slideshow',
        rollingBucket: 'standby',
    },
    {
        id: 'tartil',
        label: 'Tartil',
        subtitle: 'Tayangan saat Tartil Qur\'an berlangsung',
        fullscreenKey: 'tartil',
    },
    {
        id: 'tarhim',
        label: 'Tarhim',
        subtitle: 'Tayangan saat Tarhim menjelang Adzan',
        fullscreenKey: 'tarhim',
    },
    {
        id: 'waktu_jumat',
        label: "Waktu Jum'at",
        subtitle: "Persiapan & informasi kas Jum'at",
        fullscreenKey: 'waktu_jumat',
    },
    {
        id: 'tarawih',
        label: 'Tarawih',
        subtitle: 'Informasi & petugas Tarawih Ramadhan',
        fullscreenKey: 'tarawih',
    },
    {
        id: 'idul_fitri',
        label: 'Idul Fitri',
        subtitle: 'Layar Utama (Area Slide) & Fullscreen',
        areaKey: 'idul_fitri_standby',
        fullscreenKey: 'idul_fitri',
        rollingBucket: 'idul_fitri',
    },
    {
        id: 'idul_adha',
        label: 'Idul Adha',
        subtitle: 'Layar Utama (Area Slide) & Fullscreen',
        areaKey: 'idul_adha_standby',
        fullscreenKey: 'idul_adha',
        rollingBucket: 'idul_adha',
    },
];

const CORNER_OPTIONS: Array<{ id: CornerPosition; label: string }> = [
    { id: 'top-left', label: 'Kiri Atas' },
    { id: 'top-right', label: 'Kanan Atas' },
    { id: 'bottom-left', label: 'Kiri Bawah' },
    { id: 'bottom-right', label: 'Kanan Bawah' },
];

const CAROUSEL_POS_OPTIONS: Array<{ id: CornerPosition; label: string }> = [
    { id: 'bottom-left', label: 'Bawah (Horizontal)' },
    { id: 'top-left', label: 'Atas (Horizontal)' },
];

const HUD_ICONS: Record<HudItemId, typeof Building2> = {
    brand_simple: Building2,
    date_card: Calendar,
    clock_mini: Timer,
    clock_card: Clock,
    next_prayer: Sparkles,
    prayer_carousel: LayoutList,
    qr_infaq: QrCode,
    qr_finance: Wallet,
    overlay_list: Type,
};

function syncLegacyGroupFields(
    stateKey: string,
    stateLabel: string,
    slideIds: string[],
    hudItems: StateHudConfigMap,
    overlayIds: string[],
    existing?: SlideshowGroup
): SlideshowGroup {
    const qrContentIds: Array<'qr_infaq' | 'qr_finance'> = [];
    if (hudItems.qr_infaq.enabled) qrContentIds.push('qr_infaq');
    if (hudItems.qr_finance.enabled) qrContentIds.push('qr_finance');

    const sharedExtras = {
        overlayIds: hudItems.overlay_list.enabled ? overlayIds : [],
        overlayPosition: hudItems.overlay_list.position,
        qrContentIds,
        qrPositionMode: hudItems.qr_infaq.enabled
            ? hudItems.qr_infaq.position
            : hudItems.qr_finance.position,
    };

    return {
        id: existing?.id || `state_${stateKey}`,
        name: stateLabel,
        enabled: true,
        slideIds,
        targetStates: [stateKey],
        hudItems,
        overlayIds,
        standbyExtras: sharedExtras,
        fullscreenExtras: sharedExtras,
        showIdentitySimple: hudItems.brand_simple.enabled,
        showDateCard: hudItems.date_card.enabled,
        showClockCard: hudItems.clock_card.enabled || hudItems.clock_mini.enabled,
        hudHeaderPosition: hudItems.clock_card.position === 'top-left' ? 'top-reversed' : 'top',
        showPrayerCarousel: hudItems.prayer_carousel.enabled,
        showNextPrayerCard: hudItems.next_prayer.enabled,
        nextPrayerPosition: hudItems.next_prayer.position,
    };
}

const SlideshowGroupManager = () => {
    const { settings, setSettings } = useAppState();
    const [activeMode, setActiveMode] = useState<'states' | 'library'>('states');
    const [selectedUnifiedId, setSelectedUnifiedId] = useState<string>(UNIFIED_SLIDESHOW_STATES[0].id);
    const [activeSurface, setActiveSurface] = useState<'area' | 'fullscreen'>('area');

    const groups: SlideshowGroup[] = settings.slideshowGroups || [];
    const librarySlides = settings.slides?.slides || [];
    const overlayItems = settings.overlayTextList || [];

    const selectedEntry =
        UNIFIED_SLIDESHOW_STATES.find((s) => s.id === selectedUnifiedId) || UNIFIED_SLIDESHOW_STATES[0];

    const isDualView = Boolean(selectedEntry.areaKey);
    const effectiveSurface: 'area' | 'fullscreen' = isDualView ? activeSurface : 'fullscreen';
    const activeRuntimeKey =
        effectiveSurface === 'area' && selectedEntry.areaKey
            ? selectedEntry.areaKey
            : selectedEntry.fullscreenKey;
    const isFullscreenSurface = effectiveSurface === 'fullscreen';

    const findGroupForKey = (stateKey: string): SlideshowGroup | undefined =>
        groups.find((g) => g.targetStates.includes(stateKey));

    const currentGroup = findGroupForKey(activeRuntimeKey);

    const currentSlideIds: string[] = useMemo(() => {
        if (currentGroup) return currentGroup.slideIds || [];
        return librarySlides.filter((s) => s.enabled).map((s) => s.id);
    }, [currentGroup, librarySlides]);

    const currentHudItems: StateHudConfigMap = useMemo(
        () => resolveStateHudConfig(currentGroup, isFullscreenSurface),
        [currentGroup, isFullscreenSurface]
    );

    const currentOverlayIds: string[] = useMemo(() => {
        if (currentGroup?.overlayIds !== undefined) return currentGroup.overlayIds;
        const legacyIds =
            currentGroup?.fullscreenExtras?.overlayIds ||
            currentGroup?.standbyExtras?.overlayIds;
        if (legacyIds && legacyIds.length > 0) return legacyIds;
        return overlayItems.filter((o) => o.enabled).map((o) => o.id);
    }, [currentGroup, overlayItems]);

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

    const commitStateConfig = (
        nextSlideIds: string[],
        nextHudItems: StateHudConfigMap,
        nextOverlayIds: string[]
    ) => {
        const surfaceLabel = isDualView
            ? `${selectedEntry.label} (${isFullscreenSurface ? 'Fullscreen' : 'Layar Utama'})`
            : selectedEntry.label;

        const nextEntry = syncLegacyGroupFields(
            activeRuntimeKey,
            surfaceLabel,
            nextSlideIds,
            nextHudItems,
            nextOverlayIds,
            currentGroup?.targetStates.length === 1 ? currentGroup : undefined
        );

        const cleanedGroups = groups
            .map((g) => {
                if (!g.targetStates.includes(activeRuntimeKey)) return g;
                const remaining = g.targetStates.filter((k) => k !== activeRuntimeKey);
                if (remaining.length === 0) return null;
                return { ...g, targetStates: remaining };
            })
            .filter((g): g is SlideshowGroup => g !== null);

        setSettings({
            ...settings,
            slideshowGroups: [...cleanedGroups, nextEntry],
        });
    };

    const toggleSlideId = (slideId: string) => {
        const next = currentSlideIds.includes(slideId)
            ? currentSlideIds.filter((id) => id !== slideId)
            : [...currentSlideIds, slideId];
        commitStateConfig(next, currentHudItems, currentOverlayIds);
    };

    const updateHudItem = (hudId: HudItemId, patch: Partial<HudItemConfig>) => {
        const nextHud: StateHudConfigMap = {
            ...currentHudItems,
            [hudId]: {
                ...currentHudItems[hudId],
                ...patch,
            },
        };
        commitStateConfig(currentSlideIds, nextHud, currentOverlayIds);
    };

    const toggleOverlayId = (overlayId: string) => {
        const next = currentOverlayIds.includes(overlayId)
            ? currentOverlayIds.filter((id) => id !== overlayId)
            : [...currentOverlayIds, overlayId];
        commitStateConfig(currentSlideIds, currentHudItems, next);
    };

    // Detect corner sharing between enabled non-strip HUDs
    const cornerOccupancy = useMemo(() => {
        const map: Record<CornerPosition, Array<{ id: HudItemId; label: string; priority: number }>> = {
            'top-left': [],
            'top-right': [],
            'bottom-left': [],
            'bottom-right': [],
        };
        for (const meta of HUD_ITEM_META) {
            if (meta.isFullWidthStrip) continue;
            const cfg = currentHudItems[meta.id];
            if (!cfg?.enabled) continue;
            map[cfg.position].push({
                id: meta.id,
                label: meta.label,
                priority: cfg.priority,
            });
        }
        for (const pos of Object.keys(map) as CornerPosition[]) {
            map[pos].sort((a, b) => a.priority - b.priority);
        }
        return map;
    }, [currentHudItems]);

    return (
        <div className="space-y-6">
            {/* Top Mode Switcher: State Slideshow & HUD vs Library Slideshow */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-2 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)]">
                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={() => setActiveMode('states')}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all ${
                            activeMode === 'states'
                                ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)] shadow'
                                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                        }`}
                    >
                        <Layers className="w-4 h-4" />
                        State Slideshow &amp; Konten HUD ({UNIFIED_SLIDESHOW_STATES.length} State)
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveMode('library')}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all ${
                            activeMode === 'library'
                                ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)] shadow'
                                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                        }`}
                    >
                        <Library className="w-4 h-4" />
                        Library Slideshow ({librarySlides.length} Slide)
                    </button>
                </div>

                {activeMode === 'states' && (
                    <button
                        type="button"
                        onClick={() => {
                            const resetHud = createDefaultStateHudItems(isFullscreenSurface);
                            commitStateConfig(
                                librarySlides.filter((s) => s.enabled).map((s) => s.id),
                                resetHud,
                                overlayItems.filter((o) => o.enabled).map((o) => o.id)
                            );
                        }}
                        className="px-3.5 py-2 rounded-xl bg-[var(--color-bg-primary)] hover:bg-white/10 border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] text-xs font-bold transition-all"
                    >
                        Reset Default Mode Ini
                    </button>
                )}
            </div>

            {activeMode === 'library' ? (
                <SlideSettingsForm />
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    {/* LEFT: 8 Unified States */}
                    <div className="lg:col-span-4 space-y-2">
                        <div className="text-[11px] font-black uppercase tracking-wider text-[var(--color-text-secondary)] px-1 mb-1">
                            Pilih State Slideshow
                        </div>
                        {UNIFIED_SLIDESHOW_STATES.map((st) => {
                            const active = st.id === selectedEntry.id;
                            const hasDual = Boolean(st.areaKey);
                            const fsGrp = findGroupForKey(st.fullscreenKey);
                            const areaGrp = st.areaKey ? findGroupForKey(st.areaKey) : undefined;
                            const fsSlides = fsGrp ? fsGrp.slideIds.length : librarySlides.filter((s) => s.enabled).length;
                            const areaSlides = areaGrp ? areaGrp.slideIds.length : librarySlides.filter((s) => s.enabled).length;

                            return (
                                <button
                                    key={st.id}
                                    type="button"
                                    onClick={() => {
                                        setSelectedUnifiedId(st.id);
                                        if (!st.areaKey) setActiveSurface('fullscreen');
                                    }}
                                    className={`w-full p-3.5 rounded-2xl border text-left transition-all flex items-center justify-between gap-2 ${
                                        active
                                            ? 'bg-[var(--color-accent)]/15 border-[var(--color-accent)] shadow'
                                            : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] hover:border-[var(--color-accent)]/50'
                                    }`}
                                >
                                    <div className="min-w-0">
                                        <div className="text-sm font-black text-[var(--color-text-primary)] truncate">
                                            {st.label}
                                        </div>
                                        <div className="text-[11px] text-[var(--color-text-secondary)] mt-0.5 truncate">
                                            {hasDual
                                                ? `Area: ${areaSlides} slide • Fullscreen: ${fsSlides} slide`
                                                : `${fsSlides} slide • Fullscreen`}
                                        </div>
                                    </div>
                                    <span
                                        className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase shrink-0 ${
                                            active
                                                ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)]'
                                                : hasDual
                                                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                                    : 'bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)]'
                                        }`}
                                    >
                                        {hasDual ? '2 Penyajian' : 'Fullscreen'}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {/* RIGHT: Rolling Config (for Dual-View) + 2-Surface Switcher + Slide Checklist + 9 HUDs */}
                    <div className="lg:col-span-8 space-y-5">
                        {/* Header State Terpilih */}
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

                        {/* Rolling / Pergantian Layar Utama <-> Fullscreen (Only for Dual-View States: Standby, Idul Fitri, Idul Adha) */}
                        {isDualView && (
                            <div className="p-5 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] space-y-4">
                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <div className={`p-2 rounded-xl ${rollingConfig.enabled ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/5 text-[var(--color-text-secondary)]'}`}>
                                            <RefreshCw className="w-4 h-4" />
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h5 className="text-sm font-black text-[var(--color-text-primary)]">
                                                    Rolling Layar Utama ↔ Fullscreen ({selectedEntry.label})
                                                </h5>
                                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${rollingConfig.enabled ? 'bg-emerald-500/20 text-emerald-400' : 'bg-zinc-600/30 text-zinc-400'}`}>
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
                                        onClick={() => updateRollingConfig({ enabled: !rollingConfig.enabled })}
                                        className={`w-12 h-6 rounded-full relative transition-colors shrink-0 ${rollingConfig.enabled ? 'bg-emerald-500' : 'bg-zinc-600'}`}
                                    >
                                        <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${rollingConfig.enabled ? 'left-7' : 'left-1'}`} />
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
                                                    {rollingConfig.durationMain} dtk ({Math.round(rollingConfig.durationMain / 60 * 10) / 10} mnt)
                                                </span>
                                            </div>
                                            <input
                                                type="range"
                                                min={30}
                                                max={600}
                                                step={15}
                                                value={rollingConfig.durationMain}
                                                onChange={(e) =>
                                                    updateRollingConfig({ durationMain: parseInt(e.target.value, 10) || 180 })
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
                                                        onClick={() => updateRollingConfig({ repeatCount: cnt })}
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
                        )}

                        {/* Dual-View Surface Tabs (#1 Layar Utama vs #2 Fullscreen) */}
                        {isDualView && (
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={() => setActiveSurface('area')}
                                    className={`p-3.5 rounded-2xl border-2 text-left transition-all flex items-center gap-3 ${
                                        effectiveSurface === 'area'
                                            ? 'bg-emerald-500/15 border-emerald-400 text-[var(--color-text-primary)] shadow'
                                            : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-emerald-400/40'
                                    }`}
                                >
                                    <div className={`p-2 rounded-xl ${effectiveSurface === 'area' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/5'}`}>
                                        <Monitor className="w-5 h-5" />
                                    </div>
                                    <div className="min-w-0">
                                        <div className="text-xs font-black">1. Layar Utama (Area Slide)</div>
                                        <div className="text-[11px] opacity-75 truncate">
                                            Slide &amp; HUD saat tampil di kotak slideshow utama
                                        </div>
                                    </div>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setActiveSurface('fullscreen')}
                                    className={`p-3.5 rounded-2xl border-2 text-left transition-all flex items-center gap-3 ${
                                        effectiveSurface === 'fullscreen'
                                            ? 'bg-sky-500/15 border-sky-400 text-[var(--color-text-primary)] shadow'
                                            : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-sky-400/40'
                                    }`}
                                >
                                    <div className={`p-2 rounded-xl ${effectiveSurface === 'fullscreen' ? 'bg-sky-500/20 text-sky-400' : 'bg-white/5'}`}>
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
                        )}

                        {/* 1. Multi-Checklist Slide dari Library */}
                        <div className="p-5 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h5 className="text-sm font-black text-[var(--color-text-primary)]">
                                        1. Pilih Slide dari Library ({currentSlideIds.length}/{librarySlides.length})
                                    </h5>
                                    <p className="text-[11px] text-[var(--color-text-secondary)]">
                                        Centang lebih dari 1 slide untuk diputar di{' '}
                                        <strong>
                                            {selectedEntry.label}
                                            {isDualView ? (isFullscreenSurface ? ' — Fullscreen' : ' — Layar Utama (Area Slide)') : ''}
                                        </strong>.
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            commitStateConfig(
                                                librarySlides.map((s) => s.id),
                                                currentHudItems,
                                                currentOverlayIds
                                            )
                                        }
                                        className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 text-[11px] font-bold border border-emerald-500/30"
                                    >
                                        Pilih Semua
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            commitStateConfig([], currentHudItems, currentOverlayIds)
                                        }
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
                                                onClick={() => toggleSlideId(slide.id)}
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
                                                        {slide.title || slide.type.replace(/_/g, ' ').toUpperCase()}
                                                    </div>
                                                    <div className="text-[10px] opacity-65 truncate">
                                                        {slide.type} • {slide.duration}s
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* 2. Tambahan Konten HUD (9 Modular HUD dengan Tampil/Hide, Posisi 4 Sudut, Prioritas & Arah Geser) */}
                        <div className="p-5 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] space-y-4">
                            <div>
                                <h5 className="text-sm font-black text-[var(--color-text-primary)]">
                                    2. Tambahan Konten HUD ({selectedEntry.label}
                                    {isDualView ? (isFullscreenSurface ? ' — Fullscreen' : ' — Layar Utama') : ''})
                                </h5>
                                <p className="text-[11px] text-[var(--color-text-secondary)] mt-0.5">
                                    Atur masing-masing HUD: tampil/sembunyi, posisi 4 sudut, dan prioritas posisi (<strong>P1</strong> tertinggi tetap di sudut utama; HUD prioritas lebih rendah pada sudut yang sama otomatis digeser ke samping/atas/bawah).
                                </p>
                            </div>

                            <div className="space-y-3">
                                {HUD_ITEM_META.map((meta) => {
                                    const Icon = HUD_ICONS[meta.id];
                                    const cfg = currentHudItems[meta.id];
                                    const posOptions = meta.isFullWidthStrip
                                        ? CAROUSEL_POS_OPTIONS
                                        : CORNER_OPTIONS;
                                    const peersInSameCorner = !meta.isFullWidthStrip && cfg.enabled
                                        ? cornerOccupancy[cfg.position]
                                        : [];
                                    const rankInCorner = peersInSameCorner.findIndex((p) => p.id === meta.id) + 1;

                                    return (
                                        <div
                                            key={meta.id}
                                            className={`p-4 rounded-xl border transition-all space-y-3 ${
                                                cfg.enabled
                                                    ? 'bg-[var(--color-bg-primary)] border-[var(--color-accent)]/40'
                                                    : 'bg-[var(--color-bg-primary)]/50 border-[var(--color-border)] opacity-80'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-3">
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <div
                                                        className={`p-2 rounded-xl shrink-0 ${
                                                            cfg.enabled
                                                                ? 'bg-[var(--color-accent)]/15 text-[var(--color-accent)]'
                                                                : 'bg-white/5 text-[var(--color-text-secondary)]'
                                                        }`}
                                                    >
                                                        <Icon className="w-4 h-4" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="text-xs font-black text-[var(--color-text-primary)]">
                                                            {meta.label}
                                                        </div>
                                                        <div className="text-[11px] text-[var(--color-text-secondary)]">
                                                            {meta.description}
                                                        </div>
                                                    </div>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => updateHudItem(meta.id, { enabled: !cfg.enabled })}
                                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-black border shrink-0 transition-all ${
                                                        cfg.enabled
                                                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                                                            : 'bg-white/5 border-[var(--color-border)] text-[var(--color-text-secondary)]'
                                                    }`}
                                                >
                                                    {cfg.enabled ? (
                                                        <>
                                                            <Eye className="w-3.5 h-3.5" /> Tampil
                                                        </>
                                                    ) : (
                                                        <>
                                                            <EyeOff className="w-3.5 h-3.5" /> Sembunyi
                                                        </>
                                                    )}
                                                </button>
                                            </div>

                                            {cfg.enabled && (
                                                <div className="pt-3 border-t border-[var(--color-border)]/70 space-y-3">
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <span className="text-[11px] font-bold text-[var(--color-text-secondary)]">
                                                            Posisi Tampil:
                                                        </span>
                                                        <div className="flex flex-wrap gap-1.5">
                                                            {posOptions.map((pos) => (
                                                                <button
                                                                    key={pos.id}
                                                                    type="button"
                                                                    onClick={() => updateHudItem(meta.id, { position: pos.id })}
                                                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                                                                        cfg.position === pos.id
                                                                            ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)] border-[var(--color-accent)]'
                                                                            : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                                                                    }`}
                                                                >
                                                                    {pos.label}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>

                                                    {!meta.isFullWidthStrip && (
                                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                                            <div className="flex items-center gap-2">
                                                                <ArrowUpDown className="w-3.5 h-3.5 text-amber-400" />
                                                                <span className="text-[11px] font-bold text-[var(--color-text-secondary)]">
                                                                    Prioritas Posisi:
                                                                </span>
                                                                <select
                                                                    value={cfg.priority}
                                                                    onChange={(e) =>
                                                                        updateHudItem(meta.id, {
                                                                            priority: parseInt(e.target.value, 10) || 1,
                                                                        })
                                                                    }
                                                                    className="px-2.5 py-1 rounded-lg bg-[var(--color-bg-secondary)] border border-[var(--color-border)] text-xs font-black text-amber-400 outline-none"
                                                                >
                                                                    {[1, 2, 3, 4, 5, 6, 7, 8].map((p) => (
                                                                        <option key={p} value={p}>
                                                                            Prioritas {p}{p === 1 ? ' (Tertinggi)' : ''}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                            </div>

                                                            <div className="flex items-center gap-1.5">
                                                                <span className="text-[11px] font-bold text-[var(--color-text-secondary)]">
                                                                    Jika Bentrok:
                                                                </span>
                                                                {([
                                                                    { id: 'horizontal', label: 'Geser Samping', icon: MoveHorizontal },
                                                                    { id: 'vertical', label: 'Geser Atas/Bawah', icon: MoveVertical },
                                                                ] as Array<{ id: HudShiftDirection; label: string; icon: typeof MoveHorizontal }>).map((dir) => {
                                                                    const DirIcon = dir.icon;
                                                                    const activeDir = (cfg.shiftDirection || 'horizontal') === dir.id;
                                                                    return (
                                                                        <button
                                                                            key={dir.id}
                                                                            type="button"
                                                                            onClick={() => updateHudItem(meta.id, { shiftDirection: dir.id })}
                                                                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                                                                                activeDir
                                                                                    ? 'bg-sky-500/20 border-sky-500/50 text-sky-300'
                                                                                    : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] text-[var(--color-text-secondary)]'
                                                                            }`}
                                                                        >
                                                                            <DirIcon className="w-3 h-3" />
                                                                            {dir.label}
                                                                        </button>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>
                                                    )}

                                                    {peersInSameCorner.length > 1 && (
                                                        <div className="px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200">
                                                            Sudut ini berbagi dengan {peersInSameCorner.length} HUD → urutan <strong>#{rankInCorner}</strong>{' '}
                                                            {rankInCorner === 1
                                                                ? '(utama, tetap di sudut)'
                                                                : `(otomatis digeser ${(cfg.shiftDirection || 'horizontal') === 'horizontal' ? 'ke samping' : 'ke atas/bawah'})`}
                                                        </div>
                                                    )}

                                                    {meta.id === 'overlay_list' && (
                                                        <div className="pt-2 border-t border-[var(--color-border)]/50 space-y-2">
                                                            <div className="text-[11px] font-bold text-[var(--color-text-secondary)]">
                                                                Pilih Teks Overlay yang Tampil ({currentOverlayIds.length}/{overlayItems.length}):
                                                            </div>
                                                            {overlayItems.length === 0 ? (
                                                                <p className="text-[11px] text-[var(--color-text-secondary)] italic">
                                                                    Belum ada teks overlay di menu Overlay &amp; Info/PHBI.
                                                                </p>
                                                            ) : (
                                                                <div className="flex flex-wrap gap-1.5">
                                                                    {overlayItems.map((item) => {
                                                                        const checked = currentOverlayIds.includes(item.id);
                                                                        return (
                                                                            <button
                                                                                key={item.id}
                                                                                type="button"
                                                                                onClick={() => toggleOverlayId(item.id)}
                                                                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border max-w-[260px] truncate transition-all ${
                                                                                    checked
                                                                                        ? 'bg-[var(--color-accent)]/20 border-[var(--color-accent)] text-[var(--color-text-primary)]'
                                                                                        : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] text-[var(--color-text-secondary)]'
                                                                                }`}
                                                                            >
                                                                                {checked ? '✓ ' : ''}
                                                                                {item.content}
                                                                            </button>
                                                                        );
                                                                    })}
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SlideshowGroupManager;
