import React from 'react';
import { Wallet } from 'lucide-react';
import { RamadhanSettings } from '../../../types/appState';
import { FinanceTable } from '../FinanceTable';
import DebouncedTextInput from '../Shared/DebouncedTextInput';
import { CurrencyInput } from '../../ui';

export interface RamadhanKeuanganTabProps {
    ramadhan: RamadhanSettings;
    onUpdateRamadhan: (updates: Partial<RamadhanSettings>) => void;
}

export const RamadhanKeuanganTab: React.FC<RamadhanKeuanganTabProps> = ({
    ramadhan,
    onUpdateRamadhan,
}) => {
    const updateNightRecord = (patch: Partial<{ penerimaanPria: number; penerimaanWanita: number; pengeluaran: number }>) => {
        const malam = ramadhan.keuangan.malamKe;
        const currentRecord = ramadhan.keuangan.records?.[malam] || {
            penerimaanPria: 0,
            penerimaanWanita: 0,
            pengeluaran: 0,
        };
        onUpdateRamadhan({
            keuangan: {
                ...ramadhan.keuangan,
                records: {
                    ...ramadhan.keuangan.records,
                    [malam]: { ...currentRecord, ...patch },
                },
            },
        });
    };

    const currentRecord = ramadhan.keuangan.records?.[ramadhan.keuangan.malamKe];

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold text-[var(--color-text-primary)]">
                    {ramadhan.isLaporanAkhir ? 'Laporan Akhir Ramadhan' : 'Laporan Kas Ramadhan'}
                </h3>
                {ramadhan.isLaporanAkhir && (
                    <div className="px-3 py-1 bg-amber-500/20 text-amber-500 text-xs font-bold rounded-lg uppercase tracking-wider">
                        Generated Automatically
                    </div>
                )}
            </div>

            {!ramadhan.isLaporanAkhir && (
                <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-xl flex items-center gap-3">
                    <Wallet className="w-5 h-5 text-amber-500" />
                    <span className="font-bold text-amber-200">Input Data Keuangan Harian</span>
                </div>
            )}

            <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-4">
                {!ramadhan.isLaporanAkhir && (
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-[var(--color-bg-primary)] p-3 rounded-lg border border-[var(--color-border)]">
                            <label className="text-xs text-[var(--color-text-secondary)] block mb-1">
                                Malam Ramadhan ke-
                            </label>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    className="w-8 h-8 rounded-lg bg-[var(--color-bg-secondary)] hover:bg-[var(--color-accent)] hover:text-white transition-colors flex items-center justify-center font-bold text-lg disabled:opacity-50"
                                    onClick={() => {
                                        const prev = Math.max(1, ramadhan.keuangan.malamKe - 1);
                                        onUpdateRamadhan({ keuangan: { ...ramadhan.keuangan, malamKe: prev } });
                                    }}
                                    disabled={ramadhan.keuangan.malamKe <= 1}
                                >
                                    -
                                </button>
                                <span className="flex-1 text-center font-mono font-bold text-xl">
                                    {ramadhan.keuangan.malamKe}
                                </span>
                                <button
                                    type="button"
                                    className="w-8 h-8 rounded-lg bg-[var(--color-bg-secondary)] hover:bg-[var(--color-accent)] hover:text-white transition-colors flex items-center justify-center font-bold text-lg disabled:opacity-50"
                                    onClick={() => {
                                        const next = Math.min(30, ramadhan.keuangan.malamKe + 1);
                                        onUpdateRamadhan({ keuangan: { ...ramadhan.keuangan, malamKe: next } });
                                    }}
                                    disabled={ramadhan.keuangan.malamKe >= 30}
                                >
                                    +
                                </button>
                            </div>
                        </div>
                        <DebouncedTextInput
                            label="Tahun Hijriyah"
                            value={ramadhan.keuangan.tahun}
                            onChange={(v) => onUpdateRamadhan({ keuangan: { ...ramadhan.keuangan, tahun: v } })}
                        />
                    </div>
                )}

                {(ramadhan.isLaporanAkhir || ramadhan.keuangan.malamKe > 0) && (
                    <div className="space-y-4">
                        {!ramadhan.isLaporanAkhir && (
                            <>
                                {ramadhan.keuangan.malamKe === 1 && (
                                    <CurrencyInput
                                        label="Saldo Awal (Hari 1)"
                                        value={ramadhan.keuangan.saldoAwal}
                                        onChange={(v) =>
                                            onUpdateRamadhan({ keuangan: { ...ramadhan.keuangan, saldoAwal: v } })
                                        }
                                    />
                                )}

                                <div className="grid grid-cols-2 gap-4">
                                    <CurrencyInput
                                        label="Penerimaan Jamaah Pria"
                                        value={currentRecord?.penerimaanPria || 0}
                                        onChange={(v) => updateNightRecord({ penerimaanPria: v })}
                                    />
                                    <CurrencyInput
                                        label="Penerimaan Jamaah Wanita"
                                        value={currentRecord?.penerimaanWanita || 0}
                                        onChange={(v) => updateNightRecord({ penerimaanWanita: v })}
                                    />
                                </div>
                                <CurrencyInput
                                    label="Pengeluaran"
                                    value={currentRecord?.pengeluaran || 0}
                                    onChange={(v) => updateNightRecord({ pengeluaran: v })}
                                />
                            </>
                        )}

                        <div className="pt-4 border-t border-[var(--color-border)]">
                            <h4 className="text-sm font-bold text-[var(--color-text-secondary)] mb-3 uppercase tracking-wider">
                                Tabel Jurnal Keuangan 30 Hari
                            </h4>
                            <FinanceTable keuangan={ramadhan.keuangan} currentMalam={ramadhan.keuangan.malamKe} />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
