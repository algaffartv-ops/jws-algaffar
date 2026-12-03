/**
 * Centralized Reusable HUD Content Library
 * Single source of truth for all HUD widgets displayed across
 * Main Standby Header/Layout, Fullscreen Group HUD Overlay, Tartil/Tarhim, Live, and ScreenSaver.
 */

export { default as Brand } from '../Header/Brand';
export { default as Tanggal } from '../Header/Tanggal';
export type { TanggalProps } from '../Header/Tanggal';
export { default as ClockHeader } from '../Header/ClockHeader';
export type { ClockHeaderProps } from '../Header/ClockHeader';
export { default as SmallClock } from '../Header/SmallClock';
export { default as NextPrayerCard } from '../Shared/NextPrayerCard';
export type { NextPrayerCardProps, NextPrayerCardVariant } from '../Shared/NextPrayerCard';
export { default as PrayerTimeCard, getPrayerIcon } from '../PrayerTimes/PrayerTimeCard';
export type { PrayerTimeItem, PrayerTimeCardProps } from '../PrayerTimes/PrayerTimeCard';
export { default as PrayerTimesList } from '../PrayerTimes/PrayerTimesList';
export { default as OneSlidePrayerTime } from '../PrayerTimes/OneSlidePrayerTime';
export type { OneSlidePrayerTimeProps } from '../PrayerTimes/OneSlidePrayerTime';
export { default as FloatingQrBadge } from '../Shared/FloatingQrBadge';
export type { FloatingQrBadgeProps } from '../Shared/FloatingQrBadge';
export { NeonQrFrame, BankDetailsCard } from '../Shared/NeonQrFrame';
export { default as OverlayText, OverlayPillBanner } from '../OverlayText/OverlayText';
export type { OverlayPillBannerProps } from '../OverlayText/OverlayText';
export { default as StateCountdownCard, formatCountdownMMSS } from '../Shared/StateCountdownCard';
export type { StateCountdownCardProps, StateCountdownPosition } from '../Shared/StateCountdownCard';
export { default as FlipCountdown, FlipDigitCard } from '../Shared/FlipCountdown';
export type { FlipCountdownProps, FlipDigitCardProps } from '../Shared/FlipCountdown';
export { default as FullscreenGroupHudOverlay } from '../Shared/FullscreenGroupHudOverlay';
