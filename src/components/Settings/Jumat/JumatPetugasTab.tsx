import React, { useMemo } from 'react';
import { Users, Calendar, ChevronUp, ChevronDown, Plus, Landmark, Tv, History, Trash2 } from 'lucide-react';
import { JumatSettings } from '../../../types/appState';
import { findEffectivePetugasJumatDate, isPetugasJumatInEffectiveRange } from '../../../contexts/appState/helpers';
import DebouncedTextInput from '../Shared/DebouncedTextInput';

export interface JumatPetugasTabProps {
    jumat: JumatSettings;
    onUpdateJumat: (updates: Partial<JumatSettings>) => void;
}

const snapToNearestFriday = (dateStr: string): string => {
    const d = new Date(dateStr);
    const day = d.getDay();
    const diff = day <= 5 ? 5 - day : 6;
    d.setDate(d.getDate() + diff);
    return d.toISOString().split('T')[0];
};

export const JumatPetugasTab: React.FC<JumatPetugasTabProps> = ({ jumat, onUpdateJumat }) => {
    const now = useMemo(() => new Date(), []);
    const effectivePetugasOnTV = useMemo(
        () => findEffectivePetugasJumatDate(jumat.petugas.records, now),
        [jumat.petugas.records, now]
    );

    const getPetugasStatus = (date: string) => {
        const today = now.toISOString().split('T')[0];
        if (date === effectivePetugasOnTV) return 'aktif';
        if (isPetugasJumatInEffectiveRange(date, now)) return 'aktif';
        if (date > today) return 'akan';
        return 'lewat';
    };

    const handleStepPetugasDate = (days: number) => {
        const current = new Date(jumat.petugas.selectedDate);
        current.setDate(current.getDate() + days);
        const snapped = snapToNearestFriday(current.toISOString().split('T')[0]);
        onUpdateJumat({ petugas: { ...jumat.petugas, selectedDate: snapped } });
    };

    const handleSavePetugasRecord = () => {
        const date = jumat.petugas.selectedDate;
        onUpdateJumat({
            petugas: {
                ...jumat.petugas,
                records: {
                    ...jumat.petugas.records,
                    [date]: {
                        khotib: jumat.petugas.khotib,
                        imam: jumat.petugas.imam,
                        muadzin: jumat.petugas.muadzin,
                    },
                },
            },
        });
    };

    const handleDeletePetugasRecord = (date: string) => {
        const newRecords = { ...jumat.petugas.records };
        delete newRecords[date];
        onUpdateJumat({
            petugas: {
                ...jumat.petugas,
                records: newRecords,
            },
        });
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <section className="space-y-4">
                <h3 className="text-xl font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                    <Users className="w-6 h-6 text-[var(--color-accent)]" />
                    Penjadwalan Petugas Jum'at
                </h3>

                <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-6">
                    {/* Date Selection for Petugas */}
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider">
                            Jadwal Untuk Tanggal
                        </label>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => handleStepPetugasDate(-7)}
                                className="w-12 h-12 flex items-center justify-center rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-[var(--color-text-primary)] hover:bg-[var(--color-accent)] hover:text-white transition-all shadow-sm"
                            >
                                <ChevronDown className="w-5 h-5" />
                            </button>
                            <div className="relative flex-1">
                                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-secondary)]" />
                                <input
                                    type="date"
                                    value={jumat.petugas.selectedDate}
                                    onChange={(e) => {
                                        const snapped = snapToNearestFriday(e.target.value);
                                        onUpdateJumat({ petugas: { ...jumat.petugas, selectedDate: snapped } });
                                        e.target.blur();
                                    }}
                                    className="w-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] pl-10 pr-4 py-3 rounded-xl border border-[var(--color-border)] focus:ring-2 focus:ring-[var(--color-accent)] transition-all font-mono font-bold"
                                />
                            </div>
                            <button
                                type="button"
                                onClick={() => handleStepPetugasDate(7)}
                                className="w-12 h-12 flex items-center justify-center rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-[var(--color-text-primary)] hover:bg-[var(--color-accent)] hover:text-white transition-all shadow-sm"
                            >
                                <ChevronUp className="w-5 h-5" />
                            </button>
                        </div>
                        <p className="text-[10px] text-amber-500 italic font-bold">
                            * Petugas akan otomatis tampil mulai 6 hari sebelum tanggal terpilih.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <DebouncedTextInput
                            label="Khotib"
                            value={jumat.petugas.khotib}
                            onChange={(v) => onUpdateJumat({ petugas: { ...jumat.petugas, khotib: v } })}
                        />
                        <DebouncedTextInput
                            label="Imam"
                            value={jumat.petugas.imam}
                            onChange={(v) => onUpdateJumat({ petugas: { ...jumat.petugas, imam: v } })}
                        />
                        <DebouncedTextInput
                            label="Muadzin"
                            value={jumat.petugas.muadzin}
                            onChange={(v) => onUpdateJumat({ petugas: { ...jumat.petugas, muadzin: v } })}
                        />
                    </div>

                    <button
                        type="button"
                        onClick={handleSavePetugasRecord}
                        className="w-full py-4 bg-[var(--color-accent)] hover:brightness-110 text-[var(--color-accent-content)] rounded-xl font-black text-sm transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2"
                    >
                        <Plus className="w-5 h-5" />
                        SIMPAN JADWAL PETUGAS
                    </button>
                </div>
            </section>

            {/* Recent Petugas Records Table */}
            <section className="space-y-4">
                <h4 className="text-sm font-bold text-[var(--color-text-secondary)] uppercase tracking-wider flex items-center gap-2">
                    <Landmark className="w-4 h-4 text-emerald-500" />
                    Riwayat &amp; Jadwal Mendatang
                </h4>
                <div className="overflow-hidden rounded-xl border border-[var(--color-border)]">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] font-bold uppercase text-[10px] tracking-widest border-b border-[var(--color-border)]">
                            <tr>
                                <th className="px-4 py-3">Tanggal Jumat</th>
                                <th className="px-4 py-3">Khotib</th>
                                <th className="px-4 py-3">Imam</th>
                                <th className="px-4 py-3">Muadzin</th>
                                <th className="px-4 py-3 text-center w-16">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--color-border)]">
                            {Object.keys(jumat.petugas.records || {}).length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-4 py-8 text-center text-[var(--color-text-secondary)] italic opacity-50">
                                        Belum ada jadwal yang disimpan
                                    </td>
                                </tr>
                            ) : (
                                Object.keys(jumat.petugas.records)
                                    .sort()
                                    .reverse()
                                    .map((date) => {
                                        const rec = jumat.petugas.records[date];
                                        const status = getPetugasStatus(date);
                                        const statusBadge = {
                                            aktif: (
                                                <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/30">
                                                    <Tv className="w-2.5 h-2.5" />
                                                    Aktif di TV
                                                </span>
                                            ),
                                            akan: (
                                                <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full border border-blue-500/30">
                                                    🕐 Akan Datang
                                                </span>
                                            ),
                                            lewat: (
                                                <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase bg-gray-500/10 text-gray-500 px-2 py-0.5 rounded-full border border-gray-500/20">
                                                    ⏮ Lewat
                                                </span>
                                            ),
                                        }[status];
                                        return (
                                            <tr
                                                key={date}
                                                className={`hover:bg-[var(--color-bg-primary)] transition-colors group ${
                                                    date === jumat.petugas.selectedDate ? 'bg-[var(--color-accent)]/10' : ''
                                                }`}
                                            >
                                                <td className="px-4 py-3 font-mono font-bold">
                                                    <div>{date}</div>
                                                    <div className="mt-1">{statusBadge}</div>
                                                </td>
                                                <td className="px-4 py-3">{rec.khotib}</td>
                                                <td className="px-4 py-3">{rec.imam}</td>
                                                <td className="px-4 py-3">{rec.muadzin}</td>
                                                <td className="px-4 py-3 text-center">
                                                    <div className="flex gap-1 justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                onUpdateJumat({
                                                                    petugas: {
                                                                        ...jumat.petugas,
                                                                        selectedDate: date,
                                                                        khotib: rec.khotib,
                                                                        imam: rec.imam,
                                                                        muadzin: rec.muadzin,
                                                                    },
                                                                })
                                                            }
                                                            className="p-2 text-[var(--color-accent)] hover:bg-[var(--color-accent)]/10 rounded-lg"
                                                        >
                                                            <History className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeletePetugasRecord(date)}
                                                            className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
};
