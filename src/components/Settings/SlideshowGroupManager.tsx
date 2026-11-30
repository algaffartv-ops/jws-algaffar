import { useState } from 'react';
import {
    Layers,
    Library,
    Plus,
    Trash2,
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
} from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import {
    CornerPosition,
    DEFAULT_SLIDESHOW_OVERLAY_SETTINGS,
    QrContentId,
    QrPositionMode,
    SLIDESHOW_TARGET_STATES,
    SlideshowGroup,
    SlideshowOverlaySettings,
} from '../../types/appState';
import SlideSettingsForm from './SlideSettingsForm';

const CORNER_OPTIONS: Array<{ id: CornerPosition; label: string }> = [
    { id: 'bottom-left', label: 'Kiri Bawah' },
    { id: 'bottom-right', label: 'Kanan Bawah' },
    { id: 'top-left', label: 'Kiri Atas' },
    { id: 'top-right', label: 'Kanan Atas' },
];

const QR_POS_OPTIONS: Array<{ id: QrPositionMode; label: string }> = [
    { id: 'auto_opposite', label: 'Otomatis Berlawanan Overlay' },
    ...CORNER_OPTIONS,
];

const SlideshowGroupManager = () => {
    const { settings, setSettings } = useAppState();
    const [activeMode, setActiveMode] = useState<'groups' | 'library'>('groups');
    const [hudEditMode, setHudEditMode] = useState<'standby' | 'fullscreen'>('standby');
    const groups: SlideshowGroup[] = settings.slideshowGroups || [];
    const [selectedGroupId, setSelectedGroupId] = useState<string>(groups[0]?.id || '');

    const librarySlides = settings.slides?.slides || [];
    const overlayItems = settings.overlayTextList || [];

    const selectedGroup =
        groups.find((g) => g.id === selectedGroupId) || groups[0] || null;

    const saveGroups = (nextGroups: SlideshowGroup[]) => {
        setSettings({
            ...settings,
            slideshowGroups: nextGroups,
        });
    };

    const handleAddGroup = () => {
        const nextNum = groups.length + 1;
        const newGroup: SlideshowGroup = {
            id: `grp_${Date.now()}`,
            name: `Group Slideshow ${nextNum}`,
            enabled: true,
            slideIds: librarySlides.filter((s) => s.enabled).slice(0, 4).map((s) => s.id),
            targetStates: ['standby', 'standby_slideshow'],
            standbyExtras: { ...DEFAULT_SLIDESHOW_OVERLAY_SETTINGS },
            fullscreenExtras: { ...DEFAULT_SLIDESHOW_OVERLAY_SETTINGS },
            showIdentitySimple: true,
            showDateCard: true,
            showClockCard: true,
            hudHeaderPosition: 'top',
            showPrayerCarousel: true,
            showNextPrayerCard: true,
            nextPrayerPosition: 'bottom-right',
        };
        const updated = [...groups, newGroup];
        saveGroups(updated);
        setSelectedGroupId(newGroup.id);
    };

    const handleDeleteGroup = (id: string) => {
        const updated = groups.filter((g) => g.id !== id);
        saveGroups(updated);
        if (selectedGroupId === id) {
            setSelectedGroupId(updated[0]?.id || '');
        }
    };

    const updateSelectedGroup = (updater: (g: SlideshowGroup) => SlideshowGroup) => {
        if (!selectedGroup) return;
        saveGroups(groups.map((g) => (g.id === selectedGroup.id ? updater(g) : g)));
    };

    const toggleArrayValue = <T extends string>(arr: T[], val: T): T[] =>
        arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];

    const standbyExtras: SlideshowOverlaySettings =
        selectedGroup?.standbyExtras || DEFAULT_SLIDESHOW_OVERLAY_SETTINGS;
    const fullscreenExtras: SlideshowOverlaySettings =
        selectedGroup?.fullscreenExtras || DEFAULT_SLIDESHOW_OVERLAY_SETTINGS;
    const activeExtras: SlideshowOverlaySettings =
        hudEditMode === 'standby' ? standbyExtras : fullscreenExtras;

    const updateExtras = (patch: Partial<SlideshowOverlaySettings>) => {
        updateSelectedGroup((g) => {
            if (hudEditMode === 'standby') {
                return {
                    ...g,
                    standbyExtras: {
                        ...(g.standbyExtras || DEFAULT_SLIDESHOW_OVERLAY_SETTINGS),
                        ...patch,
                    },
                };
            }
            return {
                ...g,
                fullscreenExtras: {
                    ...(g.fullscreenExtras || DEFAULT_SLIDESHOW_OVERLAY_SETTINGS),
                    ...patch,
                },
            };
        });
    };

    const hasStandbyTarget = Boolean(
        selectedGroup?.targetStates.some((k) =>
            SLIDESHOW_TARGET_STATES.some((st) => st.key === k && !st.isFullscreen)
        )
    );
    const hasFullscreenTarget = Boolean(
        selectedGroup?.targetStates.some((k) =>
            SLIDESHOW_TARGET_STATES.some((st) => st.key === k && st.isFullscreen)
        )
    );

    return (
        <div className="space-y-6">
            {/* Mode Switcher: Group Slideshow vs Library Slideshow */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-2 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)]">
                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={() => setActiveMode('groups')}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all ${
                            activeMode === 'groups'
                                ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)] shadow'
                                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                        }`}
                    >
                        <Layers className="w-4 h-4" />
                        Group Slideshow & Tambahan Tampil ({groups.length})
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

                {activeMode === 'groups' && (
                    <button
                        type="button"
                        onClick={handleAddGroup}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition-all"
                    >
                        <Plus className="w-4 h-4" /> Tambah Group
                    </button>
                )}
            </div>

            {activeMode === 'library' ? (
                <SlideSettingsForm />
            ) : groups.length === 0 ? (
                <div className="p-10 rounded-2xl bg-[var(--color-bg-secondary)] border border-dashed border-[var(--color-border)] text-center space-y-3">
                    <Layers className="w-10 h-10 text-[var(--color-accent)] mx-auto opacity-80" />
                    <h4 className="text-lg font-bold text-[var(--color-text-primary)]">
                        Belum Ada Group Slideshow
                    </h4>
                    <p className="text-xs text-[var(--color-text-secondary)] max-w-md mx-auto">
                        Buat Group Slideshow untuk memilih slide dari Library, menentukan target state (Standby / Fullscreen / Tartil / Jum&apos;at / Ramadhan), serta mengatur Tambahan Tampil (Text Overlay, QR Infaq, QR Keuangan, Card Jam, Identitas, Tanggal, Next Prayer, &amp; Carousel Horizontal).
                    </p>
                    <button
                        type="button"
                        onClick={handleAddGroup}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--color-accent)] text-[var(--color-accent-content)] text-xs font-black"
                    >
                        <Plus className="w-4 h-4" /> Buat Group Slideshow Pertama
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    {/* Left Column: List of Groups */}
                    <div className="lg:col-span-4 space-y-2.5">
                        {groups.map((grp) => {
                            const isSelected = grp.id === selectedGroup?.id;
                            return (
                                <div
                                    key={grp.id}
                                    onClick={() => setSelectedGroupId(grp.id)}
                                    className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between gap-2 ${
                                        isSelected
                                            ? 'bg-[var(--color-accent)]/15 border-[var(--color-accent)]'
                                            : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] hover:border-[var(--color-accent)]/40'
                                    }`}
                                >
                                    <div className="min-w-0">
                                        <div className="text-sm font-bold text-[var(--color-text-primary)] truncate">
                                            {grp.name}
                                        </div>
                                        <div className="text-[11px] text-[var(--color-text-secondary)] mt-0.5">
                                            {grp.slideIds.length} slide • {grp.targetStates.length} target state
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                saveGroups(
                                                    groups.map((g) =>
                                                        g.id === grp.id ? { ...g, enabled: !g.enabled } : g
                                                    )
                                                );
                                            }}
                                            className={`p-1.5 rounded-lg border ${
                                                grp.enabled
                                                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                                                    : 'bg-slate-800 border-white/10 text-slate-400'
                                            }`}
                                            title={grp.enabled ? 'Aktif' : 'Nonaktif'}
                                        >
                                            {grp.enabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleDeleteGroup(grp.id);
                                            }}
                                            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400"
                                            title="Hapus Group"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Right Column: Selected Group Editor */}
                    {selectedGroup && (
                        <div className="lg:col-span-8 space-y-6 bg-[var(--color-bg-secondary)] p-5 rounded-2xl border border-[var(--color-border)]">
                            {/* Group Name */}
                            <div>
                                <label className="text-xs font-bold text-[var(--color-text-secondary)] block mb-1.5">
                                    Nama Group Slideshow
                                </label>
                                <input
                                    type="text"
                                    value={selectedGroup.name}
                                    onChange={(e) =>
                                        updateSelectedGroup((g) => ({ ...g, name: e.target.value }))
                                    }
                                    className="w-full px-4 py-2.5 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-sm font-bold text-[var(--color-text-primary)] outline-none focus:border-[var(--color-accent)]"
                                />
                            </div>

                            {/* Target States */}
                            <div>
                                <label className="text-xs font-bold text-[var(--color-text-secondary)] block mb-2">
                                    Target State Penayangan
                                </label>
                                <div className="flex flex-wrap gap-2">
                                    {SLIDESHOW_TARGET_STATES.map((st) => {
                                        const active = selectedGroup.targetStates.includes(st.key);
                                        return (
                                            <button
                                                key={st.key}
                                                type="button"
                                                onClick={() =>
                                                    updateSelectedGroup((g) => ({
                                                        ...g,
                                                        targetStates: toggleArrayValue(g.targetStates, st.key),
                                                    }))
                                                }
                                                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                                                    active
                                                        ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)] border-[var(--color-accent)]'
                                                        : 'bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] border-[var(--color-border)]'
                                                }`}
                                            >
                                                {st.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Slide Selection from Library */}
                            <div>
                                <label className="text-xs font-bold text-[var(--color-text-secondary)] block mb-2">
                                    Pilih Slide dari Library ({selectedGroup.slideIds.length} terpilih)
                                </label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                                    {librarySlides.map((slide) => {
                                        const checked = selectedGroup.slideIds.includes(slide.id);
                                        return (
                                            <button
                                                key={slide.id}
                                                type="button"
                                                onClick={() =>
                                                    updateSelectedGroup((g) => ({
                                                        ...g,
                                                        slideIds: toggleArrayValue(g.slideIds, slide.id),
                                                    }))
                                                }
                                                className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                                                    checked
                                                        ? 'bg-emerald-500/15 border-emerald-500/40 text-[var(--color-text-primary)]'
                                                        : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] text-[var(--color-text-secondary)]'
                                                }`}
                                            >
                                                {checked ? (
                                                    <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                                                ) : (
                                                    <Square className="w-4 h-4 opacity-50 shrink-0" />
                                                )}
                                                <div className="min-w-0">
                                                    <div className="text-xs font-bold truncate">
                                                        {slide.title || slide.type}
                                                    </div>
                                                    <div className="text-[10px] opacity-70 uppercase">
                                                        {slide.type} • {slide.duration}s
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* TAMBAHAN KONTEN HUD TERPISAH PER MODE: 1. AREA SLIDESHOW & 2. FULLSCREEN */}
                            <div className="pt-4 border-t border-[var(--color-border)] space-y-4">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div>
                                        <h4 className="text-sm font-black text-[var(--color-accent)] uppercase tracking-wider">
                                            Tambahan Konten HUD per Mode Tayang
                                        </h4>
                                        <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                                            Atur konten HUD secara terpisah untuk mode <strong>Area Slideshow</strong> dan mode <strong>Fullscreen</strong>.
                                        </p>
                                    </div>

                                    {/* 2-Mode HUD Switcher */}
                                    <div className="flex gap-1.5 p-1 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => setHudEditMode('standby')}
                                            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                                                hudEditMode === 'standby'
                                                    ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)] shadow'
                                                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                                            }`}
                                        >
                                            <span>1. Area Slideshow</span>
                                            <span className={`w-2 h-2 rounded-full ${hasStandbyTarget ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setHudEditMode('fullscreen')}
                                            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                                                hudEditMode === 'fullscreen'
                                                    ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)] shadow'
                                                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                                            }`}
                                        >
                                            <span>2. Fullscreen</span>
                                            <span className={`w-2 h-2 rounded-full ${hasFullscreenTarget ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                                        </button>
                                    </div>
                                </div>

                                {/* QR Infaq & QR Keuangan (Tersedia di Kedua Mode) + 5 HUD Cards (Khusus Fullscreen) */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {[
                                        {
                                            key: 'qr_infaq',
                                            label: 'QR Infaq Masjid',
                                            desc: hudEditMode === 'standby' ? 'Tampil melayang di Area Slideshow' : 'Tampil melayang di Fullscreen',
                                            icon: QrCode,
                                            active: activeExtras.qrContentIds.includes('qr_infaq'),
                                            onToggle: () =>
                                                updateExtras({
                                                    qrContentIds: toggleArrayValue<QrContentId>(
                                                        activeExtras.qrContentIds,
                                                        'qr_infaq'
                                                    ),
                                                }),
                                        },
                                        {
                                            key: 'qr_finance',
                                            label: 'QR Keuangan Online',
                                            desc: hudEditMode === 'standby' ? 'Tampil melayang di Area Slideshow' : 'Tampil melayang di Fullscreen',
                                            icon: Wallet,
                                            active: activeExtras.qrContentIds.includes('qr_finance'),
                                            onToggle: () =>
                                                updateExtras({
                                                    qrContentIds: toggleArrayValue<QrContentId>(
                                                        activeExtras.qrContentIds,
                                                        'qr_finance'
                                                    ),
                                                }),
                                        },
                                        ...(hudEditMode === 'fullscreen'
                                            ? [
                                                  {
                                                      key: 'showClockCard',
                                                      label: 'Card Jam',
                                                      desc: 'Jam digital/analog di atas layar',
                                                      icon: Clock,
                                                      active: selectedGroup.showClockCard,
                                                      onToggle: () =>
                                                          updateSelectedGroup((g) => ({
                                                              ...g,
                                                              showClockCard: !g.showClockCard,
                                                          })),
                                                  },
                                                  {
                                                      key: 'showIdentitySimple',
                                                      label: 'Card Identitas Simple',
                                                      desc: 'Logo & nama masjid ringkas',
                                                      icon: Building2,
                                                      active: selectedGroup.showIdentitySimple,
                                                      onToggle: () =>
                                                          updateSelectedGroup((g) => ({
                                                              ...g,
                                                              showIdentitySimple: !g.showIdentitySimple,
                                                          })),
                                                  },
                                                  {
                                                      key: 'showDateCard',
                                                      label: 'Card Tanggal',
                                                      desc: 'Tanggal Masehi & Hijriah',
                                                      icon: Calendar,
                                                      active: selectedGroup.showDateCard,
                                                      onToggle: () =>
                                                          updateSelectedGroup((g) => ({
                                                              ...g,
                                                              showDateCard: !g.showDateCard,
                                                          })),
                                                  },
                                                  {
                                                      key: 'showNextPrayerCard',
                                                      label: 'Card Next Prayer',
                                                      desc: 'Hitung mundur waktu sholat berikut (≤ 30 mnt)',
                                                      icon: Timer,
                                                      active: selectedGroup.showNextPrayerCard,
                                                      onToggle: () =>
                                                          updateSelectedGroup((g) => ({
                                                              ...g,
                                                              showNextPrayerCard: !g.showNextPrayerCard,
                                                          })),
                                                  },
                                                  {
                                                      key: 'showPrayerCarousel',
                                                      label: 'Carousel Horizontal',
                                                      desc: 'Baris jadwal 8 waktu sholat di bawah',
                                                      icon: LayoutList,
                                                      active: selectedGroup.showPrayerCarousel,
                                                      onToggle: () =>
                                                          updateSelectedGroup((g) => ({
                                                              ...g,
                                                              showPrayerCarousel: !g.showPrayerCarousel,
                                                          })),
                                                  },
                                              ]
                                            : []),
                                    ].map((item) => {
                                        const Icon = item.icon;
                                        return (
                                            <button
                                                key={item.key}
                                                type="button"
                                                onClick={item.onToggle}
                                                className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                                                    item.active
                                                        ? 'bg-emerald-500/15 border-emerald-500/50 text-[var(--color-text-primary)]'
                                                        : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] text-[var(--color-text-secondary)]'
                                                }`}
                                            >
                                                <Icon className={`w-5 h-5 shrink-0 ${item.active ? 'text-emerald-400' : 'opacity-60'}`} />
                                                <div className="min-w-0 flex-1">
                                                    <div className="text-xs font-extrabold">{item.label}</div>
                                                    <div className="text-[10px] opacity-75 truncate">{item.desc}</div>
                                                </div>
                                                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${item.active ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'}`}>
                                                    {item.active ? 'ON' : 'OFF'}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>

                                {/* Text Overlay Picker + Positions */}
                                <div className="p-4 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] space-y-3">
                                    <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-text-primary)]">
                                        <Type className="w-4 h-4 text-[var(--color-accent)]" />
                                        Pilih Pesan Text Overlay untuk Group Ini ({activeExtras.overlayIds.length} aktif)
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {overlayItems.map((ov) => {
                                            const active = activeExtras.overlayIds.includes(ov.id);
                                            return (
                                                <button
                                                    key={ov.id}
                                                    type="button"
                                                    onClick={() =>
                                                        updateExtras({
                                                            overlayIds: toggleArrayValue(activeExtras.overlayIds, ov.id),
                                                        })
                                                    }
                                                    className={`px-3 py-1.5 rounded-lg text-xs border transition-all max-w-xs truncate ${
                                                        active
                                                            ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)] border-[var(--color-accent)] font-bold'
                                                            : 'bg-[var(--color-bg-secondary)] text-[var(--color-text-secondary)] border-[var(--color-border)]'
                                                    }`}
                                                >
                                                    {ov.content || '(Pesan Kosong)'}
                                                </button>
                                            );
                                        })}
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                                        <div>
                                            <label className="text-[11px] font-bold text-[var(--color-text-secondary)] block mb-1">
                                                Posisi Text Overlay
                                            </label>
                                            <select
                                                value={activeExtras.overlayPosition}
                                                onChange={(e) =>
                                                    updateExtras({ overlayPosition: e.target.value as CornerPosition })
                                                }
                                                className="w-full px-3 py-2 rounded-lg bg-[var(--color-bg-secondary)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                            >
                                                {CORNER_OPTIONS.map((c) => (
                                                    <option key={c.id} value={c.id}>{c.label}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="text-[11px] font-bold text-[var(--color-text-secondary)] block mb-1">
                                                Posisi Kartu QR
                                            </label>
                                            <select
                                                value={activeExtras.qrPositionMode}
                                                onChange={(e) =>
                                                    updateExtras({ qrPositionMode: e.target.value as QrPositionMode })
                                                }
                                                className="w-full px-3 py-2 rounded-lg bg-[var(--color-bg-secondary)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                            >
                                                {QR_POS_OPTIONS.map((c) => (
                                                    <option key={c.id} value={c.id}>{c.label}</option>
                                                ))}
                                            </select>
                                        </div>
                                        {hudEditMode === 'fullscreen' && selectedGroup.showNextPrayerCard && (
                                            <div>
                                                <label className="text-[11px] font-bold text-[var(--color-text-secondary)] block mb-1">
                                                    Posisi Card Next Prayer
                                                </label>
                                                <select
                                                    value={selectedGroup.nextPrayerPosition || 'bottom-right'}
                                                    onChange={(e) =>
                                                        updateSelectedGroup((g) => ({
                                                            ...g,
                                                            nextPrayerPosition: e.target.value as CornerPosition,
                                                        }))
                                                    }
                                                    className="w-full px-3 py-2 rounded-lg bg-[var(--color-bg-secondary)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                                >
                                                    {CORNER_OPTIONS.map((c) => (
                                                        <option key={c.id} value={c.id}>{c.label}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default SlideshowGroupManager;
