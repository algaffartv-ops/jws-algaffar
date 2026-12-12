import React from 'react';
import { Trash2, Plus, Star, RotateCcw, Moon, Calendar } from 'lucide-react';
import { IslamicEventItem } from '../../../types/appState';
import { HIJRI_MONTHS } from '../../../utils/hijri';

export interface InfoIslamicEventsTabProps {
    events: IslamicEventItem[];
    enableSunnahFasting: boolean;
    sunnahFastingFontScale: number;
    lookaheadDays: number;
    onToggleSunnahFasting: () => void;
    onChangeSunnahFastingFontScale: (scale: number) => void;
    onChangeLookaheadDays: (days: number) => void;
    onAddEvent: () => void;
    onUpdateEvent: (id: string, updates: Partial<IslamicEventItem>) => void;
    onRemoveEvent: (id: string) => void;
    onResetDefault: () => void;
}

export const InfoIslamicEventsTab: React.FC<InfoIslamicEventsTabProps> = ({
    events,
    enableSunnahFasting,
    sunnahFastingFontScale,
    lookaheadDays,
    onToggleSunnahFasting,
    onChangeSunnahFastingFontScale,
    onChangeLookaheadDays,
    onAddEvent,
    onUpdateEvent,
    onRemoveEvent,
    onResetDefault,
}) => (
    <>
        <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
                <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-1 flex items-center gap-2">
                    <Star className="w-5 h-5 text-amber-400" />
                    Kelola Agenda Islami &amp; Hari Besar (PHBI)
                </h3>
                <p className="text-sm text-[var(--color-text-secondary)]">
                    Tambah, ubah, atau hapus daftar agenda Islami (berdasarkan kalender Hijriyah, Masehi, maupun teks bebas).
                </p>
            </div>
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    onClick={onResetDefault}
                    className="flex items-center gap-2 px-3 py-2 bg-[var(--color-bg-secondary)] hover:bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] border border-[var(--color-border)] rounded-lg transition-colors text-xs font-bold"
                    title="Kembalikan daftar PHBI standar"
                >
                    <RotateCcw className="w-4 h-4" />
                    Reset Default PHBI
                </button>
                <button
                    type="button"
                    onClick={onAddEvent}
                    className="flex items-center gap-2 px-4 py-2 bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-accent-content)] rounded-lg transition-colors font-medium text-sm"
                >
                    <Plus className="w-4 h-4" />
                    Tambah Agenda Islami
                </button>
            </div>
        </div>

        {/* Pengaturan Otomatis Puasa Sunnah & Rentang Hari */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[var(--color-bg-secondary)] p-4 rounded-xl border border-[var(--color-border)]">
            <div className="space-y-3">
                <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400">
                            <Moon className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-sm font-bold text-[var(--color-text-primary)]">
                                Info Puasa Sunnah Otomatis
                            </div>
                            <div className="text-xs text-[var(--color-text-secondary)]">
                                Tampilkan pengingat Puasa Senin-Kamis, Ayyamul Bidh, &amp; Syawal
                            </div>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onToggleSunnahFasting}
                        className={`px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                            enableSunnahFasting
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                        }`}
                    >
                        {enableSunnahFasting ? 'AKTIF' : 'NONAKTIF'}
                    </button>
                </div>
                <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--color-border)]/60">
                    <span className="text-xs text-[var(--color-text-secondary)] font-semibold">
                        Ukuran Font Puasa Sunnah
                    </span>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => onChangeSunnahFastingFontScale(Math.max(60, sunnahFastingFontScale - 5))}
                            className="px-2.5 py-1 rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-xs font-bold text-[var(--color-text-primary)] hover:border-[var(--color-accent)]"
                        >
                            -
                        </button>
                        <span className="w-12 text-center text-xs font-mono font-bold text-[var(--color-text-primary)]">
                            {sunnahFastingFontScale}%
                        </span>
                        <button
                            type="button"
                            onClick={() => onChangeSunnahFastingFontScale(Math.min(160, sunnahFastingFontScale + 5))}
                            className="px-2.5 py-1 rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-xs font-bold text-[var(--color-text-primary)] hover:border-[var(--color-accent)]"
                        >
                            +
                        </button>
                        {sunnahFastingFontScale !== 100 && (
                            <button
                                type="button"
                                onClick={() => onChangeSunnahFastingFontScale(100)}
                                className="px-2 py-1 rounded-lg text-[11px] font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] border border-[var(--color-border)]"
                            >
                                Default
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <div className="flex items-center justify-between gap-4 border-t md:border-t-0 md:border-l border-[var(--color-border)] pt-3 md:pt-0 md:pl-4">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400">
                        <Calendar className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="text-sm font-bold text-[var(--color-text-primary)]">
                            Rentang Deteksi Agenda
                        </div>
                        <div className="text-xs text-[var(--color-text-secondary)]">
                            Tampilkan agenda yang akan datang dalam X hari ke depan
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <input
                        type="number"
                        min={7}
                        max={365}
                        value={lookaheadDays}
                        onChange={(e) =>
                            onChangeLookaheadDays(Math.max(7, Math.min(365, parseInt(e.target.value, 10) || 60)))
                        }
                        className="w-20 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-1.5 text-sm font-mono font-bold text-center text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                    />
                    <span className="text-xs text-[var(--color-text-secondary)] font-semibold">Hari</span>
                </div>
            </div>
        </div>

        {/* Daftar CRUD Agenda Islami */}
        <div className="space-y-3">
            {events.length === 0 ? (
                <div className="text-center py-12 bg-[var(--color-bg-secondary)]/50 rounded-xl border border-dashed border-[var(--color-border)]">
                    <p className="text-[var(--color-text-secondary)]">
                        Belum ada agenda Islami. Klik "Tambah Agenda Islami" atau "Reset Default PHBI".
                    </p>
                </div>
            ) : (
                events.map((ev) => (
                    <div
                        key={ev.id}
                        className="bg-[var(--color-bg-secondary)] p-4 rounded-xl border border-[var(--color-border)]"
                    >
                        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                            <div className="flex-1 w-full grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs text-[var(--color-text-secondary)] mb-1 font-bold uppercase tracking-wider">
                                        Nama Agenda / PHBI
                                    </label>
                                    <input
                                        type="text"
                                        value={ev.name}
                                        onChange={(e) => onUpdateEvent(ev.id, { name: e.target.value })}
                                        className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                        placeholder="Contoh: Maulid Nabi SAW"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs text-[var(--color-text-secondary)] mb-1 font-bold uppercase tracking-wider">
                                        Jenis Waktu
                                    </label>
                                    <select
                                        value={ev.type}
                                        onChange={(e) => {
                                            const newType = e.target.value as IslamicEventItem['type'];
                                            onUpdateEvent(ev.id, {
                                                type: newType,
                                                hijriMonth: ev.hijriMonth || 1,
                                                hijriDay: ev.hijriDay || 1,
                                                gregorianDate:
                                                    ev.gregorianDate || new Date().toISOString().split('T')[0],
                                                customSubtitle: ev.customSubtitle || 'Agenda Masjid',
                                            });
                                        }}
                                        className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                    >
                                        <option value="hijri">Kalender Hijriyah (Hitung Mundur)</option>
                                        <option value="gregorian">Tanggal Masehi (Hitung Mundur)</option>
                                        <option value="custom">Teks Bebas / Manual</option>
                                    </select>
                                </div>

                                <div>
                                    {ev.type === 'hijri' && (
                                        <>
                                            <label className="block text-xs text-[var(--color-text-secondary)] mb-1 font-bold uppercase tracking-wider">
                                                Tanggal &amp; Bulan Hijriyah
                                            </label>
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="number"
                                                    min={1}
                                                    max={30}
                                                    value={ev.hijriDay || 1}
                                                    onChange={(e) =>
                                                        onUpdateEvent(ev.id, {
                                                            hijriDay: Math.max(
                                                                1,
                                                                Math.min(30, parseInt(e.target.value, 10) || 1)
                                                            ),
                                                        })
                                                    }
                                                    className="w-20 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm font-mono font-bold text-center text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                                />
                                                <select
                                                    value={ev.hijriMonth || 1}
                                                    onChange={(e) =>
                                                        onUpdateEvent(ev.id, {
                                                            hijriMonth: parseInt(e.target.value, 10),
                                                        })
                                                    }
                                                    className="flex-1 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                                >
                                                    {HIJRI_MONTHS.map((mName, idx) => (
                                                        <option key={idx + 1} value={idx + 1}>
                                                            {idx + 1}. {mName}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </>
                                    )}

                                    {ev.type === 'gregorian' && (
                                        <>
                                            <label className="block text-xs text-[var(--color-text-secondary)] mb-1 font-bold uppercase tracking-wider">
                                                Pilih Tanggal Masehi
                                            </label>
                                            <input
                                                type="date"
                                                value={ev.gregorianDate || ''}
                                                onChange={(e) =>
                                                    onUpdateEvent(ev.id, { gregorianDate: e.target.value })
                                                }
                                                className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                            />
                                        </>
                                    )}

                                    {ev.type === 'custom' && (
                                        <>
                                            <label className="block text-xs text-[var(--color-text-secondary)] mb-1 font-bold uppercase tracking-wider">
                                                Keterangan Waktu / Badge
                                            </label>
                                            <input
                                                type="text"
                                                value={ev.customSubtitle || ''}
                                                onChange={(e) =>
                                                    onUpdateEvent(ev.id, { customSubtitle: e.target.value })
                                                }
                                                className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                                placeholder="Contoh: Ahad Pekan Depan"
                                            />
                                        </>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center gap-2 self-end pb-0.5">
                                <button
                                    type="button"
                                    onClick={() => onUpdateEvent(ev.id, { enabled: !ev.enabled })}
                                    className={`px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                                        ev.enabled
                                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                            : 'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                                    }`}
                                >
                                    {ev.enabled ? 'AKTIF' : 'NONAKTIF'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onRemoveEvent(ev.id)}
                                    className="p-2 bg-red-500/20 text-red-400 hover:bg-red-500/30 rounded-lg transition-colors border border-red-500/30"
                                    title="Hapus Agenda"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 mt-3 pt-3 border-t border-[var(--color-border)]/60">
                            <span className="text-xs text-[var(--color-text-secondary)] font-semibold">
                                Ukuran Font Agenda / PHBI (Default: 100%)
                            </span>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() =>
                                        onUpdateEvent(ev.id, {
                                            fontScale: Math.max(60, (ev.fontScale ?? 100) - 5),
                                        })
                                    }
                                    className="px-2.5 py-1 rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-xs font-bold text-[var(--color-text-primary)] hover:border-[var(--color-accent)]"
                                >
                                    -
                                </button>
                                <span className="w-14 text-center text-xs font-mono font-bold text-[var(--color-text-primary)]">
                                    {ev.fontScale ?? 100}%
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        onUpdateEvent(ev.id, {
                                            fontScale: Math.min(160, (ev.fontScale ?? 100) + 5),
                                        })
                                    }
                                    className="px-2.5 py-1 rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-xs font-bold text-[var(--color-text-primary)] hover:border-[var(--color-accent)]"
                                >
                                    +
                                </button>
                                {(ev.fontScale ?? 100) !== 100 && (
                                    <button
                                        type="button"
                                        onClick={() => onUpdateEvent(ev.id, { fontScale: 100 })}
                                        className="px-2 py-1 rounded-lg text-[11px] font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] border border-[var(--color-border)]"
                                    >
                                        Default
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                ))
            )}
        </div>
    </>
);
