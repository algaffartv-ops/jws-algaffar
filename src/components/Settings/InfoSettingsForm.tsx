import { useState } from 'react';
import { Trash2, Plus, Info, Star, RotateCcw, Moon, Calendar } from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import { InfoItem, IslamicEventItem, DEFAULT_ISLAMIC_EVENTS, InfoSettings } from '../../types/appState';
import { HIJRI_MONTHS } from '../../utils/hijri';

const InfoSettingsForm = () => {
    const { settings, setSettings } = useAppState();
    const [activeSubTab, setActiveSubTab] = useState<'umum' | 'islami'>('umum');

    const infoSettings: InfoSettings = {
        items: settings.info?.items || [],
        islamicEvents: settings.info?.islamicEvents || DEFAULT_ISLAMIC_EVENTS,
        enableSunnahFasting: settings.info?.enableSunnahFasting ?? true,
        lookaheadDays: settings.info?.lookaheadDays ?? 60,
    };

    const updateInfoSettings = (updates: Partial<InfoSettings>) => {
        setSettings({
            ...settings,
            info: {
                ...infoSettings,
                ...updates,
            },
        });
    };

    // ==================== KARTU INFORMASI UMUM CRUD ====================
    const addItem = () => {
        const newItem: InfoItem = {
            id: Date.now().toString(),
            title: 'INFO BARU',
            content: 'Isi pengumuman di sini',
            subtitle: '',
            enabled: true,
        };
        updateInfoSettings({ items: [...infoSettings.items, newItem] });
    };

    const removeItem = (id: string) => {
        updateInfoSettings({ items: infoSettings.items.filter(item => item.id !== id) });
    };

    const updateItem = (id: string, updates: Partial<InfoItem>) => {
        updateInfoSettings({
            items: infoSettings.items.map(item =>
                item.id === id ? { ...item, ...updates } : item
            ),
        });
    };

    // ==================== AGENDA ISLAMI CRUD ====================
    const islamicEvents = infoSettings.islamicEvents || DEFAULT_ISLAMIC_EVENTS;

    const addIslamicEvent = () => {
        const newEvent: IslamicEventItem = {
            id: `agenda-${Date.now()}`,
            name: 'Agenda Islami Baru',
            type: 'hijri',
            hijriMonth: 1,
            hijriDay: 1,
            gregorianDate: new Date().toISOString().split('T')[0],
            customSubtitle: 'Agenda Masjid',
            enabled: true,
        };
        updateInfoSettings({ islamicEvents: [newEvent, ...islamicEvents] });
    };

    const removeIslamicEvent = (id: string) => {
        updateInfoSettings({
            islamicEvents: islamicEvents.filter(ev => ev.id !== id),
        });
    };

    const updateIslamicEvent = (id: string, updates: Partial<IslamicEventItem>) => {
        updateInfoSettings({
            islamicEvents: islamicEvents.map(ev =>
                ev.id === id ? { ...ev, ...updates } : ev
            ),
        });
    };

    const resetIslamicEventsToDefault = () => {
        updateInfoSettings({
            islamicEvents: DEFAULT_ISLAMIC_EVENTS,
            enableSunnahFasting: true,
            lookaheadDays: 60,
        });
    };

    return (
        <div className="space-y-6">
            {/* Sub-tab Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
                <div className="flex items-center gap-2 bg-[var(--color-bg-secondary)] p-1.5 rounded-xl border border-[var(--color-border)]">
                    <button
                        onClick={() => setActiveSubTab('umum')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                            activeSubTab === 'umum'
                                ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)] shadow-md'
                                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                        }`}
                    >
                        <Info className="w-4 h-4" />
                        Kartu Informasi Umum
                    </button>
                    <button
                        onClick={() => setActiveSubTab('islami')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                            activeSubTab === 'islami'
                                ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)] shadow-md'
                                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                        }`}
                    >
                        <Star className="w-4 h-4" />
                        Agenda Islami & PHBI
                    </button>
                </div>
            </div>

            {activeSubTab === 'umum' ? (
                <>
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-1 flex items-center gap-2">
                                <Info className="w-5 h-5 text-[var(--color-accent)]" />
                                Kartu Informasi Masjid
                            </h3>
                            <p className="text-sm text-[var(--color-text-secondary)]">
                                Kelola data pengumuman & kajian yang tampil di kartu informasi utama secara bergantian.
                            </p>
                        </div>
                        <button
                            onClick={addItem}
                            className="flex items-center gap-2 px-4 py-2 bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-accent-content)] rounded-lg transition-colors font-medium"
                        >
                            <Plus className="w-4 h-4" />
                            Tambah Item
                        </button>
                    </div>

                    <div className="space-y-3">
                        {infoSettings.items.length === 0 ? (
                            <div className="text-center py-12 bg-[var(--color-bg-secondary)]/50 rounded-xl border border-dashed border-[var(--color-border)]">
                                <p className="text-[var(--color-text-secondary)]">Belum ada informasi. Klik tombol di atas untuk menambah.</p>
                            </div>
                        ) : (
                            infoSettings.items.map((item) => (
                                <div key={item.id} className="bg-[var(--color-bg-secondary)] p-4 rounded-xl border border-[var(--color-border)] space-y-4">
                                    <div className="flex items-center justify-between gap-4">
                                        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
                                            <div>
                                                <label className="block text-xs text-[var(--color-text-secondary)] mb-1 font-bold uppercase tracking-wider">Judul / Label</label>
                                                <input
                                                    type="text"
                                                    value={item.title}
                                                    onChange={(e) => updateItem(item.id, { title: e.target.value })}
                                                    className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                                    placeholder="INFO KAJIAN"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs text-[var(--color-text-secondary)] mb-1 font-bold uppercase tracking-wider">Isi Berita</label>
                                                <input
                                                    type="text"
                                                    value={item.content}
                                                    onChange={(e) => updateItem(item.id, { content: e.target.value })}
                                                    className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                                    placeholder="Memahami Makna Sholat"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs text-[var(--color-text-secondary)] mb-1 font-bold uppercase tracking-wider">Sub-judul / Ket. Waktu</label>
                                                <input
                                                    type="text"
                                                    value={item.subtitle}
                                                    onChange={(e) => updateItem(item.id, { subtitle: e.target.value })}
                                                    className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                                    placeholder="Bakda Maghrib @ Masjid Utama"
                                                />
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 self-end pb-1">
                                            <button
                                                onClick={() => updateItem(item.id, { enabled: !item.enabled })}
                                                className={`px-3 py-2 rounded-lg text-xs font-bold transition-all ${item.enabled
                                                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                                    : 'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                                                    }`}
                                            >
                                                {item.enabled ? 'AKTIF' : 'NONAKTIF'}
                                            </button>
                                            <button
                                                onClick={() => removeItem(item.id)}
                                                className="p-2 bg-red-500/20 text-red-400 hover:bg-red-500/30 rounded-lg transition-colors border border-red-500/30"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </>
            ) : (
                <>
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-1 flex items-center gap-2">
                                <Star className="w-5 h-5 text-amber-400" />
                                Kelola Agenda Islami & Hari Besar (PHBI)
                            </h3>
                            <p className="text-sm text-[var(--color-text-secondary)]">
                                Tambah, ubah, atau hapus daftar agenda Islami (berdasarkan kalender Hijriyah, Masehi, maupun teks bebas).
                            </p>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={resetIslamicEventsToDefault}
                                className="flex items-center gap-2 px-3 py-2 bg-[var(--color-bg-secondary)] hover:bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] border border-[var(--color-border)] rounded-lg transition-colors text-xs font-bold"
                                title="Kembalikan daftar PHBI standar"
                            >
                                <RotateCcw className="w-4 h-4" />
                                Reset Default PHBI
                            </button>
                            <button
                                onClick={addIslamicEvent}
                                className="flex items-center gap-2 px-4 py-2 bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-accent-content)] rounded-lg transition-colors font-medium text-sm"
                            >
                                <Plus className="w-4 h-4" />
                                Tambah Agenda Islami
                            </button>
                        </div>
                    </div>

                    {/* Pengaturan Otomatis Puasa Sunnah & Rentang Hari */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[var(--color-bg-secondary)] p-4 rounded-xl border border-[var(--color-border)]">
                        <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400">
                                    <Moon className="w-5 h-5" />
                                </div>
                                <div>
                                    <div className="text-sm font-bold text-[var(--color-text-primary)]">Info Puasa Sunnah Otomatis</div>
                                    <div className="text-xs text-[var(--color-text-secondary)]">Tampilkan pengingat Puasa Senin-Kamis, Ayyamul Bidh, & Syawal</div>
                                </div>
                            </div>
                            <button
                                onClick={() => updateInfoSettings({ enableSunnahFasting: !infoSettings.enableSunnahFasting })}
                                className={`px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                                    infoSettings.enableSunnahFasting
                                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                        : 'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                                }`}
                            >
                                {infoSettings.enableSunnahFasting ? 'AKTIF' : 'NONAKTIF'}
                            </button>
                        </div>

                        <div className="flex items-center justify-between gap-4 border-t md:border-t-0 md:border-l border-[var(--color-border)] pt-3 md:pt-0 md:pl-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400">
                                    <Calendar className="w-5 h-5" />
                                </div>
                                <div>
                                    <div className="text-sm font-bold text-[var(--color-text-primary)]">Rentang Deteksi Agenda</div>
                                    <div className="text-xs text-[var(--color-text-secondary)]">Tampilkan agenda yang akan datang dalam X hari ke depan</div>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <input
                                    type="number"
                                    min={7}
                                    max={365}
                                    value={infoSettings.lookaheadDays ?? 60}
                                    onChange={(e) => updateInfoSettings({ lookaheadDays: Math.max(7, Math.min(365, parseInt(e.target.value, 10) || 60)) })}
                                    className="w-20 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-1.5 text-sm font-mono font-bold text-center text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                />
                                <span className="text-xs text-[var(--color-text-secondary)] font-semibold">Hari</span>
                            </div>
                        </div>
                    </div>

                    {/* Daftar CRUD Agenda Islami */}
                    <div className="space-y-3">
                        {islamicEvents.length === 0 ? (
                            <div className="text-center py-12 bg-[var(--color-bg-secondary)]/50 rounded-xl border border-dashed border-[var(--color-border)]">
                                <p className="text-[var(--color-text-secondary)]">Belum ada agenda Islami. Klik "Tambah Agenda Islami" atau "Reset Default PHBI".</p>
                            </div>
                        ) : (
                            islamicEvents.map((ev) => (
                                <div key={ev.id} className="bg-[var(--color-bg-secondary)] p-4 rounded-xl border border-[var(--color-border)]">
                                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                                        <div className="flex-1 w-full grid grid-cols-1 md:grid-cols-3 gap-4">
                                            {/* Nama Agenda */}
                                            <div>
                                                <label className="block text-xs text-[var(--color-text-secondary)] mb-1 font-bold uppercase tracking-wider">
                                                    Nama Agenda / PHBI
                                                </label>
                                                <input
                                                    type="text"
                                                    value={ev.name}
                                                    onChange={(e) => updateIslamicEvent(ev.id, { name: e.target.value })}
                                                    className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                                    placeholder="Contoh: Maulid Nabi SAW"
                                                />
                                            </div>

                                            {/* Tipe Penjadwalan */}
                                            <div>
                                                <label className="block text-xs text-[var(--color-text-secondary)] mb-1 font-bold uppercase tracking-wider">
                                                    Jenis Waktu
                                                </label>
                                                <select
                                                    value={ev.type}
                                                    onChange={(e) => {
                                                        const newType = e.target.value as IslamicEventItem['type'];
                                                        updateIslamicEvent(ev.id, {
                                                            type: newType,
                                                            hijriMonth: ev.hijriMonth || 1,
                                                            hijriDay: ev.hijriDay || 1,
                                                            gregorianDate: ev.gregorianDate || new Date().toISOString().split('T')[0],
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

                                            {/* Parameter Waktu Berdasarkan Tipe */}
                                            <div>
                                                {ev.type === 'hijri' && (
                                                    <>
                                                        <label className="block text-xs text-[var(--color-text-secondary)] mb-1 font-bold uppercase tracking-wider">
                                                            Tanggal & Bulan Hijriyah
                                                        </label>
                                                        <div className="flex items-center gap-2">
                                                            <input
                                                                type="number"
                                                                min={1}
                                                                max={30}
                                                                value={ev.hijriDay || 1}
                                                                onChange={(e) => updateIslamicEvent(ev.id, { hijriDay: Math.max(1, Math.min(30, parseInt(e.target.value, 10) || 1)) })}
                                                                className="w-20 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm font-mono font-bold text-center text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                                            />
                                                            <select
                                                                value={ev.hijriMonth || 1}
                                                                onChange={(e) => updateIslamicEvent(ev.id, { hijriMonth: parseInt(e.target.value, 10) })}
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
                                                            onChange={(e) => updateIslamicEvent(ev.id, { gregorianDate: e.target.value })}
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
                                                            onChange={(e) => updateIslamicEvent(ev.id, { customSubtitle: e.target.value })}
                                                            className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                                            placeholder="Contoh: Ahad Pekan Depan"
                                                        />
                                                    </>
                                                )}
                                            </div>
                                        </div>

                                        {/* Aksi Enable/Disable & Delete */}
                                        <div className="flex items-center gap-2 self-end pb-0.5">
                                            <button
                                                onClick={() => updateIslamicEvent(ev.id, { enabled: !ev.enabled })}
                                                className={`px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                                                    ev.enabled
                                                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                                        : 'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                                                }`}
                                            >
                                                {ev.enabled ? 'AKTIF' : 'NONAKTIF'}
                                            </button>
                                            <button
                                                onClick={() => removeIslamicEvent(ev.id)}
                                                className="p-2 bg-red-500/20 text-red-400 hover:bg-red-500/30 rounded-lg transition-colors border border-red-500/30"
                                                title="Hapus Agenda"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </>
            )}
        </div>
    );
};

export default InfoSettingsForm;
