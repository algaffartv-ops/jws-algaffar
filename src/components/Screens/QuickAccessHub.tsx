import { useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import QRCode from 'react-qr-code';
import {
    Settings,
    QrCode,
    Power,
    Palette,
    Layout,
    Radio,
    Wallet,
    Moon,
    Home,
    Terminal,
    LogOut,
    Smartphone,
    X,
    ArrowLeft,
    CheckCircle2,
} from 'lucide-react';
import { AppState } from '../../types/appState';
import { useAppState } from '../../contexts/AppStateContext';
import { useAuth } from '../../contexts/AuthContext';

interface QuickAccessHubProps {
    isOpen: boolean;
    onClose: () => void;
    currentState: AppState;
    currentTheme: string;
    currentLayout: string;
    onOpenSettings: () => void;
    onOpenDebug: () => void;
    onRandomTheme: () => void;
    onRandomLayout: () => void;
    onForceState: (state: AppState) => void;
    onResetStandby: () => void;
}

type SubOverlay = 'none' | 'remote_qr' | 'relay_control';

const QuickAccessHub = ({
    isOpen,
    onClose,
    currentState,
    currentTheme,
    currentLayout,
    onOpenSettings,
    onOpenDebug,
    onRandomTheme,
    onRandomLayout,
    onForceState,
    onResetStandby,
}: QuickAccessHubProps) => {
    const { settings } = useAppState();
    const { currentUser, logout } = useAuth();
    const [subOverlay, setSubOverlay] = useState<SubOverlay>('none');
    const [localIp, setLocalIp] = useState<string>('127.0.0.1');
    const [remoteToken, setRemoteToken] = useState<string>('');
    const [relayStates, setRelayStates] = useState<Record<number, boolean>>({});
    const [relayStatusMsg, setRelayStatusMsg] = useState<string | null>(null);

    useEffect(() => {
        if (!isOpen) {
            setSubOverlay('none');
            return;
        }
        invoke<string>('get_local_ip').then(setLocalIp).catch(() => {});
        invoke<string>('get_remote_token').then(setRemoteToken).catch(() => {});
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                if (subOverlay !== 'none') setSubOverlay('none');
                else onClose();
            }
        };
        window.addEventListener('keydown', handleKey, true);
        return () => window.removeEventListener('keydown', handleKey, true);
    }, [isOpen, subOverlay, onClose]);

    if (!isOpen) return null;

    const remoteUrl = `http://${localIp}:1421/remote${remoteToken ? `?token=${encodeURIComponent(remoteToken)}` : ''}`;

    const handleToggleRelay = async (pin: number) => {
        const nextStatus = !relayStates[pin];
        const sw = settings.switches;
        try {
            await invoke('control_relay', {
                pin,
                status: nextStatus,
                mode: sw?.relayMode || 'serial',
                ip: sw?.relayIp || '192.168.1.50',
                port: sw?.usbPort || '/dev/ttyUSB0',
                baud: sw?.baudRate || 9600,
            });
            setRelayStates((prev) => ({ ...prev, [pin]: nextStatus }));
            setRelayStatusMsg(`Channel ${pin} berhasil di-${nextStatus ? 'NYALAKAN' : 'MATIKAN'}`);
        } catch (err) {
            setRelayStatusMsg(`Gagal mengontrol Channel ${pin}: ${String(err)}`);
        }
    };

    const cards = [
        {
            id: 'settings',
            title: 'Pengaturan Penuh',
            subtitle: 'Buka 6 Kategori & 21 Sub-Menu',
            icon: Settings,
            accent: 'from-emerald-500/20 to-emerald-600/5 border-emerald-500/40 text-emerald-400',
            onClick: () => {
                onClose();
                onOpenSettings();
            },
        },
        {
            id: 'remote_qr',
            title: 'Remote HP (QR)',
            subtitle: `http://${localIp}:1421`,
            icon: Smartphone,
            accent: 'from-sky-500/20 to-sky-600/5 border-sky-500/40 text-sky-400',
            onClick: () => setSubOverlay('remote_qr'),
        },
        {
            id: 'relay',
            title: 'Saklar Relay Manual',
            subtitle: 'Kontrol 8 Channel WiFi/USB',
            icon: Power,
            accent: 'from-amber-500/20 to-amber-600/5 border-amber-500/40 text-amber-400',
            onClick: () => setSubOverlay('relay_control'),
        },
        {
            id: 'theme',
            title: 'Ganti Tema',
            subtitle: `Aktif: ${currentTheme}`,
            icon: Palette,
            accent: 'from-purple-500/20 to-purple-600/5 border-purple-500/40 text-purple-400',
            onClick: () => onRandomTheme(),
        },
        {
            id: 'layout',
            title: 'Ganti Tata Letak',
            subtitle: `Aktif: ${currentLayout}`,
            icon: Layout,
            accent: 'from-indigo-500/20 to-indigo-600/5 border-indigo-500/40 text-indigo-400',
            onClick: () => onRandomLayout(),
        },
        {
            id: 'standby',
            title: 'Layar Standby',
            subtitle: `State: ${currentState}`,
            icon: Home,
            accent: 'from-teal-500/20 to-teal-600/5 border-teal-500/40 text-teal-400',
            onClick: () => {
                onResetStandby();
                onClose();
            },
        },
        {
            id: 'masjid_qr',
            title: 'Tampilkan QR Infaq',
            subtitle: 'Layar penuh QRIS Masjid',
            icon: QrCode,
            accent: 'from-cyan-500/20 to-cyan-600/5 border-cyan-500/40 text-cyan-400',
            onClick: () => {
                onForceState('masjid_qr');
                onClose();
            },
        },
        {
            id: 'online_finance',
            title: 'Keuangan Online',
            subtitle: 'Laporan kas Google Sheets',
            icon: Wallet,
            accent: 'from-lime-500/20 to-lime-600/5 border-lime-500/40 text-lime-400',
            onClick: () => {
                onForceState('online_finance');
                onClose();
            },
        },
        {
            id: 'live',
            title: 'Live Streaming',
            subtitle: 'Makkah / Madinah / Kustom',
            icon: Radio,
            accent: 'from-rose-500/20 to-rose-600/5 border-rose-500/40 text-rose-400',
            onClick: () => {
                onForceState('live');
                onClose();
            },
        },
        {
            id: 'screensaver',
            title: 'Mode Screen Saver',
            subtitle: 'Hemat daya & anti burn-in',
            icon: Moon,
            accent: 'from-slate-500/20 to-slate-600/5 border-slate-500/40 text-slate-300',
            onClick: () => {
                onForceState('screensaver');
                onClose();
            },
        },
        {
            id: 'debug',
            title: 'Simulasi & Debug',
            subtitle: 'Uji transisi 30 State JWS',
            icon: Terminal,
            accent: 'from-orange-500/20 to-orange-600/5 border-orange-500/40 text-orange-400',
            onClick: () => {
                onClose();
                onOpenDebug();
            },
        },
        {
            id: 'logout',
            title: currentUser ? 'Kunci Sesi Admin' : 'Tutup Quick Access',
            subtitle: currentUser ? `Login: ${currentUser.username}` : 'Tekan ESC untuk kembali',
            icon: LogOut,
            accent: 'from-red-500/20 to-red-600/5 border-red-500/40 text-red-400',
            onClick: () => {
                if (currentUser) logout();
                onClose();
            },
        },
    ];

    return (
        <div className="fixed inset-0 z-[10002] bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-6">
            <div className="w-full max-w-6xl bg-slate-900/95 border border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                {/* Header */}
                <div className="flex items-center justify-between px-8 py-5 border-b border-white/10 bg-slate-950/60">
                    <div className="flex items-center gap-3">
                        {subOverlay !== 'none' && (
                            <button
                                onClick={() => setSubOverlay('none')}
                                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white transition-colors"
                            >
                                <ArrowLeft className="w-5 h-5" />
                            </button>
                        )}
                        <div>
                            <h2 className="text-2xl font-black text-white tracking-tight">
                                {subOverlay === 'remote_qr'
                                    ? 'Pairing Remote Control HP'
                                    : subOverlay === 'relay_control'
                                    ? 'Kontrol Manual Saklar Relay (8 Channel)'
                                    : 'Quick Access Hub — JWS Al-Gaffar Desktop'}
                            </h2>
                            <p className="text-xs text-slate-400 mt-0.5">
                                Pintasan cepat operasional masjid • Tekan <kbd className="px-1.5 py-0.5 bg-white/10 rounded text-white">F2</kbd> atau <kbd className="px-1.5 py-0.5 bg-white/10 rounded text-white">Ctrl+M</kbd> kapan saja
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2.5 rounded-xl bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 transition-colors"
                        title="Tutup (ESC)"
                    >
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-8 overflow-y-auto">
                    {subOverlay === 'none' && (
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                            {cards.map((card) => {
                                const Icon = card.icon;
                                return (
                                    <button
                                        key={card.id}
                                        type="button"
                                        onClick={card.onClick}
                                        className={`group flex flex-col items-start justify-between p-5 rounded-2xl border bg-gradient-to-br ${card.accent} hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-white transition-all text-left min-h-[126px]`}
                                    >
                                        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-white/10">
                                            <Icon className="w-6 h-6" />
                                        </div>
                                        <div className="mt-4">
                                            <div className="text-base font-bold text-white">{card.title}</div>
                                            <div className="text-xs text-slate-300/80 mt-0.5 line-clamp-1">{card.subtitle}</div>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    {subOverlay === 'remote_qr' && (
                        <div className="flex flex-col md:flex-row items-center justify-center gap-10 py-6">
                            <div className="bg-white p-5 rounded-3xl shadow-2xl">
                                <QRCode value={remoteUrl} size={230} />
                            </div>
                            <div className="max-w-md space-y-4 text-left">
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
                                    <CheckCircle2 className="w-4 h-4" /> Server Remote Aktif (Port 1421)
                                </div>
                                <h3 className="text-xl font-bold text-white">Scan QR dari Smartphone Pengurus</h3>
                                <p className="text-sm text-slate-300">
                                    Pastikan HP terhubung ke jaringan WiFi / LAN yang sama dengan PC ini. Scan QR untuk langsung login ke Remote PWA.
                                </p>
                                <div className="p-3.5 rounded-xl bg-slate-950 border border-white/10 font-mono text-xs text-sky-400 break-all">
                                    {remoteUrl}
                                </div>
                            </div>
                        </div>
                    )}

                    {subOverlay === 'relay_control' && (
                        <div className="space-y-5">
                            {relayStatusMsg && (
                                <div className="p-3 rounded-xl bg-slate-950 border border-white/10 text-sm text-amber-300">
                                    {relayStatusMsg}
                                </div>
                            )}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                {[1, 2, 3, 4, 5, 6, 7, 8].map((pin) => {
                                    const active = !!relayStates[pin];
                                    const label = settings.switches?.switches?.find((c) => c.pin === pin)?.label || `Channel ${pin}`;
                                    return (
                                        <button
                                            key={pin}
                                            type="button"
                                            onClick={() => handleToggleRelay(pin)}
                                            className={`p-5 rounded-2xl border text-left transition-all ${
                                                active
                                                    ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-[0_0_20px_rgba(16,185,129,0.25)]'
                                                    : 'bg-slate-950/70 border-white/10 text-slate-300 hover:border-white/30'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between mb-3">
                                                <span className="text-xs font-mono uppercase text-slate-400">PIN #{pin}</span>
                                                <span className={`text-xs font-black px-2 py-0.5 rounded-full ${active ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'}`}>
                                                    {active ? 'ON' : 'OFF'}
                                                </span>
                                            </div>
                                            <div className="font-bold text-base truncate">{label}</div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default QuickAccessHub;
