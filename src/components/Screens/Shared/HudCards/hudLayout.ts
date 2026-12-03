import {
    CornerPosition,
    HudItemId,
    StateHudConfigMap,
} from '../../../../types/appState';

export const ANCHORED_HUD_IDS: HudItemId[] = [
    'brand',
    'date_card',
    'clock_card',
    'next_prayer',
    'qr_infaq',
    'qr_finance',
    'overlay_list',
    'one_slide_prayer_time',
];

export const ALL_HUD_POSITIONS: CornerPosition[] = [
    'top-left',
    'top-center',
    'top-right',
    'bottom-left',
    'bottom-center',
    'bottom-right',
];

export function getPositionAnchorClass(
    pos: CornerPosition,
    items: HudItemId[],
    hud: StateHudConfigMap,
    isCarouselTop: boolean,
    isCarouselBottom: boolean
): { className: string; isVertical: boolean } {
    const useVertical = items.some((id, idx) => idx > 0 && hud[id].shiftDirection === 'vertical');
    const isBottom = pos.startsWith('bottom');
    const isCenter = pos.endsWith('center');
    const isRight = pos.endsWith('right');

    const isOnlyOverlayBottom = isBottom && items.length === 1 && items[0] === 'overlay_list';
    const vOffset = isBottom
        ? (isOnlyOverlayBottom ? 'bottom-0' : (isCarouselBottom ? 'bottom-4' : 'bottom-6'))
        : (isCarouselTop ? 'top-4' : 'top-6');

    if (isCenter) {
        const layoutClass = useVertical
            ? `${isBottom ? 'flex-col-reverse' : 'flex-col'} items-center`
            : `flex-row justify-center ${isBottom ? 'items-end' : 'items-start'}`;
        return {
            className: `${vOffset} inset-x-6 ${layoutClass}`,
            isVertical: useVertical,
        };
    }

    const hOffset = isRight ? 'right-6' : 'left-6';
    if (useVertical) {
        const align = isRight ? 'items-end' : 'items-start';
        const dir = isBottom ? 'flex-col-reverse' : 'flex-col';
        return {
            className: `${vOffset} ${hOffset} max-w-[calc(100%-3rem)] ${dir} ${align}`,
            isVertical: true,
        };
    }

    // Default horizontal shift: Priority 1 stays pinned to the exact corner edge,
    // lower-priority HUDs shift inward (left corners -> shift right, right corners -> shift left)
    const align = isBottom ? 'items-end' : 'items-start';
    const dir = isRight ? 'flex-row-reverse' : 'flex-row';
    return {
        className: `${vOffset} ${hOffset} max-w-[calc(100%-3rem)] ${dir} ${align}`,
        isVertical: false,
    };
}
