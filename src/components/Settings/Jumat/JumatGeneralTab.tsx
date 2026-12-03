import React from 'react';
import { JumatSettings } from '../../../types/appState';
import DebouncedNumberInput from '../Shared/DebouncedNumberInput';
import DebouncedTextInput from '../Shared/DebouncedTextInput';
import { ToggleSwitch } from '../../ui';

export interface JumatGeneralTabProps {
    jumat: JumatSettings;
    onUpdateJumat: (updates: Partial<JumatSettings>) => void;
    onDisableResetTab?: () => void;
}

export const JumatGeneralTab: React.FC<JumatGeneralTabProps> = ({
    jumat,
    onUpdateJumat,
    onDisableResetTab,
}) => (
    <div className="space-y-4 animate-fade-in">
        <section className="space-y-4">
            <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Status Mode Jum'at</h3>
            <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)]">
                <ToggleSwitch
                    variant="row"
                    checked={jumat.enabled}
                    onChange={(v) => {
                        onUpdateJumat({ enabled: v });
                        if (!v) onDisableResetTab?.();
                    }}
                    label={jumat.enabled ? "Mode Jum'at AKTIF" : "Mode Jum'at NON-AKTIF"}
                />
                <p className="mt-4 text-xs text-[var(--color-text-secondary)] leading-relaxed italic">
                    * Jika dinonaktifkan, hari Jum'at akan menggunakan jadwal Dzuhur normal (Adzan &amp; Iqomah) tanpa fitur khusus Jum'at (Khotib, Keuangan, dll).
                </p>
            </div>
        </section>

        {jumat.enabled && (
            <>
                <section className="space-y-4">
                    <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Pengaturan Waktu</h3>
                    <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-4">
                        <DebouncedNumberInput
                            label="Persiapan (Waktu Jum'at)"
                            value={jumat.waktuJumatDuration}
                            onChange={(v) => onUpdateJumat({ waktuJumatDuration: v })}
                            min={5}
                            max={60}
                        />
                        <DebouncedNumberInput
                            label="Khutbah"
                            value={jumat.khutbahDuration}
                            onChange={(v) => onUpdateJumat({ khutbahDuration: v })}
                            min={10}
                            max={60}
                        />
                        <DebouncedNumberInput
                            label="Sholat Jum'at"
                            value={jumat.sholatJumatDuration}
                            onChange={(v) => onUpdateJumat({ sholatJumatDuration: v })}
                            min={10}
                            max={60}
                        />
                    </div>
                </section>

                <section className="space-y-4">
                    <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Custom Message Overlay</h3>
                    <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-4">
                        <DebouncedTextInput
                            label="Pesan Khutbah"
                            value={jumat.khutbahMessage || ''}
                            onChange={(v) => onUpdateJumat({ khutbahMessage: v })}
                            placeholder="Contoh: Harap Tenang dan Menyimak Khutbah"
                        />
                        <DebouncedTextInput
                            label="Pesan Sholat"
                            value={jumat.sholatMessage || ''}
                            onChange={(v) => onUpdateJumat({ sholatMessage: v })}
                            placeholder="Contoh: Rapatkan Shaf dan Matikan Gadget"
                        />
                    </div>
                </section>
            </>
        )}
    </div>
);
