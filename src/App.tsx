import { useState, useEffect, useCallback, lazy, Suspense, memo, useRef } from 'react';
import { format } from 'date-fns';
import { getCurrentWindow } from '@tauri-apps/api/window';
import {
  Header,
  MainContent,
  FullScreen,
  ScreenSaver,
  OverlayText
} from './components/Screens';
import { FULLSCREEN_STATES } from './components/Screens/FullScreen';
import LoginScreen from './components/Auth/LoginScreen';
import AudioPlayer from './components/Audio/AudioPlayer';
import SwitchController from './components/SwitchController';
import { useTheme } from './contexts/ThemeContext';
import { moveFocus } from './utils/spatialNavigation';
import { usePrayerTimeData } from './contexts/PrayerTimeContext';
import { useLayout } from './contexts/LayoutContext';
import { useSettings, useRuntimeState } from './contexts/AppStateContext';
import { useAuth } from './contexts/AuthContext';
import "./index.css"
import ResponsiveScaler from './components/ResponsiveScaler';

import { useSirine } from './hooks/useSirine';
import { useRemoteControl } from './hooks/useRemoteControl';
import CursorHider from './components/Utils/CursorHider';
import SplashScreen from './components/Utils/SplashScreen';
import AmbientAurora from './components/Utils/AmbientAurora';
import { ToastProvider } from './contexts/ToastContext';
import { usePlatform } from './hooks/usePlatform';

const ARROW_KEY_TO_DIRECTION: Record<string, 'up' | 'down' | 'left' | 'right'> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

// Lazy loaded components for optimization
const SettingsModal = lazy(() => import('./components/Settings/SettingsModal'));
const DebugMenu = lazy(() => import('./components/Debug/DebugMenu'));
const RemoteDashboard = lazy(() => import('./components/Remote/RemoteDashboard'));
const QuickAccessHub = lazy(() => import('./components/Screens/QuickAccessHub'));
const FirstRunOnboardingWizard = lazy(() => import('./components/Settings/FirstRunOnboardingWizard'));
import { ONBOARDING_STORAGE_KEY } from './components/Settings/FirstRunOnboardingWizard';

