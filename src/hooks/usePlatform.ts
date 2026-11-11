/**
 * usePlatform — Detects the current runtime platform.
 * Uses navigator.userAgent to check for Android WebView.
 */
export function usePlatform() {
    const ua = navigator.userAgent || '';
    const isAndroid = /android/i.test(ua);
    const isTV = /googlebtv|googletv|smarttv|hbbtv|appletv|androidtv|dtv|firetv/i.test(ua);
    
    return {
        isAndroid,
        isTV,
        isDesktop: !isAndroid,
    };
}
