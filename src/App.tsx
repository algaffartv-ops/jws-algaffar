import { useState, useEffect, useCallback, memo } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import {
    Header,
    MainContent,
    FullScreen,
    ScreenSaver,
    OverlayText,
} from './components/Screens';
import { FULLSCREEN_STATES } from './components/Screens/FullScreen';
import AudioPlayer from './components/Audio/AudioPlayer';
import SwitchController from './components/SwitchController';
import { useTheme } from './contexts/ThemeContext';
import { usePrayerTimeData } from './contexts/PrayerTimeContext';
import { useLayout } from './contexts/LayoutContext';
import { useSettings, useRuntimeState } from './contexts/AppStateContext';
import { useAuth } from './contexts/AuthContext';
import './index.css';
import ResponsiveScaler from './components/ResponsiveScaler';

import { useSirine } from './hooks/useSirine';
import { useRemoteControl } from './hooks/useRemoteControl';
import { useGlobalShortcuts } from './hooks/useGlobalShortcuts';
import { useWakeLock } from './hooks/useWakeLock';
import { useAutoThemeLayout } from './hooks/useAutoThemeLayout';
import CursorHider from './components/Utils/CursorHider';
import SplashScreen from './components/Utils/SplashScreen';
import AmbientAurora from './components/Utils/AmbientAurora';
import { ToastProvider } from './contexts/ToastContext';
import { usePlatform } from './hooks/usePlatform';
import { ModalHost } from './components/ModalHost';
import { ONBOARDING_STORAGE_KEY } from './components/Settings/Onboarding/constants';

