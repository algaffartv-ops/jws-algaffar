import React from 'react';
import QRCode from 'react-qr-code';
import { RefreshCw, Wifi, Zap, CheckCircle2 } from 'lucide-react';

export interface RemotePairingQrPanelProps {
    localIp: string;
    remoteToken: string;
    variant?: 'settings' | 'quickAccess';
    onRefresh?: () => void;
    onCopyToken?: (token: string) => void;
}

export const buildRemotePairingUrl = (localIp: string, remoteToken: string): string => {
    const baseUrl =
        localIp && localIp.includes('.') && !localIp.startsWith('Error')
            ? `http://${localIp}:1421/remote`
            : 'http://localhost:1421/remote';
    const hasValidToken =
        Boolean(remoteToken) &&
        remoteToken !== 'Memuat...' &&
        !remoteToken.startsWith('Error');
    return hasValidToken ? `${baseUrl}?token=${encodeURIComponent(remoteToken)}` : baseUrl;
};

/**
 * Shared Remote PWA QR Pairing panel used by SettingsModal (Network tab)
 * and QuickAccessHub (Remote QR sub-overlay).
 */
export const RemotePairingQrPanel: React.FC<RemotePairingQrPanelProps> = ({
    localIp,
    remoteToken,
    variant = 'settings',
    onRefresh,
    onCopyToken,
}) => {
    const pairingUrl = buildRemotePairingUrl(localIp, remoteToken);

    if (variant === 'quickAccess') {
        return (
            <div className="flex flex-col md:flex-row items-center justify-center gap-10 py-6">
                <div className="bg-white p-5 rounded-3xl shadow-2xl">
                    <QRCode value={pairingUrl} size={230} />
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
                        {pairingUrl}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center justify-center max-w-2xl mx-auto text-center py-6">
            <div className="p-6 bg-white rounded-3xl shadow-2xl mb-6">
                <QRCode size={210} value={pairingUrl} />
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
                        {onRefresh && (
                            <button
                                type="button"
                                onClick={onRefresh}
                                className="p-1.5 rounded-lg bg-[var(--color-bg-primary)] hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-content)]"
                                title="Refresh IP"
                            >
                                <RefreshCw className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>
                </div>
                <div className="flex items-center justify-between p-4 bg-[var(--color-bg-secondary)] rounded-2xl border border-[var(--color-border)]">
                    <span className="text-sm text-[var(--color-text-secondary)]">Token Keamanan</span>
                    <button
                        type="button"
                        onClick={() => onCopyToken?.(remoteToken)}
                        className="font-mono font-bold text-sm text-[var(--color-accent)] hover:underline"
                    >
                        {remoteToken}
                    </button>
                </div>
                <div className="flex items-center justify-between p-4 bg-[var(--color-bg-secondary)] rounded-2xl border border-[var(--color-border)] text-xs">
                    <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
                        <Wifi className="w-4 h-4" /> LAN-Only CORS &amp; Rate Limiting Aktif
                    </span>
                    <span className="flex items-center gap-1 text-[var(--color-text-secondary)]">
                        <Zap className="w-3.5 h-3.5" /> Port 1421
                    </span>
                </div>
            </div>
        </div>
    );
};
