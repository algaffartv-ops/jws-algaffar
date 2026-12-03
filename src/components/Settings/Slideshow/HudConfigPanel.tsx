import { useMemo } from 'react';
import {
    ArrowUpDown,
    Building2,
    Calendar,
    Clock,
    Eye,
    EyeOff,
    Layers,
    LayoutList,
    MoveHorizontal,
    MoveVertical,
    QrCode,
    Sparkles,
    Type,
    Wallet,
} from 'lucide-react';
import {
    AREA_HUD_ITEM_IDS,
    CornerPosition,
    HUD_ITEM_META,
    HudItemConfig,
    HudItemId,
    HudShiftDirection,
    OverlayTextItem,
    StateHudConfigMap,
} from '../../../types/appState';

const CORNER_OPTIONS: Array<{ id: CornerPosition; label: string }> = [
    { id: 'top-left', label: 'Kiri Atas' },
    { id: 'top-center', label: 'Tengah Atas' },
    { id: 'top-right', label: 'Kanan Atas' },
    { id: 'bottom-left', label: 'Kiri Bawah' },
    { id: 'bottom-center', label: 'Tengah Bawah' },
    { id: 'bottom-right', label: 'Kanan Bawah' },
];

const CAROUSEL_POS_OPTIONS: Array<{ id: CornerPosition; label: string }> = [
    { id: 'bottom-center', label: 'Tengah Bawah (Horizontal)' },
    { id: 'top-center', label: 'Tengah Atas (Horizontal)' },
];

const HUD_ICONS: Record<HudItemId, typeof Building2> = {
    brand: Building2,
    date_card: Calendar,
    clock_card: Clock,
    next_prayer: Sparkles,
    prayer_carousel: LayoutList,
    one_slide_prayer_time: Layers,
    qr_infaq: QrCode,
    qr_finance: Wallet,
    overlay_list: Type,
};

interface HudConfigPanelProps {
    stateLabel: string;
    isDualView: boolean;
    isFullscreenSurface?: boolean;
    currentHudItems: StateHudConfigMap;
    overlayItems: OverlayTextItem[];
    currentOverlayIds: string[];
    onUpdateHudItem: (hudId: HudItemId, patch: Partial<HudItemConfig>) => void;
    onToggleOverlayId: (overlayId: string) => void;
}

