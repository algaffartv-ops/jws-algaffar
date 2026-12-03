import React from 'react';
import { RamadhanSettings } from '../../../types/appState';
import { ToggleSwitch } from '../../ui';

export interface RamadhanToggleTabProps {
    ramadhan: RamadhanSettings;
    nightInfo: {
        isRamadhanMonth: boolean;
        malamKe: number;
        hijriYear: number;
    };
    onUpdateRamadhan: (updates: Partial<RamadhanSettings>) => void;
    onDisableResetTab?: () => void;
}

export const RamadhanToggleTab: React.FC<RamadhanToggleTabProps> = ({
    ramadhan,
    nightInfo,
    onUpdateRamadhan,
    onDisableResetTab,
}) => (
    <div className="space-y-4">
        <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Mode Ramadhan</h3>
        <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-6">
            <ToggleSwitch
                variant="row"
                checked={ramadhan.isRamadhan}
                onChange={(v) => {
                    onUpdateRamadhan({ isRamadhan: v });
                    if (!v) onDisableResetTab?.();
                }}
                label={ramadhan.isRamadhan ? 'Ramadhan Mode AKTIF' : 'Ramadhan Mode NONAKTIF'}
            />

            {ramadhan.isRamadhan && (
                <div className="space-y-4 pt-4 border-t border-[var(--color-border)]">
                    <div className="p-4 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] space-y-1">
                        <div className="text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">
                            Malam Ramadhan Otomatis (Kalender Hijriyah)
                        </div>
                        <div className="text-base font-bold text-[var(--color-text-primary)]">
                            {nightInfo.isRamadhanMonth
                                ? `Malam ke-${nightInfo.malamKe} Ramadhan ${nightInfo.hijriYear} H`
                                : `Di luar bulan Ramadhan (fallback: Malam ke-${nightInfo.malamKe})`}
                        </div>
                        <p className="text-xs text-[var(--color-text-secondary)]">
                            {ramadhan.isLaporanAkhir
                                ? 'ℹ️ Mode Laporan Akhir aktif: Menampilkan Ringkasan Total Pemasukan & Pengeluaran selama Ramadhan.'
                                : 'ℹ️ Petugas & laporan keuangan mengikuti tanggal Hijriyah otomatis (pergantian malam saat Maghrib).'}
                        </p>
                    </div>

                    <ToggleSwitch
                        variant="row"
                        checked={ramadhan.isLaporanAkhir}
                        onChange={(v) => onUpdateRamadhan({ isLaporanAkhir: v })}
                        label={ramadhan.isLaporanAkhir ? 'Mode Laporan Akhir (Total) AKTIF' : 'Mode Laporan Akhir (Total)'}
                    />
                </div>
            )}

            <p className="text-sm text-[var(--color-text-secondary)] pl-2">
                {ramadhan.isRamadhan
                    ? '✅ Slideshow Ramadhan akan ditampilkan setelah Sholat Isya.'
                    : '⚪ Semua fitur Ramadhan dinonaktifkan.'}
            </p>
        </div>
    </div>
);