const JwsTv = memo(() => {
  const { currentTheme, isAutoTheme, setRandomTheme, setCurrentTheme, setIsAutoTheme } = useTheme();
  // Static Data (does not re-render every second)
  const { prayerItems, dateString, prayerSettings, prayerCorrections, setPrayerSettings, setPrayerCorrections } = usePrayerTimeData();
  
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
  
  const lastTriggeredPrayerRef = useRef<string | null>(null);
  const lastTriggeredHourRef = useRef<number | null>(null);

  useSirine();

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

  const handleSplashFinish = useCallback(() => {
    setIsSplashFinished(true);
  }, []);

  const handleSplashStartExit = useCallback(() => {
    setIsSplashExiting(true);
  }, []);

  const keySequenceRef = useRef<string[]>([]);
  const sequenceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prioritize Ctrl combinations
      if (e.ctrlKey) {
        if (e.key.toLowerCase() === 't') {
          e.preventDefault();
          e.stopPropagation();
          handleOpenSettings();
          return;
        }
        if (e.key.toLowerCase() === 'g') {
          e.preventDefault();
          e.stopPropagation();
          getCurrentWindow().minimize();
          return;
        }
        if (e.key.toLowerCase() === 'd') {
          e.preventDefault();
          e.stopPropagation();
          setIsDebugOpen((prev: boolean) => !prev);
          return;
        }
        if (e.key.toLowerCase() === 'm') {
          e.preventDefault();
          e.stopPropagation();
          handleOpenQuickAccess();
          return;
        }
      }

      if (e.key === 'F2') {
        e.preventDefault();
        e.stopPropagation();
        handleOpenQuickAccess();
        return;
      }

      const isAnyModalOpen = isSettingsOpen || isDebugOpen || isLoginOpen || isRemoteOpen || isQuickAccessOpen || isOnboardingOpen;

      // Handle Remote Key Sequences (Up=ArrowUp, Down=ArrowDown, etc.) when on main display
      const isArrowOrEnter = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.key);
      if (isArrowOrEnter && !isAnyModalOpen) {
        const next = [...keySequenceRef.current, e.key].slice(-5);
        keySequenceRef.current = next;
        
        // Pattern 1: Up, Up, Down, Down, Enter -> Settings
        if (next.join(',') === 'ArrowUp,ArrowUp,ArrowDown,ArrowDown,Enter') {
          handleOpenSettings();
          keySequenceRef.current = [];
          e.preventDefault();
          return;
        }
        // Pattern 2: Left, Right, Left, Right, Enter -> Debug
        else if (next.join(',') === 'ArrowLeft,ArrowRight,ArrowLeft,ArrowRight,Enter') {
          setIsDebugOpen(true);
          keySequenceRef.current = [];
          e.preventDefault();
          return;
        }

        // Reset sequence after 2 seconds of inactivity
        if (sequenceTimeoutRef.current) clearTimeout(sequenceTimeoutRef.current);
        sequenceTimeoutRef.current = setTimeout(() => {
          keySequenceRef.current = [];
        }, 2000);

        // DO NOT move focus when no modal is open (keeps main display clean & uncluttered)
        return;
      }

      // If a modal component has already handled the event, do not interfere
      if (e.defaultPrevented) return;

      const target = e.target as HTMLElement;
      const isInput = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || (target as any)?.isContentEditable;

      // Spatial navigation fallback for open modals (e.g. DebugMenu, RemoteDashboard)
      if (isAnyModalOpen) {
        const direction = ARROW_KEY_TO_DIRECTION[e.key];
        if (direction) {
          if (!isInput || direction === 'up' || direction === 'down') {
            moveFocus(direction);
            e.preventDefault();
          }
        }
      }

      if (e.key === 'Escape' || e.key === 'Backspace') {
        // If typing in an input and pressing Backspace, allow normal text deletion
        if (isInput && e.key === 'Backspace') {
          return;
        }

        // Only close if we are in a modal and not currently editing text
        if (isAnyModalOpen) {
          handleCloseModals();
          e.preventDefault();
        }
      }
      
      if (!isInput && !isAnyModalOpen && e.key.toLowerCase() === 'm') {
        handleOpenSettings();
      }
    };

    // Use bubble phase (false) so child components/modals can handle navigation first
    window.addEventListener('keydown', handleKeyDown, false);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, false);
      if (sequenceTimeoutRef.current) clearTimeout(sequenceTimeoutRef.current);
    };
  }, [handleOpenSettings, handleOpenQuickAccess, handleCloseModals, isSettingsOpen, isDebugOpen, isLoginOpen, isRemoteOpen, isQuickAccessOpen, isOnboardingOpen]);

  useEffect(() => {
    // Enable performance mode by default (or when explicitly enabled in settings, or on Android)
    const isPerformance = settings.performanceMode !== false || isAndroid;
    if (isPerformance) {
      document.body.classList.add('performance-mode');
    } else {
      document.body.classList.remove('performance-mode');
    }
  }, [settings.performanceMode, isAndroid]);

  useEffect(() => {
    const checkFullscreen = async () => {
      const win = getCurrentWindow();
      const isFullscreen = await win.isFullscreen();
      if (!isFullscreen && (import.meta as any).env.PROD) {
        await win.setFullscreen(true);
      }
    };
    checkFullscreen();
  }, []);

  // Keep screen on 24/7 via Web WakeLock API (paired with native FLAG_KEEP_SCREEN_ON)
  useEffect(() => {
    let wakeLockSentinel: any = null;
    const requestWakeLock = async () => {
      try {
        if ('wakeLock' in navigator && (navigator as any).wakeLock) {
          wakeLockSentinel = await (navigator as any).wakeLock.request('screen');
        }
      } catch {
        // Ignore if unsupported
      }
    };

    requestWakeLock();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        requestWakeLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (wakeLockSentinel) {
        wakeLockSentinel.release().catch(() => {});
      }
    };
  }, []);

  // Auto-theme and Auto-layout check (runs every 15s only when enabled, zero re-renders)
  useEffect(() => {
    if (!isAutoTheme && !isAutoLayout) return;

    const checkAutoTriggers = () => {
      const current = new Date();
      if (isAutoTheme) {
        const currentHHmm = format(current, 'HH:mm');
        const matchingPrayer = prayerItems.find((p: any) => format(p.time, 'HH:mm') === currentHHmm);

        if (matchingPrayer && lastTriggeredPrayerRef.current !== matchingPrayer.id) {
          setRandomTheme();
          lastTriggeredPrayerRef.current = matchingPrayer.id;
        }
        if (!matchingPrayer) lastTriggeredPrayerRef.current = null;
      }

      if (isAutoLayout) {
        const hour = current.getHours();
        const minute = current.getMinutes();

        if (hour % 4 === 0 && minute === 0 && lastTriggeredHourRef.current !== hour) {
          setRandomLayout();
          lastTriggeredHourRef.current = hour;
        }
        if (minute !== 0) lastTriggeredHourRef.current = null;
      }
    };

    checkAutoTriggers();
    const timer = setInterval(checkAutoTriggers, 15000);
    return () => clearInterval(timer);
  }, [isAutoTheme, isAutoLayout, prayerItems, setRandomTheme, setRandomLayout]);

  const isVertical = currentLayout === 'vertical-left' || currentLayout === 'vertical-right';
  const isFullScreenCovered = FULLSCREEN_STATES.includes(currentState as any) || currentState === 'screensaver';
  const currentYear = new Date(dateString).getFullYear() || new Date().getFullYear();

  return (
    <>
      {!isSplashFinished && (
        <SplashScreen
          onFinish={handleSplashFinish}
          onStartExit={handleSplashStartExit}
        />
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

          <FullScreen onOpenSettings={handleOpenSettings} />
          {currentState === 'screensaver' && <ScreenSaver onOpenSettings={handleOpenSettings} />}

          {isLoginOpen && (
            <LoginScreen
              isOpen={isLoginOpen}
              onClose={() => setIsLoginOpen(false)}
              onSuccess={() => {
                setIsLoginOpen(false);
                if (loginTarget === 'quickAccess') {
                  setIsQuickAccessOpen(true);
                } else {
                  setIsSettingsOpen(true);
                }
              }}
            />
          )}

          <Suspense fallback={null}>
            {isSettingsOpen && (
              <SettingsModal
                isOpen={isSettingsOpen}
                onClose={() => setIsSettingsOpen(false)}
                currentTheme={currentTheme}
                onSelectTheme={setCurrentTheme}
                currentLayout={currentLayout}
                onSelectLayout={setCurrentLayout}
                prayerSettings={prayerSettings}
                prayerCorrections={prayerCorrections}
                onPrayerSettingsChange={setPrayerSettings}
                onPrayerCorrectionsChange={setPrayerCorrections}
              />
            )}
            {isDebugOpen && (
              <DebugMenu
                isOpen={isDebugOpen}
                onClose={() => setIsDebugOpen(false)}
              />
            )}
            {isQuickAccessOpen && (
              <QuickAccessHub
                isOpen={isQuickAccessOpen}
                onClose={() => setIsQuickAccessOpen(false)}
                currentState={currentState}
                currentTheme={currentTheme}
                currentLayout={currentLayout}
                onOpenSettings={handleOpenSettings}
                onOpenDebug={() => setIsDebugOpen(true)}
                onRandomTheme={setRandomTheme}
                onRandomLayout={setRandomLayout}
                onForceState={forceState}
                onResetStandby={resetToStandby}
              />
            )}
            {isOnboardingOpen && isSplashFinished && (
              <FirstRunOnboardingWizard
                isOpen={isOnboardingOpen}
                onClose={() => setIsOnboardingOpen(false)}
                prayerSettings={prayerSettings}
                onPrayerSettingsChange={setPrayerSettings}
                currentTheme={currentTheme}
                onSelectTheme={setCurrentTheme}
                currentLayout={currentLayout}
                onSelectLayout={setCurrentLayout}
              />
            )}
            {isRemoteOpen && (
              <div className="fixed inset-0 z-[10001] bg-black/80 backdrop-blur-md p-4 flex flex-col items-center justify-center">
                <div className="w-full max-w-lg h-[90%] bg-[#0a0a0c] rounded-[3rem] border border-white/10 overflow-hidden relative shadow-2xl">
                  <div className="h-full overflow-y-auto custom-scrollbar">
                     <RemoteDashboard />
                  </div>
                  <button 
                    onClick={() => setIsRemoteOpen(false)}
                    className="absolute top-6 right-6 p-3 bg-white/5 hover:bg-red-500/20 rounded-full border border-white/10 text-white transition-colors"
                  >
                     TUTUP
                  </button>
                </div>
              </div>
            )}
          </Suspense>
        </div>
      </ResponsiveScaler>
    </div>
    </>
  );
});

JwsTv.displayName = 'JwsTv';

const App = () => {
  return (
    <ToastProvider>
      <JwsTv />
    </ToastProvider>
  );
};

export default App;
