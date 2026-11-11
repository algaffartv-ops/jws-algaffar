import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { X, Palette, Settings as SettingsIcon, Wifi, Layout, Clock, Image, Presentation, Volume2, Calendar, RefreshCw, Zap, Moon, Keyboard, Monitor, Activity, Users, LogOut, Radio, Download, Wallet, Tv } from 'lucide-react';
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
import SlideSettingsForm from './SlideSettingsForm';
import JumatSettingsForm from './JumatSettingsForm';
import CustomAudioSettingsForm from './CustomAudioSettingsForm';
import MediaSettingsForm from './MediaSettingsForm';
import SwitchSettingsForm from './SwitchSettingsForm';
import RamadhanSettingsForm from './RamadhanSettingsForm';
import IdulFitriSettingsForm from './IdulFitriSettingsForm';
import IdulAdhaSettingsForm from './IdulAdhaSettingsForm';
import StandbySettingsForm from './StandbySettingsForm';
import LiveSettingsForm from './LiveSettingsForm';
import MasjidQrSettingsForm from './MasjidQrSettingsForm';
import ClockSettingsForm from './ClockSettingsForm';
import OnlineFinanceSettingsForm from './OnlineFinanceSettingsForm';
import BackupSettingsForm from './BackupSettingsForm';
import LogViewer from './LogViewer';
import UserManagementForm from './UserManagementForm';
import { useAuth } from '../../contexts/AuthContext';
import { useAppState } from '../../contexts/AppStateContext';
import { SettingsTab, ROLE_LABELS, ROLE_COLORS } from '../../types/authTypes';
import { LayoutPosition } from '../../types/layout';
import { PrayerSettings, PrayerCorrections } from '../../types/prayerSettings';
import { usePlatform } from '../../hooks/usePlatform';
import MobileSettingsLayout from './MobileSettingsLayout';
import { moveFocus } from '../../utils/spatialNavigation';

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

