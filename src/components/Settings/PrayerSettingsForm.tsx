import { ChevronUp, ChevronDown, MapPin, Timer } from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import {
    PrayerId,
    PrayerStateSettings,
} from '../../types/appState';
import {
    PrayerSettings,
    PrayerCorrections,
    CALCULATION_METHODS,
    MADHAB_LIST,
    TIMEZONE_LIST,
    PRAYER_LABELS,
} from '../../types/prayerSettings';
import DebouncedTextInput from './Shared/DebouncedTextInput';

interface PrayerSettingsFormProps {
    settings: PrayerSettings;
    corrections: PrayerCorrections;
    onSettingsChange: (settings: PrayerSettings) => void;
    onCorrectionsChange: (corrections: PrayerCorrections) => void;
}

// Reusable number stepper component with +/- buttons
interface NumberStepperProps {
    value: number;
    onChange: (value: number) => void;
    min?: number;
    max?: number;
    step?: number;
    label: string;
    unit?: string;
    disabled?: boolean;
}

const NumberStepper = ({ value, onChange, min = -10, max = 10, step = 1, label, unit = 'min', disabled = false }: NumberStepperProps) => {
    const increment = () => {
        if (!disabled && value + step <= max) onChange(value + step);
    };

    const decrement = () => {
        if (!disabled && value - step >= min) onChange(value - step);
    };

    return (
        <div className={`flex items-center justify-between bg-[var(--color-bg-secondary)] rounded-xl p-3 border border-[var(--color-border)] transition-opacity ${disabled ? 'opacity-50 pointer-events-none' : ''}`}>
            <span className="text-[var(--color-text-primary)] font-medium">{label}</span>
            <div className="flex items-center gap-2">
                <button
                    onClick={decrement}
                    disabled={value <= min || disabled}
                    className="w-10 h-10 flex items-center justify-center rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-[var(--color-text-primary)] hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-content)] transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                >
                    <ChevronDown className="w-5 h-5" />
                </button>
                <div className="flex items-center gap-1">
                    <input
                        type="number"
                        value={value}
                        onChange={(e) => {
                            const newVal = parseInt(e.target.value) || 0;
                            if (newVal >= min && newVal <= max) onChange(newVal);
                        }}
                        min={min}
                        max={max}
                        disabled={disabled}
                        className={`w-14 text-center text-lg font-bold bg-transparent border-b-2 border-[var(--color-border)] focus:border-[var(--color-accent)] outline-none ${value > 0 ? 'text-green-500' : value < 0 ? 'text-red-500' : 'text-[var(--color-text-primary)]'}`}
                    />
                    <span className="text-xs text-[var(--color-text-secondary)]">{unit}</span>
                </div>
                <button
                    onClick={increment}
                    disabled={value >= max || disabled}
                    className="w-10 h-10 flex items-center justify-center rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-[var(--color-text-primary)] hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-content)] transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                >
                    <ChevronUp className="w-5 h-5" />
                </button>
            </div>
        </div>
    );
};

// Coordinate stepper with finer control
interface CoordinateStepperProps {
    value: number;
    onChange: (value: number) => void;
    label: string;
    min?: number;
    max?: number;
}

const CoordinateStepper = ({ value, onChange, label, min = -90, max = 90 }: CoordinateStepperProps) => {
    const increment = () => {
        const newVal = Math.round((value + 0.0001) * 10000) / 10000;
        if (newVal <= max) onChange(newVal);
    };

    const decrement = () => {
        const newVal = Math.round((value - 0.0001) * 10000) / 10000;
        if (newVal >= min) onChange(newVal);
    };

    return (
        <div className="flex items-center justify-between bg-[var(--color-bg-secondary)] rounded-xl p-3 border border-[var(--color-border)]">
            <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[var(--color-accent)]" />
                <span className="text-[var(--color-text-primary)] font-medium">{label}</span>
            </div>
            <div className="flex items-center gap-2">
                <button
                    onClick={decrement}
                    className="w-10 h-10 flex items-center justify-center rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-[var(--color-text-primary)] hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-content)] transition-all"
                >
                    <ChevronDown className="w-5 h-5" />
                </button>
                <input
                    type="number"
                    value={value}
                    onChange={(e) => {
                        const newVal = parseFloat(e.target.value) || 0;
                        if (newVal >= min && newVal <= max) onChange(Math.round(newVal * 10000) / 10000);
                    }}
                    step="0.0001"
                    min={min}
                    max={max}
                    className="w-28 text-center text-lg font-mono font-bold bg-transparent border-b-2 border-[var(--color-border)] focus:border-[var(--color-accent)] outline-none text-[var(--color-text-primary)]"
                />
                <button
                    onClick={increment}
                    className="w-10 h-10 flex items-center justify-center rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-[var(--color-text-primary)] hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-content)] transition-all"
                >
                    <ChevronUp className="w-5 h-5" />
                </button>
            </div>
        </div>
    );
};

