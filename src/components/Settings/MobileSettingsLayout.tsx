import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import {
    X, Palette, Settings as SettingsIcon, Wifi, Layout, Clock, Image,
    Presentation, Volume2, Calendar, RefreshCw, Zap, Moon, Monitor,
    Activity, Users, LogOut, Radio, Download, Wallet,
    ChevronRight, Home, BookOpen, Star, Wrench, ChevronUp, ChevronDown,
    Keyboard, Tv, Sparkles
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
import { SettingsTab } from '../../types/authTypes';
import { LayoutPosition } from '../../types/layout';
import { PrayerSettings, PrayerCorrections } from '../../types/prayerSettings';
import { moveFocus } from '../../utils/spatialNavigation';

type Tab = string;

interface MobileSettingsLayoutProps {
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

// ============================================================================
// Category definitions — 5 High-Contrast Bottom Tabs, each with Sub-Tabs
// ============================================================================
const MOBILE_CATEGORIES = [
    {
        id: 'masjid',
        label: 'Masjid',
        icon: Home,
        color: 'text-emerald-400',
        activeBg: 'bg-emerald-500/25',
        activeBorder: 'border-emerald-400',
        badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
        glow: 'rgba(16, 185, 129, 0.45)',
        tabs: [
            { id: 'brand', label: 'Identitas Masjid', icon: Image },
            { id: 'masjidQr', label: 'QR Infaq Digital', icon: Radio },
            { id: 'onlineFinance', label: 'Keuangan Online', icon: Wallet },
        ],
    },
    {
        id: 'sholat',
        label: 'Sholat',
        icon: BookOpen,
        color: 'text-sky-400',
        activeBg: 'bg-sky-500/25',
        activeBorder: 'border-sky-400',
        badgeBg: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
        glow: 'rgba(56, 189, 248, 0.45)',
        tabs: [
            { id: 'prayer', label: 'Waktu Sholat', icon: Clock },
            { id: 'audio', label: 'Audio Sholat', icon: Volume2 },
            { id: 'customAudio', label: 'Audio Kustom', icon: Radio },
        ],
    },
    {
        id: 'tampilan',
        label: 'Tampilan',
        icon: Palette,
        color: 'text-purple-400',
        activeBg: 'bg-purple-500/25',
        activeBorder: 'border-purple-400',
        badgeBg: 'bg-purple-500/20 text-purple-300 border-purple-400/40',
        glow: 'rgba(192, 132, 252, 0.45)',
        tabs: [
            { id: 'themes', label: 'Tema Visual', icon: Palette },
            { id: 'layout', label: 'Tata Letak', icon: Layout },
            { id: 'clock', label: 'Gaya Jam', icon: Clock },
            { id: 'overlayText', label: 'Overlay Text', icon: Monitor },
            { id: 'slides', label: 'Slideshow', icon: Image },
            { id: 'info', label: 'Kartu Info', icon: Presentation },
            { id: 'media', label: 'Galeri Media', icon: Image },
            { id: 'standbySlideshow', label: 'Mode Standby', icon: Monitor },
        ],
    },
    {
        id: 'acara',
        label: 'Acara',
        icon: Star,
        color: 'text-amber-400',
        activeBg: 'bg-amber-500/25',
        activeBorder: 'border-amber-400',
        badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
        glow: 'rgba(251, 191, 36, 0.45)',
        tabs: [
            { id: 'jumat', label: "Jum'at", icon: Calendar },
            { id: 'ramadhan', label: 'Ramadhan', icon: Moon },
            { id: 'idulFitri', label: 'Idul Fitri', icon: Moon },
            { id: 'idulAdha', label: 'Idul Adha', icon: Moon },
            { id: 'state', label: 'State Machine', icon: Activity },
            { id: 'live', label: 'Live Mode', icon: Radio },
            { id: 'switches', label: 'Hardware Saklar', icon: Zap },
        ],
    },
    {
        id: 'sistem',
        label: 'Sistem',
        icon: Wrench,
        color: 'text-teal-400',
        activeBg: 'bg-teal-500/25',
        activeBorder: 'border-teal-400',
        badgeBg: 'bg-teal-500/20 text-teal-300 border-teal-400/40',
        glow: 'rgba(45, 212, 191, 0.45)',
        tabs: [
            { id: 'network', label: 'Remote & Jaringan', icon: Wifi },
            { id: 'userManagement', label: 'Kelola Admin', icon: Users },
            { id: 'backup', label: 'Data & Backup', icon: Download },
            { id: 'logs', label: 'Log Aktivitas', icon: Activity },
            { id: 'remote_help', label: 'Panduan Remote', icon: Keyboard },
        ],
    },
];

// ============================================================================
// Tab Content Renderer
// ============================================================================
function TabContent({
    activeTab,
    currentTheme, onSelectTheme,
    currentLayout, onSelectLayout,
    prayerSettings, prayerCorrections,
    onPrayerSettingsChange, onPrayerCorrectionsChange,
}: {
    activeTab: Tab;
    currentTheme: string; onSelectTheme: (t: string) => void;
    currentLayout: LayoutPosition; onSelectLayout: (l: LayoutPosition) => void;
    prayerSettings: PrayerSettings; prayerCorrections: PrayerCorrections;
    onPrayerSettingsChange: (s: PrayerSettings) => void;
    onPrayerCorrectionsChange: (c: PrayerCorrections) => void;
}) {
    const { settings: appStateSettings, setSettings: setAppStateSettings } = useAppState();
    const [localIp, setLocalIp] = useState('Memuat...');
    const [remoteToken, setRemoteToken] = useState('Memuat...');

    const fetchNetwork = useCallback(() => {
        setLocalIp('Memuat...');
        invoke<string>('get_local_ip').then(ip => setLocalIp(ip.trim())).catch(() => setLocalIp('Error'));
        setRemoteToken('Memuat...');
        invoke<string>('get_remote_token').then(t => setRemoteToken(t.trim())).catch(() => setRemoteToken('Error'));
    }, []);

    useEffect(() => { if (activeTab === 'network') fetchNetwork(); }, [activeTab, fetchNetwork]);

    switch (activeTab) {
        case 'brand': return <BrandSettingsForm />;
        case 'clock': return <ClockSettingsForm />;
        case 'onlineFinance': return <OnlineFinanceSettingsForm />;
        case 'masjidQr': return <MasjidQrSettingsForm settings={appStateSettings} onSettingsChange={setAppStateSettings} />;
        case 'audio': return <AudioSettingsForm />;
        case 'customAudio': return <CustomAudioSettingsForm />;
        case 'live': return <LiveSettingsForm />;
        case 'jumat': return <JumatSettingsForm />;
        case 'media': return <MediaSettingsForm />;
        case 'themes': return <ThemeSelector currentTheme={currentTheme} onSelectTheme={onSelectTheme} />;
        case 'layout': return <LayoutSelector currentLayout={currentLayout} onSelectLayout={onSelectLayout} />;
        case 'prayer': return <PrayerSettingsForm settings={prayerSettings} corrections={prayerCorrections} onSettingsChange={onPrayerSettingsChange} onCorrectionsChange={onPrayerCorrectionsChange} />;
        case 'state': return <AppStateSettingsForm />;
        case 'info': return <InfoSettingsForm />;
        case 'overlayText': return <OverlayTextSettingsForm />;
        case 'slides': return <SlideSettingsForm />;
        case 'standbySlideshow': return <StandbySettingsForm />;
        case 'switches': return <SwitchSettingsForm />;
        case 'ramadhan': return <RamadhanSettingsForm />;
        case 'idulFitri': return <IdulFitriSettingsForm />;
        case 'idulAdha': return <IdulAdhaSettingsForm />;
        case 'userManagement': return <UserManagementForm />;
        case 'backup': return <BackupSettingsForm />;
        case 'logs': return <LogViewer />;
        case 'network': return (
            <div className="flex flex-col items-center gap-6 py-4">
                <div className="p-6 bg-white rounded-3xl shadow-xl">
                    <div className="w-44 h-44 flex items-center justify-center">
                        <QRCode
                            size={256}
                            style={{ height: 'auto', maxWidth: '100%', width: '100%' }}
                            value={(() => {
                                const baseUrl = localIp.includes('.') && !localIp.startsWith('Error')
                                    ? `http://${localIp}:1421/remote`
                                    : 'http://localhost:1421/remote';
                                const hasValidToken = remoteToken && remoteToken !== 'Memuat...' && !remoteToken.startsWith('Error');
                                return hasValidToken ? `${baseUrl}?token=${encodeURIComponent(remoteToken)}` : baseUrl;
                            })()}
                            viewBox="0 0 256 256"
                        />
                    </div>
                </div>
                <h3 className="text-2xl font-bold text-[var(--color-text-primary)]">Remote Control</h3>
                <p className="text-sm text-[var(--color-text-secondary)] text-center px-4 opacity-80">
                    Scan QR untuk mengontrol tampilan dari smartphone Anda di jaringan yang sama.
                </p>
                <div className="w-full space-y-3 px-2">
                    <div className="flex items-center justify-between p-4 bg-[var(--color-bg-secondary)] rounded-2xl border border-[var(--color-border)]">
                        <span className="text-sm text-[var(--color-text-secondary)]">URL Remote</span>
                        <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-xs text-[var(--color-accent)]">
                                {localIp.startsWith('Error') ? 'Tidak Terdeteksi' : `http://${localIp}:1421/remote`}
                            </span>
                            <button onClick={fetchNetwork} className="p-1.5 rounded-lg bg-[var(--color-bg-primary)] hover:bg-[var(--color-accent)] hover:text-white transition-colors">
                                <RefreshCw className="w-3 h-3" />
                            </button>
                        </div>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-[var(--color-bg-secondary)] rounded-2xl border border-[var(--color-border)]">
                        <span className="text-sm text-[var(--color-text-secondary)]">Token Akses</span>
                        <span className="font-mono font-bold text-[var(--color-accent)]">{remoteToken}</span>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-emerald-500/10 rounded-2xl border border-emerald-500/30">
                        <div className="flex items-center gap-2 text-emerald-400">
                            <Wifi className="w-4 h-4" />
                            <span className="text-sm font-semibold">Satu Jaringan WiFi — Wajib</span>
                        </div>
                    </div>
                </div>
            </div>
        );
        case 'remote_help': return (
            <div className="flex flex-col gap-6 max-w-2xl mx-auto py-4">
                <div className="text-center">
                    <h3 className="text-2xl sm:text-3xl font-black mb-2 text-[var(--color-text-primary)]">
                        Panduan Remote Android TV & TV Box
                    </h3>
                    <p className="text-sm text-[var(--color-text-secondary)] opacity-80">
                        Gunakan tombol remote D-Pad untuk bernavigasi dengan cepat dan nyaman di seluruh pengaturan.
                    </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {[
                        { key: '⬆ ⬇ ⬅ ➡ D-Pad', action: 'Navigasi Menu, Sub-Menu & Form' },
                        { key: 'OK / Enter', action: 'Pilih Kategori / Sub-Menu' },
                        { key: 'Back / Backspace', action: 'Kembali ke Sub-Menu / Tutup' },
                        { key: 'Menu / M', action: 'Buka Pengaturan Langsung' },
                        { key: 'Ctrl + G', action: 'Minimize Layar' },
                        { key: 'Ctrl + D', action: 'Menu Debug & Preview' },
                    ].map((item, i) => (
                        <div key={i} className="flex items-center justify-between p-4 bg-[#141e33] rounded-2xl border border-slate-700/80 shadow-md">
                            <code className="px-3 py-1.5 bg-slate-900 rounded-xl text-amber-400 font-mono font-black text-sm border border-amber-400/30">{item.key}</code>
                            <span className="text-slate-200 font-bold text-sm">{item.action}</span>
                        </div>
                    ))}
                </div>
            </div>
        );
        default: return (
            <div className="flex items-center justify-center h-40 text-[var(--color-text-secondary)] opacity-40">
                Pilih menu dari daftar di bawah
            </div>
        );
    }
}

// ============================================================================
// MobileSettingsLayout — Main Component with Enhanced D-Pad Support
// ============================================================================
const MobileSettingsLayout = ({
    onClose,
    currentTheme, onSelectTheme,
    currentLayout, onSelectLayout,
    prayerSettings, prayerCorrections,
    onPrayerSettingsChange, onPrayerCorrectionsChange,
}: MobileSettingsLayoutProps) => {
    const { currentUser, hasAccess, logout } = useAuth();

    // State
    const [activeCategoryId, setActiveCategoryId] = useState('masjid');
    const [activeTab, setActiveTab] = useState('brand');
    const [subMenuOpen, setSubMenuOpen] = useState(true); // Always open by default on TV for seamless sub-menu access

    const containerRef = useRef<HTMLDivElement>(null);
    const subMenuRef = useRef<HTMLDivElement>(null);
    const bottomBarRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const activeSubTabRef = useRef<HTMLButtonElement>(null);

    const filteredCategories = useMemo(() => {
        return MOBILE_CATEGORIES.map(cat => ({
            ...cat,
            tabs: cat.tabs.filter(t => hasAccess(t.id as SettingsTab)),
        })).filter(cat => cat.tabs.length > 0);
    }, [currentUser, hasAccess]);

    const activeCategory = filteredCategories.find(c => c.id === activeCategoryId) ?? filteredCategories[0];

    const activeTabLabel = useMemo(() => {
        for (const cat of filteredCategories) {
            const found = cat.tabs.find(t => t.id === activeTab);
            if (found) return found.label;
        }
        return 'Pengaturan';
    }, [filteredCategories, activeTab]);

    const handleCategorySelect = useCallback((catId: string) => {
        setActiveCategoryId(catId);
        setSubMenuOpen(true);
        const cat = filteredCategories.find(c => c.id === catId);
        if (cat && cat.tabs.length > 0) {
            // Check if current active tab is already in this category
            const alreadyHasTab = cat.tabs.some(t => t.id === activeTab);
            if (!alreadyHasTab) {
                setActiveTab(cat.tabs[0].id);
            }
        }
    }, [filteredCategories, activeTab]);

    const handleSubTabSelect = useCallback((tabId: string) => {
        setActiveTab(tabId);
        contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }, []);

    // Initial focus on open: focus current active sub-tab for instant D-Pad readiness
    useEffect(() => {
        const timer = setTimeout(() => {
            const target = activeSubTabRef.current || bottomBarRef.current?.querySelector<HTMLElement>('[data-nav="bottom-tab"][data-active="true"]');
            target?.focus();
        }, 150);
        return () => clearTimeout(timer);
    }, []);

    // Scroll active sub-tab into view when active tab changes
    useEffect(() => {
        activeSubTabRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }, [activeTab]);

    // Enhanced TV D-Pad & Remote Keyboard Navigation with strict zone control
    const handleLayoutKeyDown = useCallback((e: React.KeyboardEvent) => {
        const active = document.activeElement as HTMLElement | null;
        const isInput = active?.tagName === 'INPUT' || active?.tagName === 'TEXTAREA' || (active as any)?.isContentEditable;
        const isNumberInput = active?.tagName === 'INPUT' && (active as HTMLInputElement).type === 'number';

        // ── 1. ESCAPE / BACKSPACE (Hierarchical Back Navigation) ──
        if (e.key === 'Escape' || e.key === 'Backspace') {
            if (isInput && e.key === 'Backspace') {
                return; // Let normal deletion work inside inputs
            }

            e.preventDefault();
            e.stopPropagation();

            const isInsideContent = contentRef.current?.contains(active);
            const isInsideSubMenu = subMenuRef.current?.contains(active);

            if (isInsideContent) {
                // Return from content form back to active sub-tab
                const subBtn = subMenuRef.current?.querySelector<HTMLElement>('[data-nav="sub-tab"][data-active="true"]')
                    || subMenuRef.current?.querySelector<HTMLElement>('[data-nav="sub-tab"]');
                if (subBtn) {
                    subBtn.focus();
                    subBtn.scrollIntoView({ behavior: 'auto', inline: 'center' });
                }
            } else if (isInsideSubMenu) {
                // Return from sub-menu back to active category tab in bottom bar
                const catBtn = bottomBarRef.current?.querySelector<HTMLElement>('[data-nav="bottom-tab"][data-active="true"]');
                catBtn?.focus();
            } else {
                // From bottom bar, close button, or anywhere else: Close Settings modal
                onClose();
            }
            return;
        }

        // ── 2. BOTTOM CATEGORY BAR ZONE ──
        const isBottomTab = active?.getAttribute('data-nav') === 'bottom-tab' || bottomBarRef.current?.contains(active);
        if (isBottomTab) {
            const bottomButtons = Array.from(bottomBarRef.current?.querySelectorAll<HTMLElement>('[data-nav="bottom-tab"]') || []);
            const currentIndex = active ? bottomButtons.indexOf(active) : -1;

            if (e.key === 'ArrowRight') {
                e.preventDefault();
                e.stopPropagation();
                const nextIndex = (currentIndex + 1) % bottomButtons.length;
                const nextBtn = bottomButtons[nextIndex];
                if (nextBtn) {
                    nextBtn.focus();
                    const nextCatId = nextBtn.getAttribute('data-cat-id');
                    if (nextCatId) handleCategorySelect(nextCatId);
                }
                return;
            }

            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                e.stopPropagation();
                const prevIndex = (currentIndex - 1 + bottomButtons.length) % bottomButtons.length;
                const prevBtn = bottomButtons[prevIndex];
                if (prevBtn) {
                    prevBtn.focus();
                    const prevCatId = prevBtn.getAttribute('data-cat-id');
                    if (prevCatId) handleCategorySelect(prevCatId);
                }
                return;
            }

            if (e.key === 'ArrowUp') {
                e.preventDefault();
                e.stopPropagation();
                // Move focus directly up into active sub-tab
                const subBtn = subMenuRef.current?.querySelector<HTMLElement>('[data-nav="sub-tab"][data-active="true"]')
                    || subMenuRef.current?.querySelector<HTMLElement>('[data-nav="sub-tab"]');
                if (subBtn) {
                    subBtn.focus();
                    subBtn.scrollIntoView({ behavior: 'auto', inline: 'center' });
                }
                return;
            }

            if (e.key === 'ArrowDown') {
                // Already at bottom bar, stay here
                e.preventDefault();
                e.stopPropagation();
                return;
            }

            if (e.key === 'Enter') {
                e.preventDefault();
                e.stopPropagation();
                const catId = active?.getAttribute('data-cat-id');
                if (catId) handleCategorySelect(catId);
                const subBtn = subMenuRef.current?.querySelector<HTMLElement>('[data-nav="sub-tab"][data-active="true"]')
                    || subMenuRef.current?.querySelector<HTMLElement>('[data-nav="sub-tab"]');
                subBtn?.focus();
                return;
            }
        }

        // ── 3. SUB-MENU BAR ZONE ──
        const isSubTab = active?.getAttribute('data-nav') === 'sub-tab' || subMenuRef.current?.contains(active);
        if (isSubTab) {
            const subButtons = Array.from(subMenuRef.current?.querySelectorAll<HTMLElement>('[data-nav="sub-tab"]') || []);
            const currentIndex = active ? subButtons.indexOf(active) : -1;

            if (e.key === 'ArrowRight') {
                e.preventDefault();
                e.stopPropagation();
                const nextIndex = (currentIndex + 1) % subButtons.length;
                const nextBtn = subButtons[nextIndex];
                if (nextBtn) {
                    nextBtn.focus();
                    nextBtn.scrollIntoView({ behavior: 'auto', inline: 'center' });
                    const nextTabId = nextBtn.getAttribute('data-tab-id');
                    if (nextTabId) handleSubTabSelect(nextTabId);
                }
                return;
            }

            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                e.stopPropagation();
                const prevIndex = (currentIndex - 1 + subButtons.length) % subButtons.length;
                const prevBtn = subButtons[prevIndex];
                if (prevBtn) {
                    prevBtn.focus();
                    prevBtn.scrollIntoView({ behavior: 'auto', inline: 'center' });
                    const prevTabId = prevBtn.getAttribute('data-tab-id');
                    if (prevTabId) handleSubTabSelect(prevTabId);
                }
                return;
            }

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                e.stopPropagation();
                // Move focus down to bottom active category tab
                const catBtn = bottomBarRef.current?.querySelector<HTMLElement>('[data-nav="bottom-tab"][data-active="true"]');
                catBtn?.focus();
                return;
            }

            if (e.key === 'ArrowUp') {
                e.preventDefault();
                e.stopPropagation();
                // Move focus up into first focusable element of content
                const firstContentFocusable = contentRef.current?.querySelector<HTMLElement>(
                    'button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]'
                );
                if (firstContentFocusable) {
                    firstContentFocusable.focus();
                    firstContentFocusable.scrollIntoView({ behavior: 'auto', block: 'nearest' });
                }
                return;
            }
        }

        // ── 4. HEADER ZONE (CLOSE & LOGOUT BUTTONS) ──
        const isCloseBtn = active?.getAttribute('data-nav') === 'close-btn';
        if (isCloseBtn) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                e.stopPropagation();
                const firstContentFocusable = contentRef.current?.querySelector<HTMLElement>(
                    'button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]'
                );
                if (firstContentFocusable) {
                    firstContentFocusable.focus();
                    firstContentFocusable.scrollIntoView({ behavior: 'auto', block: 'nearest' });
                }
                return;
            }
            if (e.key === 'ArrowLeft') {
                const logoutBtn = containerRef.current?.querySelector<HTMLElement>('button[title*="Keluar"]');
                if (logoutBtn && logoutBtn !== active) {
                    e.preventDefault();
                    e.stopPropagation();
                    logoutBtn.focus();
                    return;
                }
            }
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                e.stopPropagation();
                return;
            }
        }

        // ── 5. CONTENT FORM ZONE ──
        const isInsideContent = contentRef.current?.contains(active);
        if (isInsideContent) {
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                e.stopPropagation();
                const moved = moveFocus('up', contentRef.current);
                if (!moved) {
                    // Reached the top of the form, transition to Close button
                    const closeBtn = containerRef.current?.querySelector<HTMLElement>('[data-nav="close-btn"]');
                    if (closeBtn) {
                        closeBtn.focus();
                    }
                }
                return;
            }

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                e.stopPropagation();
                const moved = moveFocus('down', contentRef.current);
                if (!moved) {
                    // Reached the bottom of the form, transition to active sub-tab
                    const subBtn = subMenuRef.current?.querySelector<HTMLElement>('[data-nav="sub-tab"][data-active="true"]')
                        || subMenuRef.current?.querySelector<HTMLElement>('[data-nav="sub-tab"]');
                    if (subBtn) {
                        subBtn.focus();
                        subBtn.scrollIntoView({ behavior: 'auto', inline: 'center' });
                    }
                }
                return;
            }

            if (e.key === 'ArrowLeft') {
                if (isInput && !isNumberInput) {
                    const inputEl = active as HTMLInputElement;
                    // Only navigate left if caret is at index 0
                    if (inputEl.selectionStart !== 0 || inputEl.selectionEnd !== 0) {
                        return; // Allow cursor movement inside text
                    }
                }
                e.preventDefault();
                e.stopPropagation();
                moveFocus('left', contentRef.current);
                return;
            }

            if (e.key === 'ArrowRight') {
                if (isInput && !isNumberInput) {
                    const inputEl = active as HTMLInputElement;
                    // Only navigate right if caret is at the end
                    const len = inputEl.value?.length || 0;
                    if (inputEl.selectionStart !== len || inputEl.selectionEnd !== len) {
                        return; // Allow cursor movement inside text
                    }
                }
                e.preventDefault();
                e.stopPropagation();
                moveFocus('right', contentRef.current);
                return;
            }
        }

        // ── 6. FALLBACK (IF FOCUS WAS UNSET OR LOST) ──
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
            e.preventDefault();
            e.stopPropagation();
            const subBtn = subMenuRef.current?.querySelector<HTMLElement>('[data-nav="sub-tab"][data-active="true"]')
                || bottomBarRef.current?.querySelector<HTMLElement>('[data-nav="bottom-tab"][data-active="true"]');
            subBtn?.focus();
        }
    }, [handleCategorySelect, handleSubTabSelect, onClose]);

    return (
        <div
            ref={containerRef}
            onKeyDown={handleLayoutKeyDown}
            className="fixed inset-0 z-[10000] flex flex-col bg-[var(--color-bg-primary)] animate-fade-in outline-none"
            tabIndex={-1}
        >

            {/* ── HEADER ─────────────────────────────────────────── */}
            <div className="flex-none flex items-center justify-between px-5 sm:px-8 pt-4 pb-3 border-b border-[var(--color-border)] bg-[var(--color-bg-secondary)] shadow-sm">
                <div className="flex items-center gap-3.5 min-w-0">
                    <div className="p-2.5 bg-[var(--color-accent)]/20 rounded-2xl border border-[var(--color-accent)]/30 shadow-inner">
                        <SettingsIcon className="w-6 h-6 text-[var(--color-accent)] shrink-0 animate-spin-slow" />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <span className="text-[11px] sm:text-xs uppercase tracking-widest text-[var(--color-text-secondary)] opacity-75 font-extrabold">
                                PENGATURAN DISPLAY JWS
                            </span>
                            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black bg-amber-500/15 text-amber-300 border border-amber-400/30">
                                <Tv className="w-3 h-3" />
                                ANDROID TV / D-PAD
                            </span>
                        </div>
                        <h2 className="text-lg sm:text-xl font-black text-[var(--color-text-primary)] truncate leading-tight tracking-wide">
                            {activeTabLabel}
                        </h2>
                    </div>
                </div>

                <div className="flex items-center gap-3 flex-none">
                    {currentUser && (
                        <button
                            onClick={() => { logout(); onClose(); }}
                            tabIndex={0}
                            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-red-300 bg-red-500/15 border border-red-500/30 hover:bg-red-500/25 active:scale-95 transition-all focus:outline-none focus:ring-4 focus:ring-amber-400"
                            title="Keluar dari akun admin"
                        >
                            <LogOut className="w-4 h-4" />
                            <span className="hidden sm:inline">{currentUser.username}</span>
                        </button>
                    )}
                    <button
                        onClick={onClose}
                        tabIndex={0}
                        data-nav="close-btn"
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-sm sm:text-base bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-accent-content)] shadow-lg shadow-[var(--color-accent)]/40 active:scale-95 transition-all focus:outline-none focus:ring-4 focus:ring-amber-400 cursor-pointer"
                    >
                        <X className="w-5 h-5" />
                        <span>TUTUP</span>
                    </button>
                </div>
            </div>

            {/* ── CONTENT AREA ───────────────────────────────────── */}
            <div
                ref={contentRef}
                className="flex-1 overflow-y-auto overscroll-contain custom-scrollbar relative"
                style={{ WebkitOverflowScrolling: 'touch' } as React.CSSProperties}
            >
                <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto pb-12">
                    <TabContent
                        activeTab={activeTab}
                        currentTheme={currentTheme} onSelectTheme={onSelectTheme}
                        currentLayout={currentLayout} onSelectLayout={onSelectLayout}
                        prayerSettings={prayerSettings} prayerCorrections={prayerCorrections}
                        onPrayerSettingsChange={onPrayerSettingsChange}
                        onPrayerCorrectionsChange={onPrayerCorrectionsChange}
                    />
                </div>
            </div>

            {/* ── BAR SUB MENU (Elevated, Distinct High-Contrast Navy Layer) ────────────────────────────────── */}
            {subMenuOpen && activeCategory && (
                <div
                    ref={subMenuRef}
                    className="flex-none bg-[#121c32] border-t-2 border-b-2 border-slate-600/70 shadow-[0_-8px_30px_rgba(0,0,0,0.5)] z-20 transition-all duration-200"
                >
                    <div className="flex items-center justify-between px-5 sm:px-8 pt-3 pb-2">
                        <div className="flex items-center gap-3">
                            <span className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs sm:text-sm font-black uppercase tracking-widest border shadow-sm ${activeCategory.badgeBg}`}>
                                <Sparkles className="w-3.5 h-3.5" />
                                {activeCategory.label}
                            </span>
                            <span className="text-[11px] sm:text-xs font-bold text-slate-300 hidden md:inline">
                                Sub-Menu Pilihan (Gunakan D-Pad ⬅ ➡ untuk memilih)
                            </span>
                        </div>

                        <div className="flex items-center gap-2">
                            <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 hidden sm:inline">
                                ⬆ Masuk Form • ⬇ Menu Utama
                            </span>
                            <button
                                onClick={() => setSubMenuOpen(prev => !prev)}
                                tabIndex={0}
                                className="p-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-600/50 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-400"
                                title="Sembunyikan / Tampilkan Sub Menu"
                            >
                                <ChevronDown className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    <div className="overflow-x-auto px-4 sm:px-6 pb-3.5 custom-scrollbar">
                        <div className="flex gap-2.5 sm:gap-3 min-w-max items-center">
                            {activeCategory.tabs.map(tab => {
                                const Icon = tab.icon;
                                const isActive = activeTab === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        ref={isActive ? activeSubTabRef : null}
                                        onClick={() => handleSubTabSelect(tab.id)}
                                        data-nav="sub-tab"
                                        data-tab-id={tab.id}
                                        data-active={isActive ? "true" : "false"}
                                        tabIndex={0}
                                        className={`
                                            flex items-center gap-2.5 px-5 py-2.5 sm:px-6 sm:py-3 rounded-2xl border transition-all whitespace-nowrap text-sm sm:text-base font-extrabold outline-none cursor-pointer
                                            ${isActive
                                                ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 text-white border-2 border-blue-300 shadow-[0_0_20px_rgba(59,130,246,0.6)] scale-105 z-10'
                                                : 'bg-[#1a2948] hover:bg-[#253966] text-slate-100 hover:text-white border-slate-500/50 shadow-sm'
                                            }
                                            focus:outline-none focus:ring-4 focus:ring-amber-400 focus:border-amber-400 focus:scale-110 focus:z-30 focus:shadow-[0_0_25px_rgba(251,191,36,0.95)]
                                        `}
                                    >
                                        <Icon className={`w-5 h-5 sm:w-6 sm:h-6 shrink-0 ${isActive ? 'text-white' : 'text-slate-300'}`} />
                                        <span>{tab.label}</span>
                                        {isActive && <ChevronRight className="w-4 h-4 text-blue-200 shrink-0 ml-0.5" />}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            {/* ── BAR MENU TAB BAWAH (Deep Solid High-Contrast Anchor #060913) ────────────────────────────── */}
            <div
                ref={bottomBarRef}
                className="flex-none border-t-2 border-slate-700/80 bg-[#060913] shadow-[0_-12px_30px_rgba(0,0,0,0.85)] z-30"
            >
                <div className="flex items-stretch justify-around px-2 sm:px-6 py-2 sm:py-3 min-h-[82px] sm:min-h-[92px]">
                    {filteredCategories.map(cat => {
                        const Icon = cat.icon;
                        const isActive = activeCategoryId === cat.id;
                        const hasActiveTab = cat.tabs.some(t => t.id === activeTab);

                        return (
                            <button
                                key={cat.id}
                                onClick={() => handleCategorySelect(cat.id)}
                                data-nav="bottom-tab"
                                data-cat-id={cat.id}
                                data-active={isActive ? "true" : "false"}
                                tabIndex={0}
                                className={`
                                    flex-1 flex flex-col items-center justify-center gap-1 py-1 px-1 sm:px-2 rounded-2xl transition-all duration-150 relative outline-none group cursor-pointer
                                    ${isActive ? 'scale-100' : 'hover:bg-slate-800/40'}
                                    focus:outline-none focus:ring-4 focus:ring-amber-400 focus:border-amber-400 focus:scale-110 focus:z-40 focus:shadow-[0_0_28px_rgba(251,191,36,1)]
                                `}
                            >
                                {/* Active Glowing Top Pill Indicator */}
                                {isActive && (
                                    <span
                                        className="w-12 sm:w-16 h-1 sm:h-1.5 rounded-full mb-1 transition-all"
                                        style={{
                                            backgroundColor: 'currentColor',
                                            color: cat.color.replace('text-', ''),
                                            boxShadow: `0 0 14px ${cat.glow}`
                                        }}
                                    />
                                )}

                                {/* High-Contrast Icon Container with Enlarged Icons */}
                                <div
                                    className={`
                                        w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center transition-all duration-200 relative
                                        ${isActive
                                            ? `${cat.activeBg} border-2 ${cat.activeBorder} text-white shadow-lg scale-105`
                                            : 'bg-slate-800/80 border border-slate-700/80 text-slate-200 group-hover:text-white group-hover:bg-slate-700/80 group-hover:border-slate-500 shadow-sm'
                                        }
                                    `}
                                    style={isActive ? { boxShadow: `0 0 20px ${cat.glow}` } : {}}
                                >
                                    <Icon className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 transition-transform group-hover:scale-105" />

                                    {/* Sub-tab active indicator dot */}
                                    {hasActiveTab && !isActive && (
                                        <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-amber-400 border-2 border-[#060913] shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
                                    )}
                                </div>

                                {/* Enlarged & Bold Menu Text Label */}
                                <span
                                    className={`
                                        text-xs sm:text-sm font-black uppercase tracking-wider leading-none mt-1 transition-colors
                                        ${isActive
                                            ? 'text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]'
                                            : 'text-slate-300 group-hover:text-white'
                                        }
                                    `}
                                >
                                    {cat.label}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Sub Menu Closed Expander Bar (shown only when collapsed) */}
                {!subMenuOpen && (
                    <div className="flex justify-center pb-2">
                        <button
                            onClick={() => setSubMenuOpen(true)}
                            tabIndex={0}
                            className="flex items-center gap-1.5 px-4 py-1 rounded-full text-xs font-bold text-amber-300 bg-amber-500/15 border border-amber-400/30 hover:bg-amber-500/25 transition-all focus:outline-none focus:ring-2 focus:ring-amber-400"
                        >
                            <ChevronUp className="w-3.5 h-3.5" />
                            <span>Buka Sub-Menu ({activeCategory.label})</span>
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default MobileSettingsLayout;
