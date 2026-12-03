import React from 'react';
import { RamadhanSettings } from '../../../types/appState';
import DebouncedTextInput from '../Shared/DebouncedTextInput';

export interface RamadhanPetugasTabProps {
    ramadhan: RamadhanSettings;
    onUpdateRamadhan: (updates: Partial<RamadhanSettings>) => void;
}

export const RamadhanPetugasTab: React.FC<RamadhanPetugasTabProps> = ({
    ramadhan,
    onUpdateRamadhan,
}) => (
    <div className="space-y-4">
        <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Petugas Malam Ramadhan</h3>

        <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-6 border-b border-[var(--color-border)]">
                <DebouncedTextInput
                    label="Imam Sholat Tarawih (Tetap)"
                    value={ramadhan.petugas.imamTarawih}
                    onChange={(v) => onUpdateRamadhan({ petugas: { ...ramadhan.petugas, imamTarawih: v } })}
                />
                <DebouncedTextInput
                    label="Imam Sholat Witir (Tetap)"
                    value={ramadhan.petugas.imamWitir}
                    onChange={(v) => onUpdateRamadhan({ petugas: { ...ramadhan.petugas, imamWitir: v } })}
                />
            </div>

            <div>
                <h4 className="text-sm font-bold text-[var(--color-text-secondary)] mb-4 uppercase tracking-wider">
                    Jadwal Penceramah (Malam 1 - 30)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[600px] overflow-y-auto pr-2">
                    {Array.from({ length: 30 }, (_, i) => i + 1).map((malam) => (
                        <div key={malam} className="bg-[var(--color-bg-primary)] p-3 rounded-xl border border-[var(--color-border)]">
                            <label className="text-xs text-[var(--color-text-secondary)] block mb-1 font-bold">
                                Malam ke-{malam}
                            </label>
                            <input
                                type="text"
                                value={ramadhan.petugas.penceramah[malam] || ''}
                                placeholder={`Penceramah Malam ${malam}`}
                                onChange={(e) => {
                                    const updatedPenceramah = { ...ramadhan.petugas.penceramah };
                                    updatedPenceramah[malam] = e.target.value;
                                    onUpdateRamadhan({
                                        petugas: { ...ramadhan.petugas, penceramah: updatedPenceramah },
                                    });
                                }}
                                className="w-full bg-transparent text-[var(--color-text-primary)] text-sm focus:outline-none border-b border-transparent focus:border-[var(--color-accent)] transition-colors py-1"
                            />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    </div>
);