const JwsTv = memo(() => {
    const { currentTheme, isAutoTheme, setRandomTheme, setCurrentTheme, setIsAutoTheme } = useTheme();
    const {
        prayerItems,
        dateString,
        prayerSettings,
        prayerCorrections,
        setPrayerSettings,
        setPrayerCorrections,
    } = usePrayerTimeData();

    const { currentLayout, isAutoLayout, setRandomLayout, setCurrentLayout, setIsAutoLayout } = useLayout();
    const { settings, setSettings } = useSettings();
    const { currentState, audioPlaying, forceState, resetToStandby } = useRuntimeState();
    const { isAuthenticated } = useAuth();
    const { isAndroid } = usePlatform();

    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isLoginOpen, setIsLoginOpen] = useState(false);
    const [isDebugOpen, setIsDebugOpen] = useState(false);
    const [isRemoteOpen, setIsRemoteOpen] = useState(false);
    const [isQuickAccessOpen, setIsQuickAccessOpen] = useState(false);
    const [loginTarget, setLoginTarget] = useState<'settings' | 'quickAccess'>('settings');
    const [isOnboardingOpen, setIsOnboardingOpen] = useState(() => {
        try {
            return !localStorage.getItem(ONBOARDING_STORAGE_KEY);
        } catch {
            return false;
        }
    });
    const [isSplashFinished, setIsSplashFinished] = useState(false);
    const [isSplashExiting, setIsSplashExiting] = useState(false);

    useSirine();
    useWakeLock();
    useAutoThemeLayout({
        isAutoTheme,
        isAutoLayout,
        prayerItems,
        setRandomTheme,
        setRandomLayout,
    });

    const handleOpenSettings = useCallback(() => {
        if (isAuthenticated) {
            setIsSettingsOpen(true);
        } else {
            setLoginTarget('settings');
            setIsLoginOpen(true);
        }
    }, [isAuthenticated]);

    const handleOpenQuickAccess = useCallback(() => {
        if (isQuickAccessOpen) {
            setIsQuickAccessOpen(false);
            return;
        }
        if (isAuthenticated) {
            setIsQuickAccessOpen(true);
        } else {
            setLoginTarget('quickAccess');
            setIsLoginOpen(true);
        }
    }, [isAuthenticated, isQuickAccessOpen]);

    const handleCloseModals = useCallback(() => {
        setIsSettingsOpen(false);
        setIsLoginOpen(false);
        setIsDebugOpen(false);
        setIsRemoteOpen(false);
        setIsQuickAccessOpen(false);
        setIsOnboardingOpen(false);
    }, []);

    const handleToggleDebug = useCallback(() => {
        setIsDebugOpen((prev) => !prev);
    }, []);

    const handleOpenDebug = useCallback(() => {
        setIsDebugOpen(true);
    }, []);

    const isAnyModalOpen =
        isSettingsOpen || isDebugOpen || isLoginOpen || isRemoteOpen || isQuickAccessOpen || isOnboardingOpen;

    useGlobalShortcuts({
        isAnyModalOpen,
        onOpenSettings: handleOpenSettings,
        onOpenQuickAccess: handleOpenQuickAccess,
        onToggleDebug: handleToggleDebug,
        onOpenDebug: handleOpenDebug,
        onCloseModals: handleCloseModals,
    });

    useRemoteControl({
        currentState,
        audioPlaying,
        currentTheme,
        isAutoTheme,
        setIsAutoTheme,
        setCurrentTheme,
        currentLayout,
        isAutoLayout,
        setIsAutoLayout,
        setCurrentLayout,
        prayerSettings,
        prayerCorrections,
        setPrayerSettings,
        setPrayerCorrections,
        settings,
        setSettings,
        forceState,
        resetToStandby,
        setRandomTheme,
        setRandomLayout,
        onOpenSettings: handleOpenSettings,
        onCloseModals: handleCloseModals,
    });

    const handleSplashFinish = useCallback(() => setIsSplashFinished(true), []);
    const handleSplashStartExit = useCallback(() => setIsSplashExiting(true), []);

    useEffect(() => {
        const isPerformance = settings.performanceMode !== false || isAndroid;
        if (isPerformance) {
            document.body.classList.add('performance-mode');
        } else {
            document.body.classList.remove('performance-mode');
        }
    }, [settings.performanceMode, isAndroid]);

    useEffect(() => {
        const checkFullscreen = async () => {
            try {
                const win = getCurrentWindow();
                const isFullscreen = await win.isFullscreen();
                if (!isFullscreen && (import.meta as unknown as { env: { PROD?: boolean } }).env.PROD) {
                    await win.setFullscreen(true);
                }
            } catch {
                // Fullscreen check skipped outside Tauri window context
            }
        };
        checkFullscreen();
    }, []);

    const isVertical = currentLayout === 'vertical-left' || currentLayout === 'vertical-right';
    const isFullScreenCovered = FULLSCREEN_STATES.includes(currentState as any) || currentState === 'screensaver';
    const currentYear = new Date(dateString).getFullYear() || new Date().getFullYear();

    return (
        <>
            {!isSplashFinished && (
                <SplashScreen onFinish={handleSplashFinish} onStartExit={handleSplashStartExit} />
            )}
            <div
                className="w-full h-full"
                style={{
                    visibility: isSplashExiting || isSplashFinished ? 'visible' : 'hidden',
                }}
            >
                <ResponsiveScaler mode={settings.scaleMode || 'stretch'}>
                    <CursorHider timeout={3000} />
                    <div
                        className="w-full h-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] flex flex-col px-4 pb-0 pt-0 overflow-hidden transition-colors duration-500"
                        data-theme={currentTheme}
                    >
                        {!isFullScreenCovered && currentState === 'standby' && <AmbientAurora />}
                        <AudioPlayer visible={false} />
                        <SwitchController />

                        {currentYear < 2025 && (
                            <div className="w-full bg-amber-500/90 text-black font-bold text-xs py-1 px-4 text-center z-50 rounded-b-lg shadow-md">
                                ⚠️ PERINGATAN JAM SISTEM: Tahun perangkat terbaca {currentYear} (Baterai CMOS/RTC mungkin lemah atau belum sinkron NTP). Harap atur jam perangkat agar jadwal sholat akurat.
                            </div>
                        )}

                        {!isFullScreenCovered && (
                            <>
                                <div className="h-[180px] shrink-0 w-full relative z-30">
                                    <Header
                                        onOpenSettings={handleOpenSettings}
                                        onOpenQuickAccess={handleOpenQuickAccess}
                                    />
                                </div>

                                <div className="flex-1 min-h-0 w-full overflow-hidden">
                                    <MainContent />
                                </div>
                                {isVertical && (
                                    <div className="mt-2 text-fluid-xs">
                                        <OverlayText variant="footer" />
                                    </div>
                                )}
                            </>
                        )}

                        <FullScreen
                            onOpenSettings={handleOpenSettings}
                            onOpenQuickAccess={handleOpenQuickAccess}
                        />
                        {currentState === 'screensaver' && <ScreenSaver onOpenSettings={handleOpenSettings} />}

                        <ModalHost
                            isLoginOpen={isLoginOpen}
                            onCloseLogin={() => setIsLoginOpen(false)}
                            onLoginSuccess={() => {
                                setIsLoginOpen(false);
                                if (loginTarget === 'quickAccess') {
                                    setIsQuickAccessOpen(true);
                                } else {
                                    setIsSettingsOpen(true);
                                }
                            }}
                            isSettingsOpen={isSettingsOpen}
                            onCloseSettings={() => setIsSettingsOpen(false)}
                            isDebugOpen={isDebugOpen}
                            onCloseDebug={() => setIsDebugOpen(false)}
                            onOpenDebug={handleOpenDebug}
                            isQuickAccessOpen={isQuickAccessOpen}
                            onCloseQuickAccess={() => setIsQuickAccessOpen(false)}
                            onOpenSettings={handleOpenSettings}
                            isOnboardingOpen={isOnboardingOpen}
                            isSplashFinished={isSplashFinished}
                            onCloseOnboarding={() => setIsOnboardingOpen(false)}
                            isRemoteOpen={isRemoteOpen}
                            onCloseRemote={() => setIsRemoteOpen(false)}
                            currentState={currentState}
                            currentTheme={currentTheme}
                            onSelectTheme={setCurrentTheme}
                            onRandomTheme={setRandomTheme}
                            currentLayout={currentLayout}
                            onSelectLayout={setCurrentLayout}
                            onRandomLayout={setRandomLayout}
                            prayerSettings={prayerSettings}
                            prayerCorrections={prayerCorrections}
                            onPrayerSettingsChange={setPrayerSettings}
                            onPrayerCorrectionsChange={setPrayerCorrections}
                            onForceState={forceState}
                            onResetStandby={resetToStandby}
                        />
                    </div>
                </ResponsiveScaler>
            </div>
        </>
    );
});

JwsTv.displayName = 'JwsTv';

const App = () => (
    <ToastProvider>
        <JwsTv />
    </ToastProvider>
);

export default App;
