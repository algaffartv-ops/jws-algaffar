import React, { useCallback, useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import {
    Wifi,
    WifiOff,
    RefreshCw,
    Lock,
    Unlock,
    CheckCircle2,
    Loader2,
    Eye,
    EyeOff,
    PlusCircle,
    AlertCircle,
    PlugZap,
    BookmarkCheck,
    Trash2,
    ExternalLink,
} from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';

export interface WifiStatusInfo {
    supported: boolean;
    wifiEnabled: boolean;
    connected: boolean;
    ssid?: string | null;
    signal?: number | null;
    ipAddress?: string | null;
    interfaceName?: string | null;
    backend: string;
    error?: string | null;
}

export interface WifiNetworkInfo {
    ssid: string;
    signal: number;
    security: string;
    inUse: boolean;
}

export interface SavedWifiProfileInfo {
    name: string;
    autoconnect: boolean;
    active: boolean;
}

export interface WifiSettingsCardProps {
    onStatusChanged?: () => void;
}

export const WifiSettingsCard: React.FC<WifiSettingsCardProps> = ({ onStatusChanged }) => {
    const { showToast } = useToast();
    const [status, setStatus] = useState<WifiStatusInfo | null>(null);
    const [networks, setNetworks] = useState<WifiNetworkInfo[]>([]);
    const [savedProfiles, setSavedProfiles] = useState<SavedWifiProfileInfo[]>([]);
    const [isLoadingStatus, setIsLoadingStatus] = useState(true);
    const [isScanning, setIsScanning] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);
    const [isToggling, setIsToggling] = useState(false);
    const [forgettingProfile, setForgettingProfile] = useState<string | null>(null);
    const [selectedSsid, setSelectedSsid] = useState<string | null>(null);
    const [manualMode, setManualMode] = useState(false);
    const [manualSsid, setManualSsid] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const refreshSavedProfiles = useCallback(async () => {
        try {
            const profiles = await invoke<SavedWifiProfileInfo[]>('list_saved_wifi_profiles');
            if (Array.isArray(profiles)) {
                setSavedProfiles(profiles);
            }
        } catch {
            // Abaikan jika backend belum tersedia / tidak mendukung profil tersimpan
        }
    }, []);

    const refreshStatus = useCallback(async () => {
        setIsLoadingStatus(true);
        try {
            const res = await invoke<WifiStatusInfo>('get_wifi_status');
            setStatus(res);
            setErrorMsg(res.error || null);
            return res;
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : String(err));
            return null;
        } finally {
            setIsLoadingStatus(false);
        }
    }, []);

    const handleScan = useCallback(async () => {
        setIsScanning(true);
        setErrorMsg(null);
        try {
            const list = await invoke<WifiNetworkInfo[]>('scan_wifi_networks');
            setNetworks(list);
            await Promise.all([refreshStatus(), refreshSavedProfiles()]);
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            setErrorMsg(msg);
            showToast(`Gagal memindai Wi-Fi: ${msg}`, 'error');
        } finally {
            setIsScanning(false);
        }
    }, [refreshStatus, refreshSavedProfiles, showToast]);

    useEffect(() => {
        refreshStatus().then((res) => {
            if (res?.supported) {
                void refreshSavedProfiles();
                if (res.wifiEnabled) {
                    void handleScan();
                }
            }
        });
    }, [refreshStatus, refreshSavedProfiles, handleScan]);

    const handleToggleWifi = async () => {
        if (!status) return;
        setIsToggling(true);
        setErrorMsg(null);
        try {
            const next = await invoke<WifiStatusInfo>('set_wifi_enabled', {
                enabled: !status.wifiEnabled,
            });
            setStatus(next);
            showToast(
                next.wifiEnabled ? 'Wi-Fi diaktifkan' : 'Wi-Fi dinonaktifkan',
                'info'
            );
            if (next.wifiEnabled) {
                await handleScan();
            } else {
                setNetworks([]);
                await refreshSavedProfiles();
            }
            onStatusChanged?.();
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            setErrorMsg(msg);
            showToast(msg, 'error');
        } finally {
            setIsToggling(false);
        }
    };

    const handleDisconnect = async () => {
        setIsConnecting(true);
        setErrorMsg(null);
        try {
            const next = await invoke<WifiStatusInfo>('disconnect_wifi', {
                interfaceName: status?.interfaceName ?? null,
            });
            setStatus(next);
            showToast('Koneksi Wi-Fi diputuskan', 'info');
            await handleScan();
            onStatusChanged?.();
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            setErrorMsg(msg);
            showToast(msg, 'error');
        } finally {
            setIsConnecting(false);
        }
    };

    const handleConnect = async (ssidToConnect: string, overridePassword?: string | null) => {
        const cleanSsid = ssidToConnect.trim();
        if (!cleanSsid) {
            setErrorMsg('Nama SSID tidak boleh kosong');
            return;
        }
        const effectivePassword =
            overridePassword !== undefined
                ? (overridePassword ? overridePassword.trim() : null)
                : password.trim() || null;

        setIsConnecting(true);
        setErrorMsg(null);
        try {
            const next = await invoke<WifiStatusInfo>('connect_wifi', {
                ssid: cleanSsid,
                password: effectivePassword,
            });
            setStatus(next);
            setSelectedSsid(null);
            setManualMode(false);
            setPassword('');
            setManualSsid('');
            showToast(`Berhasil terhubung ke "${cleanSsid}"`, 'success');
            await handleScan();
            onStatusChanged?.();
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            setErrorMsg(msg);
            showToast(`Gagal menghubungkan: ${msg}`, 'error');
        } finally {
            setIsConnecting(false);
        }
    };

    const handleForgetProfile = async (profileName: string) => {
        setForgettingProfile(profileName);
        setErrorMsg(null);
        try {
            const remaining = await invoke<SavedWifiProfileInfo[]>('forget_wifi_profile', {
                profileName,
            });
            setSavedProfiles(remaining);
            showToast(`Jaringan "${profileName}" dilupakan`, 'info');
            await refreshStatus();
            if (status?.wifiEnabled) {
                await handleScan();
            }
            onStatusChanged?.();
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            setErrorMsg(msg);
            showToast(`Gagal melupakan jaringan: ${msg}`, 'error');
        } finally {
            setForgettingProfile(null);
        }
    };

    const handleOpenOsSettings = async () => {
        try {
            await invoke('open_os_wifi_settings');
            showToast('Membuka pengaturan Wi-Fi sistem operasi...', 'info');
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            setErrorMsg(msg);
            showToast(msg, 'error');
        }
    };

    const isOpenNetwork = (security: string) =>
        !security || security.toLowerCase().includes('terbuka') || security === '--';

    return (
        <div className="bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-2xl p-6 space-y-5">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div
                        className={`p-2.5 rounded-xl border ${
                            status?.connected
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                                : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] text-[var(--color-text-secondary)]'
                        }`}
                    >
                        {status?.wifiEnabled === false ? <WifiOff className="w-5 h-5" /> : <Wifi className="w-5 h-5" />}
                    </div>
                    <div>
                        <h3 className="text-base font-black text-[var(--color-text-primary)]">
                            Koneksi Wi-Fi Perangkat
                        </h3>
                        <p className="text-xs text-[var(--color-text-secondary)]">
                            {isLoadingStatus
                                ? 'Memeriksa status adapter Wi-Fi...'
                                : status?.connected
                                  ? `Terhubung ke "${status.ssid}" • Sinyal ${status.signal ?? '-'}% • IP ${status.ipAddress || '-'}`
                                  : status?.wifiEnabled
                                    ? 'Wi-Fi aktif (belum terhubung ke jaringan)'
                                    : status?.supported
                                      ? 'Wi-Fi dalam keadaan nonaktif'
                                      : 'Kontrol Wi-Fi sistem tidak tersedia'}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    <button
                        type="button"
                        onClick={handleOpenOsSettings}
                        className="px-3 py-2 rounded-xl text-xs font-bold bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-[var(--color-text-primary)] hover:border-[var(--color-accent)] transition-all flex items-center gap-1.5"
                    >
                        <ExternalLink className="w-3.5 h-3.5 text-[var(--color-accent)]" />
                        Buka Pengaturan Wi-Fi OS
                    </button>

                    {status?.supported && (
                        <>
                            <button
                                type="button"
                                onClick={handleToggleWifi}
                                disabled={isToggling}
                                className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                                    status.wifiEnabled
                                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-red-500/15 hover:border-red-500/40 hover:text-red-300'
                                        : 'bg-[var(--color-bg-primary)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-white'
                                }`}
                            >
                                {isToggling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PlugZap className="w-3.5 h-3.5" />}
                                {status.wifiEnabled ? 'Wi-Fi: Aktif' : 'Wi-Fi: Nonaktif'}
                            </button>

                            {status.connected && (
                                <button
                                    type="button"
                                    onClick={handleDisconnect}
                                    disabled={isConnecting}
                                    className="px-3 py-2 rounded-xl text-xs font-bold bg-red-500/15 border border-red-500/30 text-red-300 hover:bg-red-500/25 transition-all"
                                >
                                    Putuskan
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={handleScan}
                                disabled={isScanning || !status.wifiEnabled}
                                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[var(--color-accent)] text-white hover:opacity-90 disabled:opacity-50 flex items-center gap-1.5 transition-all"
                            >
                                <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
                                {isScanning ? 'Memindai...' : 'Pindai Wi-Fi'}
                            </button>
                        </>
                    )}
                </div>
            </div>

            {errorMsg && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                </div>
            )}

            {/* Profil Wi-Fi Tersimpan */}
            {status?.supported && savedProfiles.length > 0 && (
                <div className="space-y-2.5 pt-1 border-t border-[var(--color-border)]/70">
                    <div className="flex items-center gap-2 pt-2">
                        <BookmarkCheck className="w-4 h-4 text-[var(--color-accent)]" />
                        <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
                            Wi-Fi Tersimpan ({savedProfiles.length})
                        </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                        {savedProfiles.map((profile) => (
                            <div
                                key={profile.name}
                                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border ${
                                    profile.active
                                        ? 'bg-emerald-500/10 border-emerald-500/40'
                                        : 'bg-[var(--color-bg-primary)] border-[var(--color-border)]'
                                }`}
                            >
                                <div className="min-w-0">
                                    <div className="text-xs font-bold text-[var(--color-text-primary)] truncate">
                                        {profile.name}
                                    </div>
                                    <div className="text-[10px] text-[var(--color-text-secondary)]">
                                        {profile.active ? 'Aktif' : 'Tersimpan'}
                                        {profile.autoconnect ? ' • Auto-Connect' : ''}
                                    </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                    {!profile.active && status.wifiEnabled && (
                                        <button
                                            type="button"
                                            onClick={() => void handleConnect(profile.name, null)}
                                            disabled={isConnecting}
                                            className="px-2.5 py-1 rounded-lg bg-[var(--color-accent)]/15 border border-[var(--color-accent)]/40 text-[var(--color-accent)] hover:bg-[var(--color-accent)] hover:text-white text-[11px] font-bold transition-all disabled:opacity-50"
                                        >
                                            Sambungkan
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => void handleForgetProfile(profile.name)}
                                        disabled={forgettingProfile === profile.name}
                                        title={`Lupakan ${profile.name}`}
                                        aria-label={`Lupakan ${profile.name}`}
                                        className="px-2.5 py-1 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 hover:bg-red-500/25 text-[11px] font-bold flex items-center gap-1 transition-all disabled:opacity-50"
                                    >
                                        <Trash2 className="w-3 h-3" />
                                        Lupakan
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Scanned Wi-Fi List */}
            {status?.supported && status.wifiEnabled && (
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
                            Daftar Jaringan Tersedia ({networks.length})
                        </span>
                        <button
                            type="button"
                            onClick={() => {
                                setManualMode((prev) => !prev);
                                setSelectedSsid(null);
                                setPassword('');
                            }}
                            className="text-xs font-bold text-[var(--color-accent)] hover:underline flex items-center gap-1"
                        >
                            <PlusCircle className="w-3.5 h-3.5" />
                            {manualMode ? 'Tutup Input Manual' : 'Hubungkan SSID Manual'}
                        </button>
                    </div>

                    {manualMode && (
                        <div className="p-4 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-accent)]/40 space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <input
                                    type="text"
                                    value={manualSsid}
                                    onChange={(e) => setManualSsid(e.target.value)}
                                    placeholder="Nama Wi-Fi (SSID)"
                                    aria-label="Nama Wi-Fi Manual"
                                    className="px-3 py-2 rounded-lg bg-[var(--color-bg-secondary)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                />
                                <div className="relative">
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="Kata Sandi (kosongkan jika terbuka)"
                                        aria-label="Kata Sandi Wi-Fi"
                                        className="w-full px-3 py-2 pr-9 rounded-lg bg-[var(--color-bg-secondary)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)]"
                                    >
                                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => handleConnect(manualSsid)}
                                disabled={isConnecting}
                                className="px-4 py-2 rounded-lg bg-[var(--color-accent)] text-white text-xs font-bold disabled:opacity-50"
                            >
                                {isConnecting ? 'Menghubungkan...' : 'Hubungkan Sekarang'}
                            </button>
                        </div>
                    )}

                    {networks.length === 0 && !isScanning ? (
                        <p className="text-xs text-[var(--color-text-secondary)] italic py-4 text-center bg-[var(--color-bg-primary)]/40 rounded-xl border border-dashed border-[var(--color-border)]">
                            Belum ada jaringan Wi-Fi terdeteksi. Klik &quot;Pindai Wi-Fi&quot; untuk memuat ulang.
                        </p>
                    ) : (
                        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                            {networks.map((net) => {
                                const isSelected = selectedSsid === net.ssid;
                                const open = isOpenNetwork(net.security);
                                return (
                                    <div
                                        key={net.ssid}
                                        className={`rounded-xl border transition-all ${
                                            net.inUse
                                                ? 'bg-emerald-500/10 border-emerald-500/40'
                                                : isSelected
                                                  ? 'bg-[var(--color-bg-primary)] border-[var(--color-accent)]'
                                                  : 'bg-[var(--color-bg-primary)] border-[var(--color-border)]'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                {open ? (
                                                    <Unlock className="w-4 h-4 text-amber-400 shrink-0" />
                                                ) : (
                                                    <Lock className="w-4 h-4 text-[var(--color-text-secondary)] shrink-0" />
                                                )}
                                                <div className="min-w-0">
                                                    <div className="text-xs font-bold text-[var(--color-text-primary)] flex items-center gap-2 truncate">
                                                        <span className="truncate">{net.ssid}</span>
                                                        {net.inUse && (
                                                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-black shrink-0">
                                                                <CheckCircle2 className="w-3 h-3" /> Terhubung
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-[10px] text-[var(--color-text-secondary)]">
                                                        {net.security} • Sinyal {net.signal}%
                                                    </div>
                                                </div>
                                            </div>

                                            {!net.inUse && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (open) {
                                                            setPassword('');
                                                            void handleConnect(net.ssid);
                                                        } else {
                                                            setManualMode(false);
                                                            setPassword('');
                                                            setSelectedSsid(isSelected ? null : net.ssid);
                                                        }
                                                    }}
                                                    disabled={isConnecting}
                                                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--color-bg-secondary)] border border-[var(--color-border)] hover:border-[var(--color-accent)] text-[var(--color-text-primary)] shrink-0"
                                                >
                                                    {isSelected ? 'Batal' : 'Pilih'}
                                                </button>
                                            )}
                                        </div>

                                        {isSelected && !net.inUse && (
                                            <div className="px-3.5 pb-3 pt-1 flex flex-wrap items-center gap-2 border-t border-[var(--color-border)]/60">
                                                <div className="relative flex-1 min-w-[200px]">
                                                    <input
                                                        type={showPassword ? 'text' : 'password'}
                                                        value={password}
                                                        onChange={(e) => setPassword(e.target.value)}
                                                        placeholder={`Kata sandi untuk ${net.ssid}`}
                                                        aria-label={`Kata sandi untuk ${net.ssid}`}
                                                        className="w-full px-3 py-1.5 pr-9 rounded-lg bg-[var(--color-bg-secondary)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)]"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowPassword((prev) => !prev)}
                                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)]"
                                                    >
                                                        {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                                    </button>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => handleConnect(net.ssid)}
                                                    disabled={isConnecting}
                                                    className="px-3.5 py-1.5 rounded-lg bg-[var(--color-accent)] text-white text-xs font-bold disabled:opacity-50"
                                                >
                                                    {isConnecting ? 'Menghubungkan...' : 'Sambungkan'}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default WifiSettingsCard;
