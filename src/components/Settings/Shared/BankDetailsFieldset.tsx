import React from 'react';
import { Landmark, CreditCard, UserCheck } from 'lucide-react';

export interface BankDetailsValues {
    bankName?: string;
    nomorRekening?: string;
    atasNama?: string;
}

export interface BankDetailsFieldsetProps {
    values: BankDetailsValues;
    onChange: (updates: Partial<BankDetailsValues>) => void;
    title?: string;
    description?: string;
    placeholders?: {
        bankName?: string;
        nomorRekening?: string;
        atasNama?: string;
    };
    className?: string;
}

/**
 * Shared 3-field bank account fieldset (Nama Bank, Nomor Rekening, Atas Nama)
 * used in MasjidQrSettingsForm and OnlineFinanceSettingsForm.
 */
export const BankDetailsFieldset: React.FC<BankDetailsFieldsetProps> = ({
    values,
    onChange,
    title = 'Detail Rekening Bank (Opsional)',
    description = 'Ditampilkan di samping QR Code pada layar utama TV.',
    placeholders = {
        bankName: 'Contoh: Bank Syariah Indonesia (BSI)',
        nomorRekening: 'Contoh: 7123456789',
        atasNama: 'Contoh: DKM Masjid Al-Gaffar',
    },
    className = '',
}) => {
    return (
        <div className={`space-y-4 ${className}`}>
            <div>
                <h4 className="text-sm font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                    <Landmark className="w-4 h-4 text-[var(--color-accent)]" />
                    {title}
                </h4>
                {description && (
                    <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">{description}</p>
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                    <label className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">
                        <Landmark className="w-3.5 h-3.5 text-blue-400" />
                        Nama Bank
                    </label>
                    <input
                        type="text"
                        value={values.bankName || ''}
                        onChange={(e) => onChange({ bankName: e.target.value })}
                        placeholder={placeholders.bankName}
                        className="w-full px-4 py-2.5 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-xl text-sm text-[var(--color-text-primary)] focus:ring-2 focus:ring-[var(--color-accent)] outline-none transition-all"
                    />
                </div>

                <div className="space-y-1.5">
                    <label className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">
                        <CreditCard className="w-3.5 h-3.5 text-amber-400" />
                        Nomor Rekening
                    </label>
                    <input
                        type="text"
                        value={values.nomorRekening || ''}
                        onChange={(e) => onChange({ nomorRekening: e.target.value })}
                        placeholder={placeholders.nomorRekening}
                        className="w-full px-4 py-2.5 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-xl text-sm font-mono text-[var(--color-text-primary)] focus:ring-2 focus:ring-[var(--color-accent)] outline-none transition-all"
                    />
                </div>

                <div className="space-y-1.5">
                    <label className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">
                        <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                        Atas Nama
                    </label>
                    <input
                        type="text"
                        value={values.atasNama || ''}
                        onChange={(e) => onChange({ atasNama: e.target.value })}
                        placeholder={placeholders.atasNama}
                        className="w-full px-4 py-2.5 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-xl text-sm text-[var(--color-text-primary)] focus:ring-2 focus:ring-[var(--color-accent)] outline-none transition-all"
                    />
                </div>
            </div>
        </div>
    );
};
