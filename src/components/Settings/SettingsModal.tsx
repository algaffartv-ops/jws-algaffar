import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
    X,
    Settings as SettingsIcon,
    Monitor,
    Users,
    LogOut,
    AlertTriangle,
} from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';
import { RemotePairingQrPanel } from './Shared/RemotePairingQrPanel';
import WifiSettingsCard from './WifiSettingsCard';
import ThemeSelector from './ThemeSelector';
import LayoutSelector from './LayoutSelector';
import PrayerSettingsForm from './PrayerSettingsForm';
import AppStateSettingsForm from './AppStateSettingsForm';
import BrandSettingsForm from './BrandSettingsForm';
import InfoSettingsForm from './InfoSettingsForm';
import AudioSettingsForm from './AudioSettingsForm';
import OverlayTextSettingsForm from './OverlayTextSettingsForm';
import SlideshowGroupManager from './SlideshowGroupManager';
import JumatSettingsForm from './JumatSettingsForm';
import CustomAudioSettingsForm from './CustomAudioSettingsForm';
import MediaSettingsForm from './MediaSettingsForm';
import SwitchSettingsForm from './SwitchSettingsForm';
import RamadhanSettingsForm from './RamadhanSettingsForm';
import IdulFitriSettingsForm from './IdulFitriSettingsForm';
import IdulAdhaSettingsForm from './IdulAdhaSettingsForm';
import LiveSettingsForm from './LiveSettingsForm';
import MasjidQrSettingsForm from './MasjidQrSettingsForm';
import ClockSettingsForm from './ClockSettingsForm';
import OnlineFinanceSettingsForm from './OnlineFinanceSettingsForm';
import BackupSettingsForm from './BackupSettingsForm';
import LogViewer from './LogViewer';
import UserManagementForm from './UserManagementForm';
import { useAuth } from '../../contexts/AuthContext';
import { useAppState } from '../../contexts/AppStateContext';
import { ROLE_LABELS, ROLE_COLORS, DEFAULT_SUPERADMIN_PIN_HASH } from '../../types/authTypes';
import { LayoutPosition } from '../../types/layout';
import { PrayerSettings, PrayerCorrections } from '../../types/prayerSettings';
import { SETTINGS_MENU_TREE, UnifiedSubTabId } from './settingsNavigationModel';
import MediaPackCatalogPanel from './MediaPackCatalogPanel';
import VirtualKeyboardOverlay from './VirtualKeyboardOverlay';
import { VirtualKeyboardModeCard } from './Panels/VirtualKeyboardModeCard';
import { OfflinePinRecoveryCard } from './Panels/OfflinePinRecoveryCard';
import { AudioFolderInfoCard, KeyboardShortcutsCard } from './Panels/DeviceInfoCards';
import { FALLBACK_APP_VERSION, getCurrentAppVersion } from '../../utils/otaUpdater';

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    currentTheme: string;
    onSelectTheme: (themeId: string) => void;
    currentLayout: LayoutPosition;
    onSelectLayout: (layout: LayoutPosition) => void;
    prayerSettings: PrayerSettings;
    prayerCorrections: PrayerCorrections;
    onPrayerSettingsChange: (settings: PrayerSettings) => void;
    onPrayerCorrectionsChange: (corrections: PrayerCorrections) => void;
}

