import React from 'react';
import { QrCode, Link as LinkIcon, Type } from 'lucide-react';
import { AppStateSettings } from '../../types/appState';
import { ToggleSwitch } from '../ui';
import { BankDetailsFieldset } from './Shared/BankDetailsFieldset';
import { QrExportCard } from './Shared/QrExportCard';
import { sanitizeQrFilename } from '../../utils/qrExport';

interface MasjidQrSettingsFormProps {
    settings: AppStateSettings;
    onSettingsChange: (settings: AppStateSettings) => void;
}

const MasjidQrSettingsForm: React.FC<MasjidQrSettingsFormProps> = ({
    settings,
    onSettingsChange,
}) => {
    const qr = settings.masjidQr;

    const handleChange = (updates: Partial<typeof qr>) => {
        onSettingsChange({
            ...settings,
            masjidQr: { ...qr, ...updates },
        });
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-blue-500/10 rounded-lg">
                    <QrCode className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                    <h3 className="text-xl font-bold text-[var(--color-text-primary)]">QR Code Infaq Digital</h3>
                    <p className="text-sm text-[var(--color-text-secondary)]">Kelola tautan dan label QR Code yang tampil di layar utama.</p>
                </div>
            </div>

            <div className="bg-[var(--color-bg-secondary)] rounded-2xl p-6 border border-[var(--color-border)] space-y-6">
                {/* Enabled Toggle */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${qr.enabled ? 'bg-emerald-500/20' : 'bg-zinc-500/10'}`}>
                            <QrCode className={`w-5 h-5 ${qr.enabled ? 'text-emerald-400' : 'text-zinc-500'}`} />
                        </div>
                        <div>
                            <p className="font-bold text-[var(--color-text-primary)]">Tampilkan QR Code</p>
                            <p className="text-xs text-[var(--color-text-secondary)]">Aktifkan QR Code di pojok kanan bawah slide.</p>
                        </div>
                    </div>
                    <ToggleSwitch
                        checked={qr.enabled}
                        onChange={(enabled) => handleChange({ enabled })}
                        accentColor="accent"
                        ariaLabel="Tampilkan QR Code"
                    />
                </div>

                {qr.enabled && (
                    <>
                        <div className="h-px bg-[var(--color-border)] w-full"></div>

                        {/* Link Input */}
                        <div className="space-y-2">
                            <label className="flex items-center gap-2 text-sm font-bold text-[var(--color-text-primary)]">
                                <LinkIcon className="w-4 h-4 text-blue-400" />
                                Tautan QR (Link)
                            </label>
                            <input
                                type="text"
                                value={qr.link}
                                onChange={(e) => handleChange({ link: e.target.value })}
                                placeholder="https://example.com/infaq atau data QRIS"
                                className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-xl px-4 py-3 text-[var(--color-text-primary)] focus:ring-2 focus:ring-blue-500 outline-none transition-all font-mono text-sm"
                            />
                            <p className="text-[11px] text-[var(--color-text-secondary)]">
                                Masukkan tautan web atau payload string QRIS masjid.
                            </p>
                        </div>

                        {/* Label Input */}
                        <div className="space-y-2">
                            <label className="flex items-center gap-2 text-sm font-bold text-[var(--color-text-primary)]">
                                <Type className="w-4 h-4 text-purple-400" />
                                Label QR Code
                            </label>
                            <input
                                type="text"
                                value={qr.label}
                                onChange={(e) => handleChange({ label: e.target.value })}
                                placeholder="Contoh: INFAQ DIGITAL"
                                className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-xl px-4 py-3 text-[var(--color-text-primary)] focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm"
                            />
                        </div>

                        <div className="h-px bg-[var(--color-border)] w-full"></div>

                        <BankDetailsFieldset
                            values={{
                                bankName: qr.bankName,
                                nomorRekening: qr.nomorRekening,
                                atasNama: qr.atasNama,
                            }}
                            onChange={(updates) => handleChange(updates)}
                            title="Detail Rekening Infaq (Opsional)"
                            description="Jika diisi, detail rekening ini tampil khusus pada QR Infaq. Jika kosong, otomatis mengikuti rekening Keuangan Online."
                            placeholders={{
                                bankName: 'Default Kas Masjid',
                                nomorRekening: 'Contoh: 86776543',
                                atasNama: 'Default Kas Masjid',
                            }}
                        />
                    </>
                )}
            </div>

            {qr.enabled && qr.link && (
                <QrExportCard
                    elementId="preview-qr-infaq"
                    value={qr.link}
                    title={qr.label || 'QR Infaq Digital'}
                    description={
                        [
                            qr.link,
                            qr.bankName || qr.nomorRekening
                                ? `${qr.bankName || ''} ${qr.nomorRekening ? `• No. ${qr.nomorRekening}` : ''} ${qr.atasNama ? `(a.n. ${qr.atasNama})` : ''}`.trim()
                                : '',
                        ]
                            .filter(Boolean)
                            .join(' — ')
                    }
                    exportTitle={qr.label || 'QR INFAQ'}
                    exportFilename={`QR_INFAQ_${sanitizeQrFilename(qr.label || 'Masjid')}.png`}
                    buttonLabel="DOWNLOAD QR"
                />
            )}
        </div>
    );
};

export default MasjidQrSettingsForm;
