import React, { lazy, Suspense } from 'react';
import LoginScreen from './Auth/LoginScreen';
import { ModalShell } from './ui';
import { AppState, PrayerId } from '../types/appState';
import { LayoutPosition } from '../types/layout';
import { PrayerSettings, PrayerCorrections } from '../types/prayerSettings';

const SettingsModal = lazy(() => import('./Settings/SettingsModal'));
const DebugMenu = lazy(() => import('./Debug/DebugMenu'));
const RemoteDashboard = lazy(() => import('./Remote/RemoteDashboard'));
const QuickAccessHub = lazy(() => import('./Screens/QuickAccessHub'));
const FirstRunOnboardingWizard = lazy(() => import('./Settings/FirstRunOnboardingWizard'));

export interface ModalHostProps {
    isLoginOpen: boolean;
    onCloseLogin: () => void;
    onLoginSuccess: () => void;
    isSettingsOpen: boolean;
    onCloseSettings: () => void;
    isDebugOpen: boolean;
    onCloseDebug: () => void;
    onOpenDebug: () => void;
    isQuickAccessOpen: boolean;
    onCloseQuickAccess: () => void;
    onOpenSettings: () => void;
    isOnboardingOpen: boolean;
    isSplashFinished: boolean;
    onCloseOnboarding: () => void;
    isRemoteOpen: boolean;
    onCloseRemote: () => void;
    currentState: AppState;
    currentTheme: string;
    onSelectTheme: (themeId: string) => void;
    onRandomTheme: () => void;
    currentLayout: LayoutPosition;
    onSelectLayout: (layout: LayoutPosition) => void;
    onRandomLayout: () => void;
    prayerSettings: PrayerSettings;
    prayerCorrections: PrayerCorrections;
    onPrayerSettingsChange: (settings: PrayerSettings) => void;
    onPrayerCorrectionsChange: (corrections: PrayerCorrections) => void;
    onForceState: (state: AppState, prayer?: PrayerId, videoId?: string) => void;
    onResetStandby: () => void;
}

/**
 * Centralized lazy modal host for Login, Settings, Debug, QuickAccessHub, Onboarding, and RemoteDashboard.
 */
export const ModalHost: React.FC<ModalHostProps> = ({
    isLoginOpen,
    onCloseLogin,
    onLoginSuccess,
    isSettingsOpen,
    onCloseSettings,
    isDebugOpen,
    onCloseDebug,
    onOpenDebug,
    isQuickAccessOpen,
    onCloseQuickAccess,
    onOpenSettings,
    isOnboardingOpen,
    isSplashFinished,
    onCloseOnboarding,
    isRemoteOpen,
    onCloseRemote,
    currentState,
    currentTheme,
    onSelectTheme,
    onRandomTheme,
    currentLayout,
    onSelectLayout,
    onRandomLayout,
    prayerSettings,
    prayerCorrections,
    onPrayerSettingsChange,
    onPrayerCorrectionsChange,
    onForceState,
    onResetStandby,
}) => (
    <>
        {isLoginOpen && (
            <LoginScreen
                isOpen={isLoginOpen}
                onClose={onCloseLogin}
                onSuccess={onLoginSuccess}
            />
        )}

        <Suspense fallback={null}>
            {isSettingsOpen && (
                <SettingsModal
                    isOpen={isSettingsOpen}
                    onClose={onCloseSettings}
                    currentTheme={currentTheme}
                    onSelectTheme={onSelectTheme}
                    currentLayout={currentLayout}
                    onSelectLayout={onSelectLayout}
                    prayerSettings={prayerSettings}
                    prayerCorrections={prayerCorrections}
                    onPrayerSettingsChange={onPrayerSettingsChange}
                    onPrayerCorrectionsChange={onPrayerCorrectionsChange}
                />
            )}
            {isDebugOpen && <DebugMenu isOpen={isDebugOpen} onClose={onCloseDebug} />}
            {isQuickAccessOpen && (
                <QuickAccessHub
                    isOpen={isQuickAccessOpen}
                    onClose={onCloseQuickAccess}
                    currentState={currentState}
                    currentTheme={currentTheme}
                    currentLayout={currentLayout}
                    onOpenSettings={onOpenSettings}
                    onOpenDebug={onOpenDebug}
                    onRandomTheme={onRandomTheme}
                    onRandomLayout={onRandomLayout}
                    onForceState={onForceState}
                    onResetStandby={onResetStandby}
                />
            )}
            {isOnboardingOpen && isSplashFinished && (
                <FirstRunOnboardingWizard
                    isOpen={isOnboardingOpen}
                    onClose={onCloseOnboarding}
                    prayerSettings={prayerSettings}
                    onPrayerSettingsChange={onPrayerSettingsChange}
                    currentTheme={currentTheme}
                    onSelectTheme={onSelectTheme}
                    currentLayout={currentLayout}
                    onSelectLayout={onSelectLayout}
                />
            )}
            {isRemoteOpen && (
                <ModalShell
                    bare
                    zTier="confirm"
                    ariaLabel="Remote Dashboard"
                    backdropClassName="bg-black/80 backdrop-blur-md p-4"
                >
                    <div className="w-full max-w-lg h-[90%] bg-[#0a0a0c] rounded-[3rem] border border-white/10 overflow-hidden relative shadow-2xl">
                        <div className="h-full overflow-y-auto custom-scrollbar">
                            <RemoteDashboard />
                        </div>
                        <button
                            type="button"
                            onClick={onCloseRemote}
                            className="absolute top-6 right-6 p-3 bg-white/5 hover:bg-red-500/20 rounded-full border border-white/10 text-white transition-colors"
                        >
                            TUTUP
                        </button>
                    </div>
                </ModalShell>
            )}
        </Suspense>
    </>
);
