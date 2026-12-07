import {
    SlideshowGroup,
    StateHudConfigMap,
} from '../../../types/appState';

export interface UnifiedStateEntry {
    id: string;
    label: string;
    subtitle: string;
    /** Runtime state key for Area Slideshow (Layar Utama), if this state supports dual-view */
    areaKey?: string;
    /** Runtime state key for Fullscreen */
    fullscreenKey: string;
    /** Which rolling config bucket to bind to (for dual-view states) */
    rollingBucket?: 'standby' | 'idul_fitri' | 'idul_adha';
    /** Whether this state exposes Tambahan Konten HUD in Settings (default: true) */
    supportsHud?: boolean;
}

export const UNIFIED_SLIDESHOW_STATES: UnifiedStateEntry[] = [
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
        subtitle: "Tayangan saat Tartil Qur'an berlangsung",
        fullscreenKey: 'tartil',
        supportsHud: false,
    },
    {
        id: 'tarhim',
        label: 'Tarhim',
        subtitle: 'Tayangan saat Tarhim menjelang Adzan',
        fullscreenKey: 'tarhim',
        supportsHud: false,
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

export function syncLegacyGroupFields(
    stateKey: string,
    stateLabel: string,
    slideIds: string[],
    hudItems: StateHudConfigMap,
    overlayIds: string[],
    isFullscreenSurface: boolean,
    existing?: SlideshowGroup,
    supportsHud = true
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

    const areaHudItems: StateHudConfigMap = {
        ...hudItems,
        brand: { ...hudItems.brand, enabled: false },
        date_card: { ...hudItems.date_card, enabled: false },
        clock_card: { ...hudItems.clock_card, enabled: false },
        next_prayer: { ...hudItems.next_prayer, enabled: false },
        prayer_carousel: { ...hudItems.prayer_carousel, enabled: false },
        one_slide_prayer_time: { ...hudItems.one_slide_prayer_time, enabled: false },
    };

    const effectiveHudItems = !supportsHud
        ? undefined
        : isFullscreenSurface
          ? hudItems
          : areaHudItems;

    const targetStates = existing?.targetStates ?? (stateKey ? [stateKey] : []);

    return {
        id: existing?.id || `group_${stateKey || Date.now()}`,
        name: existing?.name || stateLabel,
        enabled: existing?.enabled ?? true,
        slideIds,
        targetStates,
        hudMode: isFullscreenSurface ? 'fullscreen' : 'area',
        hudItems: effectiveHudItems,
        overlayIds: supportsHud ? overlayIds : undefined,
        standbyExtras: supportsHud ? sharedExtras : undefined,
        fullscreenExtras: supportsHud && isFullscreenSurface ? sharedExtras : existing?.fullscreenExtras,
        showIdentitySimple: supportsHud && isFullscreenSurface ? hudItems.brand.enabled : false,
        showDateCard: supportsHud && isFullscreenSurface ? hudItems.date_card.enabled : false,
        showClockCard: supportsHud && isFullscreenSurface ? hudItems.clock_card.enabled : false,
        hudHeaderPosition: hudItems.clock_card.position === 'top-left' ? 'top-reversed' : 'top',
        showPrayerCarousel: supportsHud && isFullscreenSurface ? hudItems.prayer_carousel.enabled : false,
        showNextPrayerCard: supportsHud && isFullscreenSurface ? hudItems.next_prayer.enabled : false,
        nextPrayerPosition: hudItems.next_prayer.position,
    };
}

/**
 * Mengaitkan (memanggil) sebuah Group Slideshow ke stateKey tertentu di State Slideshow,
 * sekaligus melepas stateKey tersebut dari group lain agar 1 state hanya memanggil 1 group.
 */
export function assignGroupToState(
    groups: SlideshowGroup[],
    stateKey: string,
    selectedGroupId: string | null
): SlideshowGroup[] {
    return groups.map((group) => {
        const withoutState = group.targetStates.filter((k) => k !== stateKey);
        if (selectedGroupId && group.id === selectedGroupId) {
            return {
                ...group,
                enabled: true,
                targetStates: [...withoutState, stateKey],
            };
        }
        return {
            ...group,
            targetStates: withoutState,
        };
    });
}

/**
 * Mengatur daftar group (multi-pilih) yang dipanggil oleh stateKey.
 * `selectedGroupIds` kosong = Default (semua group sesuai surface).
 */
export function assignGroupsToState(
    groups: SlideshowGroup[],
    stateKey: string,
    selectedGroupIds: string[]
): SlideshowGroup[] {
    const selected = new Set(selectedGroupIds);
    return groups.map((group) => {
        const withoutState = group.targetStates.filter((k) => k !== stateKey);
        if (selected.has(group.id)) {
            return { ...group, enabled: true, targetStates: [...withoutState, stateKey] };
        }
        return { ...group, targetStates: withoutState };
    });
}