type Tab = 'brand' | 'themes' | 'layout' | 'masjidQr' | 'clock' | 'onlineFinance' | 'prayer' | 'audio' | 'customAudio' | 'state' | 'info' | 'overlayText' | 'state' | 'slides' | 'network' | 'audio' | 'live' | 'jumat' | 'media' | 'switches' | 'ramadhan' | 'idulFitri' | 'idulAdha' | 'standbySlideshow' | 'remote_help' | 'userManagement' | 'backup' | 'logs';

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
    onPrayerCorrectionsChange
}: SettingsModalProps) => {
    const { currentUser, hasAccess, logout } = useAuth();
    const { settings: appStateSettings, setSettings: setAppStateSettings } = useAppState();
    const { isAndroid, isTV } = usePlatform();
    const [activeTab, setActiveTab] = useState<Tab>('brand');
    const [localIp, setLocalIp] = useState<string>('Memuat...');
    const [remoteToken, setRemoteToken] = useState<string>('Memuat...');
    const firstTabRef = useRef<HTMLButtonElement>(null);
    const activeTabBtnRef = useRef<HTMLButtonElement>(null);
    const contentAreaRef = useRef<HTMLDivElement>(null);

    // Auto-focus first tab when modal opens
    useEffect(() => {
        if (isOpen) {
            setTimeout(() => {
                firstTabRef.current?.focus();
            }, 100);
        }
    }, [isOpen]);

    // Enhanced D-Pad and Keyboard navigation for desktop modal layout
    const handleModalKeyDown = useCallback((e: React.KeyboardEvent) => {
        const active = document.activeElement as HTMLElement | null;
        const isInput = active?.tagName === 'INPUT' || active?.tagName === 'TEXTAREA' || (active as any)?.isContentEditable;
        const isInsideSidebar = active?.hasAttribute('data-sidebar-btn');
        const isInsideContent = contentAreaRef.current?.contains(active);

        // Sidebar Navigation
        if (isInsideSidebar) {
            const sidebarButtons = Array.from(document.querySelectorAll<HTMLElement>('[data-sidebar-btn="true"]'));
            const currentIndex = sidebarButtons.indexOf(active!);

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                e.stopPropagation();
                const nextIndex = (currentIndex + 1) % sidebarButtons.length;
                sidebarButtons[nextIndex]?.focus();
                return;
            }

            if (e.key === 'ArrowUp') {
                e.preventDefault();
                e.stopPropagation();
                const prevIndex = (currentIndex - 1 + sidebarButtons.length) % sidebarButtons.length;
                sidebarButtons[prevIndex]?.focus();
                return;
            }

            // Transition from sidebar to content on ArrowRight
            if (e.key === 'ArrowRight') {
                const firstContentFocusable = contentAreaRef.current?.querySelector<HTMLElement>(
                    'button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]'
                );
                if (firstContentFocusable) {
                    firstContentFocusable.focus();
                    firstContentFocusable.scrollIntoView({ behavior: 'auto', block: 'nearest' });
                    e.preventDefault();
                    e.stopPropagation();
                    return;
                }
            }

            if (e.key === 'Escape') {
                onClose();
                e.preventDefault();
                e.stopPropagation();
                return;
            }
        }

        // Inside Content Area
        if (isInsideContent) {
            // Return from content area back to sidebar on Backspace / Escape
            if ((e.key === 'Escape' || e.key === 'Backspace') && !isInput) {
                activeTabBtnRef.current?.focus();
                e.preventDefault();
                e.stopPropagation();
                return;
            }

            if (e.key === 'ArrowLeft') {
                if (isInput) {
                    const inputEl = active as HTMLInputElement;
                    if (inputEl.selectionStart !== 0 || inputEl.selectionEnd !== 0) return;
                }
                const moved = moveFocus('left', contentAreaRef.current);
                if (!moved) {
                    // At leftmost column, return to active sidebar tab
                    activeTabBtnRef.current?.focus();
                }
                e.preventDefault();
                e.stopPropagation();
                return;
            }

            if (e.key === 'ArrowRight') {
                if (isInput) {
                    const inputEl = active as HTMLInputElement;
                    const len = inputEl.value?.length || 0;
                    if (inputEl.selectionStart !== len || inputEl.selectionEnd !== len) return;
                }
                moveFocus('right', contentAreaRef.current);
                e.preventDefault();
                e.stopPropagation();
                return;
            }

            if (e.key === 'ArrowUp') {
                e.preventDefault();
                e.stopPropagation();
                moveFocus('up', contentAreaRef.current);
                return;
            }

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                e.stopPropagation();
                moveFocus('down', contentAreaRef.current);
                return;
            }
        }
    }, [onClose]);

    const fetchIp = useCallback(() => {
        setLocalIp('Memuat...');
        invoke<string>('get_local_ip')
            .then((ip: string) => setLocalIp(ip.trim()))
            .catch((err: any) => {
                console.error('Failed get IP:', err);
                setLocalIp(`Error: ${err}`);
            });

        setRemoteToken('Memuat...');
        invoke<string>('get_remote_token')
            .then((token: string) => setRemoteToken(token.trim()))
            .catch((err: any) => {
                console.error('Failed get token:', err);
                setRemoteToken(`Error: ${err}`);
            });
    }, []);

    useEffect(() => {
        if (isOpen && activeTab === 'network') {
            fetchIp();
        }
    }, [isOpen, activeTab, fetchIp]);

    // Copy to clipboard helper
    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        // You could add a toast here if available
    };

    const allCategories = [
        {
            label: 'PROFIL & MASJID',
            tabs: [
                { id: 'brand', label: 'Identitas Masjid', icon: Image },
                { id: 'masjidQr', label: 'QR Infaq Digital', icon: Radio },
                { id: 'onlineFinance', label: 'Keuangan Online', icon: Wallet },
            ]
        },
        {
            label: 'JADWAL SHOLAT',
            tabs: [
                { id: 'prayer', label: 'Waktu Sholat', icon: Clock },
                { id: 'audio', label: 'Audio Sholat', icon: Volume2 },
                { id: 'customAudio', label: 'Audio Kustom', icon: Volume2 },
                { id: 'state', label: 'State Machine', icon: Activity },
            ]
        },
        {
            label: 'DESAIN & TAMPILAN',
            tabs: [
                { id: 'themes', label: 'Tema Visual', icon: Palette },
                { id: 'layout', label: 'Tata Letak', icon: Layout },
                { id: 'clock', label: 'Gaya Jam', icon: Clock },
                { id: 'overlayText', label: 'Overlay Text', icon: Monitor },
            ]
        },
        {
            label: 'KONTEN INFO',
            tabs: [
                { id: 'slides', label: 'Slideshow Info', icon: Image },
                { id: 'info', label: 'Kartu Informasi', icon: Presentation },
                { id: 'media', label: 'Galeri Media', icon: Image },
                { id: 'standbySlideshow', label: 'Mode Standby', icon: Monitor },
            ]
        },
        {
            label: 'LAYANAN KHUSUS',
            tabs: [
                { id: 'jumat', label: 'Jumat', icon: Calendar },
                { id: 'ramadhan', label: 'Ramadhan', icon: Moon },
                { id: 'idulFitri', label: 'Idul Fitri', icon: Moon },
                { id: 'idulAdha', label: 'Idul Adha', icon: Moon },
            ]
        },
        {
            label: 'KONTROL & MONITOR',
            tabs: [
                { id: 'live', label: 'Live Mode', icon: Radio },
                { id: 'switches', label: 'Hardware Saklar', icon: Zap },
            ]
        },
        {
            label: 'PEMELIHARAAN SISTEM',
            tabs: [
                { id: 'network', label: 'Remote & Jaringan', icon: Wifi },
                { id: 'userManagement', label: 'Kelola Admin', icon: Users },
                { id: 'backup', label: 'Data & Backup', icon: Download },
                { id: 'logs', label: 'Log Aktivitas', icon: Activity },
                { id: 'remote_help', label: 'Bantuan', icon: Keyboard },
            ]
        }
    ];

    // Filter categories and tabs based on current user's role
    const categories = useMemo(() => {
        return allCategories
            .map(cat => ({
                ...cat,
                tabs: cat.tabs.filter(tab => hasAccess(tab.id as SettingsTab))
            }))
            .filter(cat => cat.tabs.length > 0);
    }, [currentUser]);

    if (!isOpen) return null;

    // ── Android / TV Box / Mobile: Bottom tab layout (optimized for D-Pad & Mobile) ──
    if (isAndroid || isTV || window.innerWidth < 1024) {
        return (
            <MobileSettingsLayout
                onClose={onClose}
                currentTheme={currentTheme}
                onSelectTheme={onSelectTheme}
                currentLayout={currentLayout}
                onSelectLayout={onSelectLayout}
                prayerSettings={prayerSettings}
                prayerCorrections={prayerCorrections}
                onPrayerSettingsChange={onPrayerSettingsChange}
                onPrayerCorrectionsChange={onPrayerCorrectionsChange}
            />
        );
    }

    return (
        <div 
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in p-2 sm:p-4"
            onKeyDown={handleModalKeyDown}
        >
            <div className="w-[98%] md:w-[95%] h-[96%] md:h-[92%] max-w-[2000px] bg-[var(--color-bg-primary)] rounded-3xl border border-[var(--color-border)] shadow-2xl flex overflow-hidden relative">

                {/* Sidebar */}
                <div className="w-20 md:w-72 bg-[var(--color-bg-secondary)] border-r border-[var(--color-border)] flex flex-col overflow-hidden transition-all duration-300">
                    <div className="p-4 md:p-6 border-b border-[var(--color-border)] flex flex-col gap-2 justify-center md:justify-start">
                        <div className="flex items-center justify-between">
                            <h2 className="text-xl font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                                <SettingsIcon className="w-5 h-5 text-[var(--color-accent)] shrink-0" />
                                <span className="hidden md:block">Pengaturan</span>
                            </h2>
                        </div>
                        <div className="hidden md:flex items-center">
                            {isAndroid ? (
                                <span className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                                    <Tv className="w-3.5 h-3.5" />
                                    Android TV (D-Pad)
                                </span>
                            ) : (
                                <span className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/30">
                                    <Monitor className="w-3.5 h-3.5" />
                                    Desktop OS
                                </span>
                            )}
                        </div>
                    </div>

                    <nav className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
                        {categories.map((category: any) => (
                            <div key={category.label} className="space-y-1">
                                <h3 className="px-4 text-[10px] font-bold tracking-widest text-[var(--color-text-secondary)] opacity-50 mb-2 hidden md:block">
                                    {category.label}
                                </h3>
                                <div className="space-y-1">
                                    {category.tabs.map((tab: any, index: number) => {
                                        const Icon = tab.icon;
                                        const isActive = activeTab === tab.id;
                                        return (
                                            <button
                                                key={tab.id}
                                                ref={isActive ? activeTabBtnRef : (category.label === 'PROFIL & MASJID' && index === 0 ? firstTabRef : null)}
                                                onClick={() => setActiveTab(tab.id as Tab)}
                                                data-sidebar-btn="true"
                                                data-active-tab={isActive ? "true" : undefined}
                                                className={`
                                                    w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all text-left text-sm font-medium outline-none
                                                    ${isActive
                                                        ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)] shadow-md font-bold'
                                                        : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-primary)] hover:text-[var(--color-text-primary)]'
                                                    }
                                                    focus:ring-2 focus:ring-[var(--color-accent)]
                                                `}
                                            >
                                                <Icon className="w-4 h-4 shrink-0" />
                                                <span className="hidden md:block truncate">{tab.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </nav>

                    {/* User info & Logout */}
                    {currentUser && (
                        <div className="p-4 border-t border-[var(--color-border)]">
                            <div className="flex items-center gap-3 mb-3 px-2">
                                <div className="w-8 h-8 rounded-lg bg-[var(--color-accent)]/10 flex items-center justify-center shrink-0">
                                    <Users className="w-4 h-4 text-[var(--color-accent)]" />
                                </div>
                                <div className="flex-1 min-w-0 hidden md:block">
                                    <div className="text-sm font-bold text-[var(--color-text-primary)] truncate">{currentUser.username}</div>
                                    <div className={`text-xs font-semibold ${ROLE_COLORS[currentUser.role]}`}>
                                        {ROLE_LABELS[currentUser.role]}
                                    </div>
                                </div>
                            </div>
                            <button
                                onClick={() => { logout(); onClose(); }}
                                className="w-full flex items-center justify-center md:justify-start gap-2 px-4 py-2 rounded-xl text-sm font-medium text-red-400 hover:bg-red-500/10 transition-all"
                            >
                                <LogOut className="w-4 h-4 shrink-0" />
                                <span className="hidden md:block">Logout</span>
                            </button>
                        </div>
                    )}
                </div>

                {/* Content Area */}
                <div ref={contentAreaRef} className="flex-1 flex flex-col relative bg-[var(--color-bg-primary)] overflow-hidden">
                    <div className="flex-1 p-6 md:p-8 overflow-y-auto pb-28 custom-scrollbar">
                        {activeTab === 'brand' && (
                            <BrandSettingsForm />
                        )}
                        {activeTab === 'clock' && (
                            <ClockSettingsForm />
                        )}
                        {activeTab === 'onlineFinance' && (
                            <OnlineFinanceSettingsForm />
                        )}
                        {activeTab === 'masjidQr' && (
                            <MasjidQrSettingsForm
                                settings={appStateSettings}
                                onSettingsChange={setAppStateSettings}
                            />
                        )}

                        {activeTab === 'audio' && (
                            <AudioSettingsForm />
                        )}
                        {activeTab === 'customAudio' && (
                            <CustomAudioSettingsForm />
                        )}
                        {activeTab === 'live' && (
                            <LiveSettingsForm />
                        )}
                        {activeTab === 'jumat' && (
                            <JumatSettingsForm />
                        )}
                        {activeTab === 'media' && (
                            <MediaSettingsForm />
                        )}
                        {activeTab === 'themes' && (
                            <ThemeSelector
                                currentTheme={currentTheme}
                                onSelectTheme={onSelectTheme}
                            />
                        )}
                        {activeTab === 'layout' && (
                            <LayoutSelector
                                currentLayout={currentLayout}
                                onSelectLayout={onSelectLayout}
                            />
                        )}
                        {activeTab === 'prayer' && (
                            <PrayerSettingsForm
                                settings={prayerSettings}
                                corrections={prayerCorrections}
                                onSettingsChange={onPrayerSettingsChange}
                                onCorrectionsChange={onPrayerCorrectionsChange}
                            />
                        )}
                        {activeTab === 'state' && (
                            <AppStateSettingsForm />
                        )}
                        {activeTab === 'info' && <InfoSettingsForm />}
                        {activeTab === 'overlayText' && <OverlayTextSettingsForm />}
                        {activeTab === 'slides' && <SlideSettingsForm />}
                        {activeTab === 'standbySlideshow' && <StandbySettingsForm />}
                        {activeTab === 'switches' && <SwitchSettingsForm />}
                        {activeTab === 'ramadhan' && <RamadhanSettingsForm />}
                        {activeTab === 'idulFitri' && <IdulFitriSettingsForm />}
                        {activeTab === 'idulAdha' && <IdulAdhaSettingsForm />}
                        {activeTab === 'userManagement' && <UserManagementForm />}
                        {activeTab === 'backup' && <BackupSettingsForm />}
                        {activeTab === 'logs' && <LogViewer />}
                        {activeTab === 'network' && (
                            <div className="flex flex-col items-center justify-center h-full max-w-3xl mx-auto text-center mt-12 mb-10">
                                <div className="p-8 bg-white rounded-[2.5rem] shadow-2xl mb-8 relative group">
                                    {/* Dynamic QR Code */}
                                    <div className="w-48 h-48 bg-white flex items-center justify-center rounded-2xl p-4">
                                        <QRCode
                                            size={256}
                                            style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                                            value={(() => {
                                                const baseUrl = localIp.includes('.') && !localIp.startsWith('Error')
                                                    ? `http://${localIp}:1421/remote`
                                                    : 'http://localhost:1421/remote';
                                                const hasValidToken = remoteToken && remoteToken !== 'Memuat...' && !remoteToken.startsWith('Error');
                                                return hasValidToken ? `${baseUrl}?token=${encodeURIComponent(remoteToken)}` : baseUrl;
                                            })()}
                                            viewBox={`0 0 256 256`}
                                        />
                                    </div>
                                    <div className="absolute inset-0 border-4 border-[var(--color-accent)] rounded-[2.5rem] opacity-20 group-hover:opacity-100 transition-opacity"></div>
                                </div>

                                <h3 className="text-3xl font-bold mb-4 text-[var(--color-text-primary)]">
                                    Kontrol Smartphone
                                </h3>
                                <p className="text-lg text-[var(--color-text-secondary)] leading-relaxed mb-8 opacity-80">
                                    Scan QR Code di atas untuk mengubah nama masjid, alamat, logo,
                                    hingga tema secara instan melalui HP Anda.
                                </p>

                                <div className="flex flex-col gap-3 w-full pb-12">
                                    <div className="flex items-center justify-between p-4 bg-[var(--color-bg-secondary)] rounded-2xl border border-[var(--color-border)]">
                                        <span className="text-[var(--color-text-secondary)]">Alamat URL Remote</span>
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono font-bold text-[var(--color-accent)]">
                                                {localIp.startsWith('Error') ? 'TIDAK TERDETEKSI' : `http://${localIp}:1421/remote`}
                                            </span>
                                            <button onClick={fetchIp} className="p-1.5 rounded-lg bg-[var(--color-bg-primary)] hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-content)] transition-colors" title="Refresh Jaringan">
                                                <RefreshCw className="w-3 h-3" />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-2 p-4 bg-[var(--color-bg-secondary)] rounded-2xl border border-[var(--color-border)]">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[var(--color-text-secondary)]">PIN / Token Akses</span>
                                            <button
                                                onClick={() => copyToClipboard(remoteToken)}
                                                className="font-mono font-bold text-[var(--color-accent)] hover:text-[var(--color-text-primary)] transition-colors"
                                            >
                                                {remoteToken}
                                            </button>
                                        </div>
                                        <div className="flex items-center justify-between text-[10px] text-[var(--color-text-secondary)] opacity-60">
                                            <span className="flex items-center gap-1">
                                                <Zap className="w-2.5 h-2.5" />
                                                Scan QR Code di atas untuk login otomatis tanpa ketik token
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between p-4 bg-[var(--color-bg-secondary)] rounded-2xl border border-[var(--color-border)] text-sm">
                                        <div className="flex items-center gap-2 text-emerald-500">
                                            <Wifi className="w-4 h-4" />
                                            <span>Satu Jaringan WiFi</span>
                                        </div>
                                        <span className="text-[var(--color-text-secondary)] italic">Wajib Terhubung</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'remote_help' && (
                            <div className="flex flex-col gap-6 max-w-2xl mx-auto">
                                <h3 className="text-3xl font-bold mb-4 text-[var(--color-text-primary)]">
                                    Panduan Remote Android TV
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {[
                                        { key: 'D-Pad / Arrows', action: 'Navigasi Menu' },
                                        { key: 'OK / Enter', action: 'Pilih / Klik' },
                                        { key: 'Back / Backspace', action: 'Kembali / Tutup' },
                                        { key: 'Menu / M', action: 'Buka Pengaturan' },
                                        { key: 'C-G', action: 'Toggle Fullscreen' },
                                        { key: 'C-T', action: 'Toggle Settings' },
                                    ].map((item, i) => (
                                        <div key={i} className="flex items-center justify-between p-4 bg-[var(--color-bg-secondary)] rounded-2xl border border-[var(--color-border)]">
                                            <code className="px-2 py-1 bg-[var(--color-bg-primary)] rounded text-[var(--color-accent)] font-bold">{item.key}</code>
                                            <span className="text-[var(--color-text-secondary)]">{item.action}</span>
                                        </div>
                                    ))}
                                </div>
                                <p className="text-[var(--color-text-secondary)] italic text-center mt-6">
                                    Gunakan tombol remote dengan nyaman untuk mengontrol seluruh fitur aplikasi.
                                </p>
                            </div>
                        )}
                    </div>

                    {/* TV Remote Navigation Footer & Close Button */}
                    <div className="absolute bottom-0 left-0 right-0 p-3 sm:p-4 px-6 md:px-8 bg-[var(--color-bg-secondary)]/95 backdrop-blur-md border-t border-[var(--color-border)] flex items-center justify-between z-30 shadow-2xl">
                        <div className="hidden sm:flex items-center gap-4 text-xs font-semibold text-[var(--color-text-secondary)]">
                            <div className="flex items-center gap-1.5">
                                <span className="px-2 py-0.5 rounded bg-[var(--color-bg-primary)] border border-[var(--color-border)] font-mono font-bold text-[var(--color-accent)]">⬆ ⬇ D-Pad</span>
                                <span>Pindah Menu</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="px-2 py-0.5 rounded bg-[var(--color-bg-primary)] border border-[var(--color-border)] font-mono font-bold text-[var(--color-accent)]">OK</span>
                                <span>Pilih</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="px-2 py-0.5 rounded bg-[var(--color-bg-primary)] border border-[var(--color-border)] font-mono font-bold text-[var(--color-accent)]">➡</span>
                                <span>Masuk Form</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="px-2 py-0.5 rounded bg-[var(--color-bg-primary)] border border-[var(--color-border)] font-mono font-bold text-[var(--color-accent)]">BACK</span>
                                <span>Kembali / Tutup</span>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 ml-auto">
                            <button
                                onClick={onClose}
                                className="flex items-center gap-2 px-6 py-2.5 bg-[var(--color-bg-primary)] hover:bg-[var(--color-accent)] text-[var(--color-text-primary)] hover:text-[var(--color-accent-content)] rounded-xl border border-[var(--color-border)] shadow-lg transition-all duration-300 font-bold tracking-wider text-sm focus:ring-2 focus:ring-[var(--color-accent)]"
                            >
                                <X className="w-4 h-4" />
                                <span>TUTUP</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SettingsModal;
