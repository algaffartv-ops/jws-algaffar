import React, { useState } from 'react';
import { KeyRound, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';

export const OfflinePinRecoveryCard: React.FC = () => {
    const { deviceCode, generateRecoveryChallenge, recoverSuperadminPin } = useAuth();
    const [recoveryChallenge, setRecoveryChallenge] = useState<string>(() => generateRecoveryChallenge());
    const [recoveryInput, setRecoveryInput] = useState('');
    const [recoveryNewPin, setRecoveryNewPin] = useState('');
    const [recoveryFeedback, setRecoveryFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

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

    return (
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
                    <div className="text-lg font-mono font-black text-emerald-400 tracking-widest mt-0.5">
                        {deviceCode}
                    </div>
                </div>
                <div className="p-3 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)]">
                    <div className="text-[11px] text-[var(--color-text-secondary)]">Challenge Code (6 Karakter)</div>
                    <div className="text-lg font-mono font-black text-amber-400 tracking-widest mt-0.5">
                        {recoveryChallenge}
                    </div>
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
    );
};