// Prayer card component
interface PrayerCardProps {
    prayerId: PrayerId;
    settings: PrayerStateSettings;
    onChange: (settings: PrayerStateSettings) => void;
}

const PrayerCard = ({ prayerId, settings, onChange }: PrayerCardProps) => {
    return (
        <div className="bg-[var(--color-bg-secondary)] rounded-xl p-5 border border-[var(--color-border)] shadow-sm hover:border-[var(--color-accent)]/30 transition-all">
            {/* Prayer Label - Centered on its own row */}
            <div className="text-center mb-5">
                <h4 className="text-xl font-black text-[var(--color-accent)] uppercase tracking-[0.2em] drop-shadow-sm">
                    {PRAYER_LABELS[prayerId as keyof typeof PRAYER_LABELS]}
                </h4>
            </div>

            {/* Toggles - On a separate row, centered */}
            <div className="flex items-center justify-center gap-5 mb-6 bg-[var(--color-bg-primary)]/40 p-3 rounded-xl border border-[var(--color-border)]">
                <div className="flex flex-col items-center gap-2 group" title="Aktifkan Tartil">
                    <span className="text-[9px] uppercase font-black text-[var(--color-text-secondary)] tracking-widest group-hover:text-emerald-500 transition-colors">Tartil</span>
                    <button
                        type="button"
                        className={`w-11 h-5.5 rounded-full p-1 transition-all duration-300 outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] ${settings.isTartil ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.4)]' : 'bg-[var(--color-border)]'
                            }`}
                        onClick={() => onChange({ ...settings, isTartil: !settings.isTartil })}
                    >
                        <div
                            className={`w-3.5 h-3.5 rounded-full bg-white shadow-sm transition-transform duration-300 ${settings.isTartil ? 'translate-x-5' : 'translate-x-0'
                                }`}
                        />
                    </button>
                </div>
                <div className="flex flex-col items-center gap-2 group" title="Aktifkan Tarhim">
                    <span className="text-[9px] uppercase font-black text-[var(--color-text-secondary)] tracking-widest group-hover:text-blue-500 transition-colors">Tarhim</span>
                    <button
                        type="button"
                        className={`w-11 h-5.5 rounded-full p-1 transition-all duration-300 outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] ${settings.isTarhim ? 'bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.4)]' : 'bg-[var(--color-border)]'
                            }`}
                        onClick={() => onChange({ ...settings, isTarhim: !settings.isTarhim })}
                    >
                        <div
                            className={`w-3.5 h-3.5 rounded-full bg-white shadow-sm transition-transform duration-300 ${settings.isTarhim ? 'translate-x-5' : 'translate-x-0'
                                }`}
                        />
                    </button>
                </div>
                <div className="flex flex-col items-center gap-2 group" title="Aktifkan Adzan">
                    <span className="text-[9px] uppercase font-black text-[var(--color-text-secondary)] tracking-widest group-hover:text-amber-500 transition-colors">Adzan</span>
                    <button
                        type="button"
                        className={`w-11 h-5.5 rounded-full p-1 transition-all duration-300 outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] ${settings.isAdzan ? 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.4)]' : 'bg-[var(--color-border)]'
                            }`}
                        onClick={() => onChange({ ...settings, isAdzan: !settings.isAdzan })}
                    >
                        <div
                            className={`w-3.5 h-3.5 rounded-full bg-white shadow-sm transition-transform duration-300 ${settings.isAdzan ? 'translate-x-5' : 'translate-x-0'
                                }`}
                        />
                    </button>
                </div>
            </div>

            <div className="space-y-2">
                <NumberStepper
                    label="Tartil"
                    value={settings.tartilDuration}
                    onChange={(v) => onChange({ ...settings, tartilDuration: v })}
                    min={5}
                    max={60}
                />
                <NumberStepper
                    label="Iqomah"
                    value={settings.iqomahDuration}
                    onChange={(v) => onChange({ ...settings, iqomahDuration: v })}
                    min={3}
                    max={15}
                />
                <NumberStepper
                    label="Sholat"
                    value={settings.sholatDuration}
                    onChange={(v) => onChange({ ...settings, sholatDuration: v })}
                    min={5}
                    max={30}
                />

                {/* Manual Adzan Duration (only effective if isAdzan is false) */}
                <NumberStepper
                    label="Adzan"
                    value={settings.adzanDuration}
                    onChange={(v) => onChange({ ...settings, adzanDuration: v })}
                    min={1}
                    max={15}
                    disabled={settings.isAdzan}
                />

                {/* Imam Name & Message */}
                <div className="space-y-3">
                    <DebouncedTextInput
                        label="👤 Nama Imam"
                        value={settings.imamName || ''}
                        onChange={(v) => onChange({ ...settings, imamName: v })}
                        placeholder="Contoh: Ust. Fulan"
                    />
                    <DebouncedTextInput
                        label="💬 Pesan Sholat"
                        value={settings.sholatMessage || ''}
                        onChange={(v) => onChange({ ...settings, sholatMessage: v })}
                        placeholder="Contoh: Rapatkan Shaf..."
                    />
                    <div className="pt-2 border-t border-[var(--color-border)] mt-2">
                        <DebouncedTextInput
                            label="🏷️ Tagline Adzan"
                            value={settings.adzanTagline || ''}
                            onChange={(v) => onChange({ ...settings, adzanTagline: v })}
                            placeholder="Contoh: Panggilan Suci"
                        />
                        <DebouncedTextInput
                            label="📜 Pesan Adzan"
                            value={settings.adzanMessage || ''}
                            onChange={(v) => onChange({ ...settings, adzanMessage: v })}
                            placeholder="Contoh: Fajar Menyingsing..."
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

const PrayerSettingsForm = ({
    settings,
    corrections,
    onSettingsChange,
    onCorrectionsChange,
}: PrayerSettingsFormProps) => {
    const { settings: appStateSettings, setSettings: setAppStateSettings } = useAppState();

    const updatePrayerSettings = (prayerId: PrayerId, prayerSettings: PrayerStateSettings) => {
        setAppStateSettings({
            ...appStateSettings,
            prayerSettings: {
                ...appStateSettings.prayerSettings,
                [prayerId]: prayerSettings,
            },
        });
    };

    const setAllToggles = (enable: boolean) => {
        const prayerIds: PrayerId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
        const updated = { ...appStateSettings.prayerSettings };
        for (const pid of prayerIds) {
            if (updated[pid]) {
                updated[pid] = {
                    ...updated[pid],
                    isTartil: enable,
                    isTarhim: enable,
                    isAdzan: enable,
                };
            }
        }
        setAppStateSettings({
            ...appStateSettings,
            prayerSettings: updated,
        });
    };

    const handleSettingChange = <K extends keyof PrayerSettings>(key: K, value: PrayerSettings[K]) => {
        onSettingsChange({ ...settings, [key]: value });
    };

    const handleCorrectionChange = (key: keyof PrayerCorrections, value: number) => {
        onCorrectionsChange({ ...corrections, [key]: value });
    };

    return (
        <div className="space-y-8">
            {/* Location Settings */}
            <section>
                <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-4">📍 Lokasi</h3>
                <div className="space-y-3">
                    {settings.latitude === 0 && settings.longitude === 0 && (
                        <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl flex gap-3 mb-2">
                            <span className="text-xl">⚠️</span>
                            <div>
                                <p className="text-sm font-bold text-amber-500">Koordinat Belum Diatur (0, 0)</p>
                                <p className="text-xs text-[var(--color-text-secondary)]">Waktu sholat tidak akan akurat jika koordinat tidak disesuaikan dengan lokasi masjid Anda.</p>
                            </div>
                        </div>
                    )}
                    <CoordinateStepper
                        label="Latitude"
                        value={settings.latitude}
                        onChange={(v) => handleSettingChange('latitude', v)}
                        min={-90}
                        max={90}
                    />
                    <CoordinateStepper
                        label="Longitude"
                        value={settings.longitude}
                        onChange={(v) => handleSettingChange('longitude', v)}
                        min={-180}
                        max={180}
                    />
                </div>
            </section>

            {/* Calculation Method */}
            <section>
                <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-4">🧮 Metode Perhitungan</h3>
                <div className="space-y-3">
                    <div className="bg-[var(--color-bg-secondary)] rounded-xl p-3 border border-[var(--color-border)]">
                        <label className="text-sm text-[var(--color-text-secondary)] mb-2 block">Metode</label>
                        <select
                            value={settings.calculationMethod}
                            onChange={(e) => handleSettingChange('calculationMethod', e.target.value)}
                            className="w-full border border-[var(--color-border)] rounded-lg px-4 py-3 focus:outline-none"
                        >
                            {CALCULATION_METHODS.map((m) => (
                                <option key={m.id} value={m.id}>{m.label}</option>
                            ))}
                        </select>
                    </div>
                    <div className="bg-[var(--color-bg-secondary)] rounded-xl p-3 border border-[var(--color-border)]">
                        <label className="text-sm text-[var(--color-text-secondary)] mb-2 block">Mazhab</label>
                        <select
                            value={settings.madhab}
                            onChange={(e) => handleSettingChange('madhab', e.target.value)}
                            className="w-full border border-[var(--color-border)] rounded-lg px-4 py-3 focus:outline-none"
                        >
                            {MADHAB_LIST.map((m) => (
                                <option key={m.id} value={m.id}>{m.label}</option>
                            ))}
                        </select>
                    </div>
                    <div className="bg-[var(--color-bg-secondary)] rounded-xl p-3 border border-[var(--color-border)]">
                        <label className="text-sm text-[var(--color-text-secondary)] mb-2 block">Zona Waktu</label>
                        <select
                            value={settings.timezone}
                            onChange={(e) => handleSettingChange('timezone', e.target.value)}
                            className="w-full border border-[var(--color-border)] rounded-lg px-4 py-3 focus:outline-none"
                        >
                            {TIMEZONE_LIST.map((tz) => (
                                <option key={tz.id} value={tz.id}>{tz.label}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </section>

            {/* Ihtiyati (Global Offset) */}
            <section>
                <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-4">⏱️ Ihtiyati (Global)</h3>
                <p className="text-sm text-[var(--color-text-secondary)] mb-3">
                    Penambahan waktu untuk kehati-hatian, berlaku untuk semua waktu sholat.
                </p>
                <NumberStepper
                    label="Ihtiyati"
                    value={settings.ihtiyati}
                    onChange={(v) => handleSettingChange('ihtiyati', v)}
                    min={-5}
                    max={5}
                />
            </section>

            {/* Hijri Date Correction */}
            <section>
                <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-4">📅 Koreksi Tanggal Hijriah</h3>
                <p className="text-sm text-[var(--color-text-secondary)] mb-3">
                    Sesuaikan tanggal Hijriah (+/- hari) jika berbeda dengan penetapan pemerintah/rukyatul hilal.
                </p>
                <NumberStepper
                    label="Koreksi Hari"
                    value={settings.hijriAdjustment || 0}
                    onChange={(v) => handleSettingChange('hijriAdjustment', v)}
                    min={-3}
                    max={3}
                    unit="hari"
                />
            </section>

            {/* Per-Prayer Corrections */}
            <section>
                <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-4">🕌 Koreksi per Waktu Sholat</h3>
                <p className="text-sm text-[var(--color-text-secondary)] mb-3">
                    Koreksi menit untuk masing-masing waktu sholat (-10 s/d +10 menit).
                </p>
                <div className="space-y-3">
                    {(Object.keys(PRAYER_LABELS) as Array<keyof PrayerCorrections>).map((key) => (
                        <NumberStepper
                            key={key}
                            label={PRAYER_LABELS[key]}
                            value={corrections[key]}
                            onChange={(v) => handleCorrectionChange(key, v)}
                            min={-10}
                            max={10}
                        />
                    ))}
                </div>
            </section>

            {/* Per-Prayer Durations (from AppState) */}
            <section>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-2">
                        <Timer className="w-5 h-5 text-[var(--color-accent)]" />
                        <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Durasi & Konfigurasi Sholat</h3>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setAllToggles(false)}
                            className="text-xs px-3 py-1.5 rounded-lg bg-[var(--color-bg-secondary)] hover:bg-rose-500/10 hover:text-rose-400 border border-[var(--color-border)] text-[var(--color-text-secondary)] font-bold transition-all"
                            title="Matikan semua toggle Tartil, Tarhim, dan Adzan di seluruh waktu sholat"
                        >
                            Nonaktifkan Semua
                        </button>
                        <button
                            type="button"
                            onClick={() => setAllToggles(true)}
                            className="text-xs px-3 py-1.5 rounded-lg bg-[var(--color-bg-secondary)] hover:bg-emerald-500/10 hover:text-emerald-400 border border-[var(--color-border)] text-[var(--color-text-secondary)] font-bold transition-all"
                            title="Aktifkan semua toggle Tartil, Tarhim, dan Adzan di seluruh waktu sholat"
                        >
                            Aktifkan Semua
                        </button>
                    </div>
                </div>
                <p className="text-sm text-[var(--color-text-secondary)] mb-4">
                    Atur durasi tartil, iqomah, sholat, dan status adzan untuk setiap waktu sholat.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {(Object.keys(PRAYER_LABELS) as PrayerId[]).map((prayerId) => (
                        <PrayerCard
                            key={prayerId}
                            prayerId={prayerId}
                            settings={appStateSettings.prayerSettings[prayerId]}
                            onChange={(s) => updatePrayerSettings(prayerId, s)}
                        />
                    ))}
                </div>
            </section>
        </div>
    );
};

export default PrayerSettingsForm;
