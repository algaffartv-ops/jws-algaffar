import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
    X,
    Settings as SettingsIcon,
    Wifi,
    RefreshCw,
    Zap,
    Monitor,
    Users,
    LogOut,
    KeyRound,
    CheckCircle2,
    AlertTriangle,
    Keyboard,
    FolderOpen,
} from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';
import QRCode from 'react-qr-code';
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
import { DEFAULT_SUPERADMIN_PIN_HASH } from '../../types/authTypes';
import { useAppState } from '../../contexts/AppStateContext';
import { ROLE_LABELS, ROLE_COLORS, DEFAULT_SUPERADMIN_PIN_HASH } from '../../types/authTypes';
import { LayoutPosition } from '../../types/layout';
import { PrayerSettings, PrayerCorrections } from '../../types/prayerSettings';
import {
    SETTINGS_MENU_TREE,
    UnifiedSubTabId,
} from './settingsNavigationModel';
import MediaPackCatalogPanel from './MediaPackCatalogPanel';
import VirtualKeyboardOverlay from './VirtualKeyboardOverlay';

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
    const {
        currentUser,
        users,
        hasAccess,
        logout,
        deviceCode,
        generateRecoveryChallenge,
        recoverSuperadminPin,
    } = useAuth();
    const isUsingDefaultDevPin = useMemo(
        () => users.some((u) => u.role === 'superadmin' && u.pinHash === DEFAULT_SUPERADMIN_PIN_HASH),
        [users]
    );
    const { settings: appStateSettings, setSettings: setAppStateSettings } = useAppState();

    const [activeCategoryId, setActiveCategoryId] = useState<string>('masjid');
    const [activeTab, setActiveTab] = useState<UnifiedSubTabId>('brand');
    const [localIp, setLocalIp] = useState<string>('Memuat...');
    const [remoteToken, setRemoteToken] = useState<string>('Memuat...');

    // Offline PIN Recovery UI state
    const [recoveryChallenge, setRecoveryChallenge] = useState<string>(() => generateRecoveryChallenge());
    const [recoveryInput, setRecoveryInput] = useState('');
    const [recoveryNewPin, setRecoveryNewPin] = useState('');
    const [recoveryFeedback, setRecoveryFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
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
        return (
            activeCategory.tabs.find((t) => t.id === activeTab) ||
            activeCategory.tabs[0]
        );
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

    const handleRecoverPin = async () => {
        setRecoveryFeedback(null);
        const res = await recoverSuperadminPin(recoveryChallenge, recoveryInput, recoveryNewPin);
        if (res.success) {
            setRecoveryFeedback({ ok: true, msg: 'PIN Superadmin berhasil direset! Silakan login dengan PIN baru.' });
            setRecoveryInput('');
            setRecoveryNewPin('');
            setRecoveryChallenge(generateRecoveryChallenge());
        } else {
            setRecoveryFeedback({ ok: false, msg: res.error || 'Gagal memulihkan PIN.' });
        }
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard?.writeText(text).catch(() => {});
    };

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 backdrop-blur-md p-3 sm:p-5"
            onKeyDown={handleKeyDown}
        >
            <div className="w-full max-w-[1760px] h-[94vh] bg-[var(--color-bg-primary)] rounded-3xl border border-[var(--color-border)] shadow-2xl flex overflow-hidden relative">
                {/* Floating top overlay warning if still using default developer PIN 732911 */}
                {isUsingDefaultDevPin && !isDevPinBannerDismissed && activeTab !== 'accessInput' && hasAccess('userManagement') && (
                    <div
                        role="alert"
                        className="absolute top-3 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-3xl px-4 py-3 rounded-2xl bg-red-950/95 border border-red-500/70 shadow-2xl shadow-red-950/60 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                        <div className="flex items-center gap-2.5 text-xs text-red-300">
                            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                            <span>
                                <strong className="text-red-400">Warning &gt;</strong> Aplikasi masih menggunakan <strong className="text-red-200">password developer/default (<code className="text-red-200">732911</code>)</strong>. Harap segera buat user &amp; password pengelola melalui <strong className="text-red-200">Menu User</strong>.
                            </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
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

                {/* LEFT PANE: 7 Main Categories (Master Pane ~26%) */}
                <aside className="w-64 lg:w-72 bg-[var(--color-bg-secondary)] border-r border-[var(--color-border)] flex flex-col shrink-0">
                    <div className="p-5 border-b border-[var(--color-border)]">
                        <div className="flex items-center gap-2.5">
                            <SettingsIcon className="w-6 h-6 text-[var(--color-accent)]" />
                            <div>
                                <h2 className="text-lg font-black text-[var(--color-text-primary)] leading-tight">
                                    Pengaturan JWS
                                </h2>
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-400">
                                    <Monitor className="w-3 h-3" /> Desktop Edition (v1.0.0)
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
                                    <div className={`p-2 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] ${cat.accentClass}`}>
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

                    {/* Logged-in User & Logout */}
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
                    {/* Top Sub-Tab Pills Bar */}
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

                    {/* Scrollable Detail Content */}
                    <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 custom-scrollbar">
                        {currentUser?.pinHash === DEFAULT_SUPERADMIN_PIN_HASH && activeTab !== 'accessInput' && (
                            <div role="alert" className="p-4 rounded-2xl border border-amber-500/50 bg-amber-500/10 text-amber-300 flex items-center justify-between gap-4">
                                <span className="text-sm font-semibold">
                                    ⚠️ PIN Anda masih PIN bawaan yang umum diketahui. Segera ganti demi keamanan.
                                </span>
                                {hasAccess('userManagement') && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setActiveCategoryId('sistem');
                                            setActiveTab('accessInput');
                                        }}
                                        className="px-4 py-2 rounded-xl bg-amber-500 text-black text-xs font-bold whitespace-nowrap"
                                    >
                                        Ganti PIN
                                    </button>
                                )}
                            </div>
                        )}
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
                            <div className="flex flex-col items-center justify-center max-w-2xl mx-auto text-center py-6">
                                <div className="p-6 bg-white rounded-3xl shadow-2xl mb-6">
                                    <QRCode
                                        size={210}
                                        value={(() => {
                                            const baseUrl =
                                                localIp.includes('.') && !localIp.startsWith('Error')
                                                    ? `http://${localIp}:1421/remote`
                                                    : 'http://localhost:1421/remote';
                                            const hasValidToken =
                                                remoteToken &&
                                                remoteToken !== 'Memuat...' &&
                                                !remoteToken.startsWith('Error');
                                            return hasValidToken
                                                ? `${baseUrl}?token=${encodeURIComponent(remoteToken)}`
                                                : baseUrl;
                                        })()}
                                    />
                                </div>
                                <h3 className="text-2xl font-bold mb-2 text-[var(--color-text-primary)]">
                                    Remote Control Smartphone (PWA v2)
                                </h3>
                                <p className="text-sm text-[var(--color-text-secondary)] mb-6">
                                    Scan QR Code di atas dari HP pengurus masjid pada jaringan WiFi / LAN yang sama.
                                </p>
                                <div className="w-full space-y-3">
                                    <div className="flex items-center justify-between p-4 bg-[var(--color-bg-secondary)] rounded-2xl border border-[var(--color-border)]">
                                        <span className="text-sm text-[var(--color-text-secondary)]">URL Remote</span>
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono font-bold text-sm text-[var(--color-accent)]">
                                                {localIp.startsWith('Error')
                                                    ? 'TIDAK TERDETEKSI'
                                                    : `http://${localIp}:1421/remote`}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={fetchNetworkInfo}
                                                className="p-1.5 rounded-lg bg-[var(--color-bg-primary)] hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-content)]"
                                                title="Refresh IP"
                                            >
                                                <RefreshCw className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between p-4 bg-[var(--color-bg-secondary)] rounded-2xl border border-[var(--color-border)]">
                                        <span className="text-sm text-[var(--color-text-secondary)]">Token Keamanan</span>
                                        <button
                                            type="button"
                                            onClick={() => copyToClipboard(remoteToken)}
                                            className="font-mono font-bold text-sm text-[var(--color-accent)] hover:underline"
                                        >
                                            {remoteToken}
                                        </button>
                                    </div>
                                    <div className="flex items-center justify-between p-4 bg-[var(--color-bg-secondary)] rounded-2xl border border-[var(--color-border)] text-xs">
                                        <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
                                            <Wifi className="w-4 h-4" /> LAN-Only CORS & Rate Limiting Aktif
                                        </span>
                                        <span className="flex items-center gap-1 text-[var(--color-text-secondary)]">
                                            <Zap className="w-3.5 h-3.5" /> Port 1421
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'accessInput' && (
                            <div className="space-y-8">
                                {/* Keyboard Virtual (On-Screen) — parity with alGaffar_tv */}
                                <div className="p-6 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] space-y-4">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2.5 rounded-xl bg-[var(--color-accent)]/15 text-[var(--color-accent)]">
                                                <Keyboard className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <h4 className="text-lg font-bold text-[var(--color-text-primary)]">
                                                    Keyboard Virtual (On-Screen)
                                                </h4>
                                                <p className="text-xs text-[var(--color-text-secondary)]">
                                                    Atur apakah keyboard layar sentuh/virtual muncul otomatis saat mengetik di kolom input pengaturan.
                                                </p>
                                            </div>
                                        </div>
                                        <span className={`px-2.5 py-1 rounded-lg text-[11px] font-black uppercase tracking-wider self-start sm:self-auto ${
                                            (appStateSettings.virtualKeyboardMode || 'auto') === 'enabled'
                                                ? 'bg-emerald-500/20 text-emerald-400'
                                                : (appStateSettings.virtualKeyboardMode || 'auto') === 'disabled'
                                                    ? 'bg-rose-500/20 text-rose-400'
                                                    : 'bg-sky-500/20 text-sky-400'
                                        }`}>
                                            {(appStateSettings.virtualKeyboardMode || 'auto') === 'enabled'
                                                ? 'SELALU AKTIF'
                                                : (appStateSettings.virtualKeyboardMode || 'auto') === 'disabled'
                                                    ? 'NON-AKTIF'
                                                    : 'OTOMATIS'}
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        {([
                                            {
                                                id: 'enabled',
                                                title: 'Aktif (Selalu Tampil)',
                                                desc: 'Selalu tampilkan keyboard virtual QWERTY saat klik kolom input.',
                                            },
                                            {
                                                id: 'auto',
                                                title: 'Otomatis (Default)',
                                                desc: 'Hanya muncul otomatis di perangkat layar sentuh / tanpa keyboard fisik.',
                                            },
                                            {
                                                id: 'disabled',
                                                title: 'Non-Aktif',
                                                desc: 'Matikan keyboard virtual sepenuhnya (gunakan keyboard fisik PC).',
                                            },
                                        ] as const).map((opt) => {
                                            const active = (appStateSettings.virtualKeyboardMode || 'auto') === opt.id;
                                            return (
                                                <button
                                                    key={opt.id}
                                                    type="button"
                                                    onClick={() =>
                                                        setAppStateSettings((prev) => ({
                                                            ...prev,
                                                            virtualKeyboardMode: opt.id,
                                                        }))
                                                    }
                                                    className={`p-4 rounded-xl border-2 text-left transition-all ${
                                                        active
                                                            ? 'bg-[var(--color-accent)]/15 border-[var(--color-accent)] text-[var(--color-text-primary)] shadow-md'
                                                            : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/40'
                                                    }`}
                                                >
                                                    <div className="text-sm font-bold text-[var(--color-text-primary)]">
                                                        {opt.title}
                                                    </div>
                                                    <div className="text-[11px] text-[var(--color-text-secondary)] mt-1 leading-relaxed">
                                                        {opt.desc}
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <UserManagementForm />
                                <div className="p-6 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] space-y-4">
                                    <div className="flex items-center justify-between">
                                        <h4 className="text-lg font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                                            <KeyRound className="w-5 h-5 text-amber-400" />
                                            Offline Challenge-Response PIN Recovery
                                        </h4>
                                        <button
                                            type="button"
                                            onClick={() => setRecoveryChallenge(generateRecoveryChallenge())}
                                            className="text-xs px-3 py-1.5 rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                                        >
                                            Acak Challenge Baru
                                        </button>
                                    </div>
                                    <p className="text-xs text-[var(--color-text-secondary)]">
                                        Kompatibel 100% dengan <code>tools/pin_recovery_generator.html</code>. Sebutkan Kode Perangkat dan Challenge ke CS Al-Gaffar untuk mendapatkan 6 digit Kode Pemulihan offline.
                                    </p>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="p-3 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)]">
                                            <div className="text-[11px] text-[var(--color-text-secondary)]">ID Perangkat (8 Karakter)</div>
                                            <div className="text-lg font-mono font-black text-emerald-400 tracking-widest mt-0.5">{deviceCode}</div>
                                        </div>
                                        <div className="p-3 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)]">
                                            <div className="text-[11px] text-[var(--color-text-secondary)]">Challenge Code (6 Karakter)</div>
                                            <div className="text-lg font-mono font-black text-amber-400 tracking-widest mt-0.5">{recoveryChallenge}</div>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        <input
                                            type="text"
                                            value={recoveryInput}
                                            onChange={(e) => setRecoveryInput(e.target.value)}
                                            placeholder="6 Digit Kode Pemulihan"
                                            className="px-3.5 py-2.5 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-sm font-mono text-[var(--color-text-primary)]"
                                        />
                                        <input
                                            type="password"
                                            value={recoveryNewPin}
                                            onChange={(e) => setRecoveryNewPin(e.target.value)}
                                            placeholder="PIN Superadmin Baru (min 4 digit)"
                                            className="px-3.5 py-2.5 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-sm font-mono text-[var(--color-text-primary)]"
                                        />
                                        <button
                                            type="button"
                                            onClick={handleRecoverPin}
                                            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm"
                                        >
                                            Reset PIN Superadmin
                                        </button>
                                    </div>
                                    {recoveryFeedback && (
                                        <div
                                            className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                                                recoveryFeedback.ok
                                                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                                    : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                                            }`}
                                        >
                                            {recoveryFeedback.ok ? (
                                                <CheckCircle2 className="w-4 h-4 shrink-0" />
                                            ) : (
                                                <AlertTriangle className="w-4 h-4 shrink-0" />
                                            )}
                                            {recoveryFeedback.msg}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {activeTab === 'backupUpdate' && <BackupSettingsForm />}

                        {activeTab === 'logsDevice' && (
                            <div className="space-y-8">
                                {/* Info Folder Audio (dipindahkan dari Perangkat → State & Screensaver) */}
                                <div className="p-6 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] space-y-3">
                                    <div className="flex items-center gap-2.5">
                                        <FolderOpen className="w-5 h-5 text-[var(--color-accent)]" />
                                        <h4 className="text-lg font-bold text-[var(--color-text-primary)]">
                                            Info Folder Audio &amp; Aset Lokal
                                        </h4>
                                    </div>
                                    <p className="text-sm text-[var(--color-text-secondary)]">
                                        File audio lokal disimpan di direktori data aplikasi:
                                    </p>
                                    <code className="block p-3 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-xl text-xs text-[var(--color-accent)] font-mono">
                                        appDataDir/jws-assets/audio/
                                    </code>
                                    <p className="text-xs text-[var(--color-text-secondary)]">
                                        Struktur folder: <code>tartil/</code>, <code>tarhim/</code>, <code>adzan/</code>, <code>custom/</code>
                                    </p>
                                </div>

                                <LogViewer />
                                <div className="p-6 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] space-y-4">
                                    <h4 className="text-lg font-bold text-[var(--color-text-primary)]">
                                        Pintasan Keyboard Desktop (Linux / Windows / macOS)
                                    </h4>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                        {[
                                            { key: 'F2 / Ctrl+M', action: 'Buka Quick Access Hub (Grid 4x3)' },
                                            { key: 'Ctrl+T', action: 'Buka / Tutup Pengaturan Penuh' },
                                            { key: 'Ctrl+D', action: 'Simulasi & Debug 30 State JWS' },
                                            { key: 'Ctrl+G', action: 'Minimize Jendela Aplikasi' },
                                            { key: 'Esc', action: 'Tutup Modal / Kembali ke Standby' },
                                            { key: '↑ ↑ ↓ ↓ Enter', action: 'Pola Remote Buka Pengaturan' },
                                        ].map((item) => (
                                            <div
                                                key={item.key}
                                                className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)]"
                                            >
                                                <code className="px-2 py-1 rounded bg-[var(--color-bg-secondary)] text-[var(--color-accent)] text-xs font-bold">
                                                    {item.key}
                                                </code>
                                                <span className="text-xs text-[var(--color-text-secondary)] text-right">
                                                    {item.action}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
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