export const HudConfigPanel = ({
    stateLabel,
    isDualView,
    isFullscreenSurface = true,
    currentHudItems,
    overlayItems,
    currentOverlayIds,
    onUpdateHudItem,
    onToggleOverlayId,
}: HudConfigPanelProps) => {
    const visibleHudMeta = useMemo(
        () =>
            isFullscreenSurface
                ? HUD_ITEM_META
                : HUD_ITEM_META.filter((meta) => AREA_HUD_ITEM_IDS.has(meta.id)),
        [isFullscreenSurface]
    );

    // Detect position sharing between enabled non-strip HUDs across 6 anchor positions
    const cornerOccupancy = useMemo(() => {
        const map: Record<CornerPosition, Array<{ id: HudItemId; label: string; priority: number }>> = {
            'top-left': [],
            'top-center': [],
            'top-right': [],
            'bottom-left': [],
            'bottom-center': [],
            'bottom-right': [],
        };
        for (const meta of visibleHudMeta) {
            if (meta.isFullWidthStrip) continue;
            const cfg = currentHudItems[meta.id];
            if (!cfg?.enabled) continue;
            if (map[cfg.position]) {
                map[cfg.position].push({
                    id: meta.id,
                    label: meta.label,
                    priority: cfg.priority,
                });
            }
        }
        for (const pos of Object.keys(map) as CornerPosition[]) {
            map[pos].sort((a, b) => a.priority - b.priority);
        }
        return map;
    }, [currentHudItems, visibleHudMeta]);

    return (
        <div
            className="p-5 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] space-y-4"
            data-testid="hud-settings-card"
        >
            <div>
                <h5 className="text-sm font-black text-[var(--color-text-primary)]">
                    2. Tambahan Konten HUD ({stateLabel}
                    {isDualView ? (isFullscreenSurface ? ' — Fullscreen' : ' — Layar Utama (Area Slide)') : ''})
                </h5>
                <p className="text-[11px] text-[var(--color-text-secondary)] mt-0.5">
                    Atur masing-masing HUD: tampil/sembunyi, posisi 6 area (Kiri/Tengah/Kanan Atas &amp; Bawah), dan prioritas posisi (<strong>P1</strong> tertinggi tetap di posisi utama; HUD prioritas lebih rendah pada posisi yang sama otomatis digeser ke samping/atas/bawah).
                </p>
                <div className="mt-2.5 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200 leading-relaxed">
                    {isFullscreenSurface ? (
                        <>
                            <strong>Aturan Wajib Otomatis:</strong> (1) Saat slide <strong>Jam Analog</strong> tampil, <strong>Jam Digital</strong> otomatis disembunyikan. (2) Saat slide <strong>QR Infaq / QR Keuangan</strong> tayang, <strong>Card QR Infaq &amp; Keuangan</strong> otomatis disembunyikan.
                        </>
                    ) : (
                        <>
                            <strong>Konten HUD Layar Utama:</strong> Hanya menampilkan <strong>QR Infaq</strong>, <strong>QR Keuangan</strong>, dan <strong>List Overlay</strong> di atas Area Slide. Saat slide QR/Keuangan tayang, kartu QR otomatis disembunyikan.
                        </>
                    )}
                </div>
            </div>

            <div className="space-y-3">
                {visibleHudMeta.map((meta) => {
                    const Icon = HUD_ICONS[meta.id];
                    const cfg = currentHudItems[meta.id];
                    const posOptions = meta.isFullWidthStrip ? CAROUSEL_POS_OPTIONS : CORNER_OPTIONS;
                    const peersInSameCorner =
                        !meta.isFullWidthStrip && cfg.enabled
                            ? cornerOccupancy[cfg.position] || []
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
                                    onClick={() => onUpdateHudItem(meta.id, { enabled: !cfg.enabled })}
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
                                            {posOptions.map((pos) => {
                                                const isSelected = meta.isFullWidthStrip
                                                    ? pos.id.startsWith('top')
                                                        ? cfg.position.startsWith('top')
                                                        : cfg.position.startsWith('bottom')
                                                    : cfg.position === pos.id;
                                                return (
                                                    <button
                                                        key={pos.id}
                                                        type="button"
                                                        data-active={isSelected ? 'true' : undefined}
                                                        onClick={() => onUpdateHudItem(meta.id, { position: pos.id })}
                                                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                                                            isSelected
                                                                ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)] border-[var(--color-accent)]'
                                                                : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                                                        }`}
                                                    >
                                                        {pos.label}
                                                    </button>
                                                );
                                            })}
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
                                                        onUpdateHudItem(meta.id, {
                                                            priority: parseInt(e.target.value, 10) || 1,
                                                        })
                                                    }
                                                    className="px-2.5 py-1 rounded-lg bg-[var(--color-bg-secondary)] border border-[var(--color-border)] text-xs font-black text-amber-400 outline-none"
                                                >
                                                    {[1, 2, 3, 4, 5, 6, 7, 8].map((p) => (
                                                        <option key={p} value={p}>
                                                            Prioritas {p}
                                                            {p === 1 ? ' (Tertinggi)' : ''}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div className="flex items-center gap-1.5">
                                                <span className="text-[11px] font-bold text-[var(--color-text-secondary)]">
                                                    Jika Bentrok:
                                                </span>
                                                {(
                                                    [
                                                        { id: 'horizontal', label: 'Geser Samping', icon: MoveHorizontal },
                                                        { id: 'vertical', label: 'Geser Atas/Bawah', icon: MoveVertical },
                                                    ] as Array<{ id: HudShiftDirection; label: string; icon: typeof MoveHorizontal }>
                                                ).map((dir) => {
                                                    const DirIcon = dir.icon;
                                                    const activeDir = (cfg.shiftDirection || 'horizontal') === dir.id;
                                                    return (
                                                        <button
                                                            key={dir.id}
                                                            type="button"
                                                            onClick={() => onUpdateHudItem(meta.id, { shiftDirection: dir.id })}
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
                                            Posisi ini berbagi dengan {peersInSameCorner.length} HUD → urutan{' '}
                                            <strong>#{rankInCorner}</strong>{' '}
                                            {rankInCorner === 1
                                                ? '(utama, tetap di posisi utama)'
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
                                                                onClick={() => onToggleOverlayId(item.id)}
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
    );
};
