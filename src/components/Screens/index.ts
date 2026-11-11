// Screens components barrel export
// Re-export all screen components for easy access

export * from './Header';
export { default as SmallClock } from './Header/SmallClock';
export * from './Main';
export * from './PrayerTimes';
export * from './OverlayText';

// FullScreen has default export
export { default as FullScreen } from './FullScreen';
export { ScreenSaver } from './FullScreen/exports';