const SettingsModal = ({
    isOpen,
    onClose,
    currentTheme,
    onSelectTheme,
    currentLayout,
    onSelectLayout,
    prayerSettings,
    prayerCorrections,
    onPrayerSettingsChange,
    onPrayerCorrectionsChange,
}: SettingsModalProps) => {
    const { currentUser, users, hasAccess, logout } = useAuth();
    const isUsingDefaultDevPin = useMemo(
        () =>
            users.some((u) => u.role === 'superadmin' && u.pinHash === DEFAULT_SUPERADMIN_PIN_HASH) ||
            currentUser?.pinHash === DEFAULT_SUPERADMIN_PIN_HASH,
        [users, currentUser?.pinHash]
    );
    const { settings: appStateSettings, setSettings: setAppStateSettings } = useAppState();

    const [activeCategoryId, setActiveCategoryId] = useState<string>('masjid');
    const [activeTab, setActiveTab] = useState<UnifiedSubTabId>('brand');
    const [localIp, setLocalIp] = useState<string>('Memuat...');
    const [remoteToken, setRemoteToken] = useState<string>('Memuat...');
    const [isDevPinBannerDismissed, setIsDevPinBannerDismissed] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setIsDevPinBannerDismissed(false);
        }
    }, [isOpen]);

    const contentAreaRef = useRef<HTMLDivElement>(null);

    const filteredCategories = useMemo(() => {
        return SETTINGS_MENU_TREE.map((cat) => ({
            ...cat,
            tabs: cat.tabs.filter((t) => hasAccess(t.requiredPermission)),
        })).filter((cat) => cat.tabs.length > 0);
    }, [hasAccess]);

    const activeCategory = useMemo(() => {
        return (
            filteredCategories.find((c) => c.id === activeCategoryId) ||
            filteredCategories[0] ||
            SETTINGS_MENU_TREE[0]
        );
    }, [filteredCategories, activeCategoryId]);

    const activeSubTabSpec = useMemo(() => {
        return activeCategory.tabs.find((t) => t.id === activeTab) || activeCategory.tabs[0];
    }, [activeCategory, activeTab]);

    useEffect(() => {
        if (activeCategory && !activeCategory.tabs.some((t) => t.id === activeTab)) {
            if (activeCategory.tabs[0]) {
                setActiveTab(activeCategory.tabs[0].id);
            }
        }
    }, [activeCategory, activeTab]);

    const fetchNetworkInfo = useCallback(() => {
        invoke<string>('get_local_ip')
            .then(setLocalIp)
            .catch((err) => setLocalIp(`Error: ${err}`));
        invoke<string>('get_remote_token')
            .then(setRemoteToken)
            .catch((err) => setRemoteToken(`Error: ${err}`));
    }, []);

    const [appVersion, setAppVersion] = useState(FALLBACK_APP_VERSION);

    useEffect(() => {
        getCurrentAppVersion().then(setAppVersion);
    }, []);

    useEffect(() => {
        if (isOpen && activeTab === 'network') {
            fetchNetworkInfo();
        }
    }, [isOpen, activeTab, fetchNetworkInfo]);

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            const active = document.activeElement as HTMLElement | null;
            const isInput =
                active?.tagName === 'INPUT' ||
                active?.tagName === 'TEXTAREA' ||
                active?.tagName === 'SELECT';

            if (e.key === 'Escape' && !isInput) {
                e.preventDefault();
                e.stopPropagation();
                onClose();
            }
        },
        [onClose]
    );

    const copyToClipboard = (text: string) => {
        navigator.clipboard?.writeText(text).catch(() => {});
    };

    if (!isOpen) return null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            data-modal="true"
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 backdrop-blur-md p-3 sm:p-5"
            onKeyDown={handleKeyDown}
        >
            <div className="w-full max-w-[1760px] h-[94vh] bg-[var(--color-bg-primary)] rounded-3xl border border-[var(--color-border)] shadow-2xl flex overflow-hidden relative">
                {/* Unified top warning banner if default developer PIN (732911) is still active */}
                {isUsingDefaultDevPin && !isDevPinBannerDismissed && activeTab !== 'accessInput' && (
                    <div
                        role="alert"
                        className="absolute top-3 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-3xl px-4 py-3 rounded-2xl bg-red-950/95 border border-red-500/70 shadow-2xl shadow-red-950/60 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                        <div className="flex items-center gap-2.5 text-xs text-red-300">
                            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                            <span>
                                <strong className="text-red-400">Warning &gt;</strong> Aplikasi masih menggunakan{' '}
                                <strong className="text-red-200">
                                    password developer/default (<code className="text-red-200">732911</code>)
                                </strong>
                                . Harap segera ganti melalui <strong className="text-red-200">Menu User</strong> demi keamanan.
                            </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                            {hasAccess('userManagement') && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setActiveCategoryId('sistem');
                                        setActiveTab('accessInput');
                                    }}
                                    className="px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-xs transition-colors shadow-sm"
                                >
                                    Buka Menu User
                                </button>
                            )}
                            <button
                                type="button"
                                aria-label="Tutup peringatan"
                                onClick={() => setIsDevPinBannerDismissed(true)}
                                className="p-1.5 rounded-xl text-red-300/80 hover:text-white hover:bg-red-500/20 transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                )}

                {/* LEFT PANE: 7 Main Categories */}
                <aside className="w-64 lg:w-72 bg-[var(--color-bg-secondary)] border-r border-[var(--color-border)] flex flex-col shrink-0">
                    <div className="p-5 border-b border-[var(--color-border)]">
                        <div className="flex items-center gap-2.5">
                            <SettingsIcon className="w-6 h-6 text-[var(--color-accent)]" />
                            <div>
                                <h2 className="text-lg font-black text-[var(--color-text-primary)] leading-tight">
                                    Pengaturan JWS
                                </h2>
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-400">
                                    <Monitor className="w-3 h-3" /> Desktop Edition (v{appVersion})
                                </span>
                            </div>
                        </div>
                    </div>

                    <nav className="flex-1 overflow-y-auto p-3 space-y-1.5 custom-scrollbar">
                        {filteredCategories.map((cat) => {
                            const Icon = cat.icon;
                            const isSelected = cat.id === activeCategory.id;
                            return (
                                <button
                                    key={cat.id}
                                    type="button"
                                    data-active={isSelected ? 'true' : undefined}
                                    onClick={() => {
                                        setActiveCategoryId(cat.id);
                                        if (cat.tabs[0]) setActiveTab(cat.tabs[0].id);
                                    }}
                                    className={`w-full flex items-start gap-3 p-3.5 rounded-2xl text-left transition-all border ${
                                        isSelected
                                            ? 'bg-[var(--color-accent)]/15 border-[var(--color-accent)] text-[var(--color-text-primary)] shadow-md'
                                            : 'border-transparent text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-primary)] hover:text-[var(--color-text-primary)]'
                                    }`}
                                >
                                    <div
                                        className={`p-2 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] ${cat.accentClass}`}
                                    >
                                        <Icon className="w-5 h-5" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="text-sm font-bold truncate">{cat.label}</div>
                                        <div className="text-[11px] opacity-70 line-clamp-2 leading-snug mt-0.5">
                                            {cat.description}
                                        </div>
                                    </div>
                                </button>
                            );
                        })}
                    </nav>

                    {currentUser && (
                        <div className="p-4 border-t border-[var(--color-border)] bg-[var(--color-bg-primary)]/40">
                            <div className="flex items-center gap-3 mb-2.5">
                                <div className="w-8 h-8 rounded-lg bg-[var(--color-accent)]/15 flex items-center justify-center">
                                    <Users className="w-4 h-4 text-[var(--color-accent)]" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="text-sm font-bold text-[var(--color-text-primary)] truncate">
                                        {currentUser.username}
                                    </div>
                                    <div className={`text-[11px] font-semibold ${ROLE_COLORS[currentUser.role]}`}>
                                        {ROLE_LABELS[currentUser.role]}
                                    </div>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    logout();
                                    onClose();
                                }}
                                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-all"
                            >
                                <LogOut className="w-3.5 h-3.5" /> Logout Sesi
                            </button>
                        </div>
                    )}
                </aside>

                {/* RIGHT PANE: Sub-Tab Header + Detail Form Area */}
                <div ref={contentAreaRef} className="flex-1 flex flex-col min-w-0 bg-[var(--color-bg-primary)]">
                    <div className="px-6 pt-5 pb-4 border-b border-[var(--color-border)] bg-[var(--color-bg-secondary)]/50">
                        <div className="flex items-center justify-between gap-4 mb-3">
                            <div>
                                <h3 className="text-xl font-black text-[var(--color-text-primary)]">
                                    {activeSubTabSpec?.label || activeCategory.label}
                                </h3>
                                <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                                    {activeSubTabSpec?.subtitle || activeCategory.description}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={onClose}
                                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-bg-secondary)] hover:bg-rose-500/20 text-[var(--color-text-primary)] hover:text-rose-400 border border-[var(--color-border)] text-xs font-bold transition-all"
                            >
                                <X className="w-4 h-4" /> TUTUP (ESC)
                            </button>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {activeCategory.tabs.map((tab) => {
                                const TabIcon = tab.icon;
                                const isActive = tab.id === activeTab;
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        data-active={isActive ? 'true' : undefined}
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                                            isActive
                                                ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)] border-[var(--color-accent)] shadow'
                                                : 'bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] border-[var(--color-border)] hover:text-[var(--color-text-primary)]'
                                        }`}
                                    >
                                        <TabIcon className="w-3.5 h-3.5" />
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 custom-scrollbar">
                        {activeTab === 'brand' && <BrandSettingsForm />}
                        {activeTab === 'masjidQr' && (
                            <MasjidQrSettingsForm
                                settings={appStateSettings}
                                onSettingsChange={setAppStateSettings}
                            />
                        )}
                        {activeTab === 'onlineFinance' && <OnlineFinanceSettingsForm />}

                        {activeTab === 'prayerLocation' && (
                            <PrayerSettingsForm
                                settings={prayerSettings}
                                corrections={prayerCorrections}
                                onSettingsChange={onPrayerSettingsChange}
                                onCorrectionsChange={onPrayerCorrectionsChange}
                                mode="location"
                            />
                        )}
                        {activeTab === 'prayerStages' && (
                            <PrayerSettingsForm
                                settings={prayerSettings}
                                corrections={prayerCorrections}
                                onSettingsChange={onPrayerSettingsChange}
                                onCorrectionsChange={onPrayerCorrectionsChange}
                                mode="stages"
                            />
                        )}

                        {activeTab === 'audio' && (
                            <div className="space-y-6">
                                <MediaPackCatalogPanel kind="audio" />
                                <AudioSettingsForm />
                            </div>
                        )}
                        {activeTab === 'customAudio' && <CustomAudioSettingsForm />}

                        {activeTab === 'visualStyle' && (
                            <div className="space-y-10">
                                <ThemeSelector currentTheme={currentTheme} onSelectTheme={onSelectTheme} />
                                <hr className="border-[var(--color-border)]" />
                                <LayoutSelector currentLayout={currentLayout} onSelectLayout={onSelectLayout} />
                                <hr className="border-[var(--color-border)]" />
                                <ClockSettingsForm />
                            </div>
                        )}
                        {activeTab === 'overlayInfo' && (
                            <div className="space-y-10">
                                <OverlayTextSettingsForm />
                                <hr className="border-[var(--color-border)]" />
                                <InfoSettingsForm />
                            </div>
                        )}
                        {activeTab === 'slides' && <SlideshowGroupManager />}
                        {activeTab === 'mediaStandby' && (
                            <div className="space-y-8">
                                <MediaPackCatalogPanel kind="image" />
                                <MediaSettingsForm />
                            </div>
                        )}

                        {activeTab === 'jumatRamadhan' && (
                            <div className="space-y-10">
                                <JumatSettingsForm />
                                <hr className="border-[var(--color-border)]" />
                                <RamadhanSettingsForm />
                            </div>
                        )}
                        {activeTab === 'hariRayaQurban' && (
                            <div className="space-y-10">
                                <IdulFitriSettingsForm />
                                <hr className="border-[var(--color-border)]" />
                                <IdulAdhaSettingsForm />
                            </div>
                        )}

                        {activeTab === 'live' && <LiveSettingsForm />}
                        {activeTab === 'screensaver' && <AppStateSettingsForm />}
                        {activeTab === 'switches' && <SwitchSettingsForm />}

                        {activeTab === 'network' && (
                            <div className="space-y-6">
                                <WifiSettingsCard onStatusChanged={fetchNetworkInfo} />
                                <RemotePairingQrPanel
                                    variant="settings"
                                    localIp={localIp}
                                    remoteToken={remoteToken}
                                    onRefresh={fetchNetworkInfo}
                                    onCopyToken={copyToClipboard}
                                />
                            </div>
                        )}

                        {activeTab === 'accessInput' && (
                            <div className="space-y-8">
                                <VirtualKeyboardModeCard
                                    mode={appStateSettings.virtualKeyboardMode || 'auto'}
                                    onChange={(mode) =>
                                        setAppStateSettings((prev) => ({ ...prev, virtualKeyboardMode: mode }))
                                    }
                                />
                                <UserManagementForm />
                                <OfflinePinRecoveryCard />
                            </div>
                        )}

                        {activeTab === 'backupUpdate' && <BackupSettingsForm />}

                        {activeTab === 'logsDevice' && (
                            <div className="space-y-8">
                                <AudioFolderInfoCard />
                                <LogViewer />
                                <KeyboardShortcutsCard />
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <VirtualKeyboardOverlay mode={appStateSettings.virtualKeyboardMode || 'auto'} />
        </div>
    );
};

export default SettingsModal;
