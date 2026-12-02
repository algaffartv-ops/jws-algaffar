import { useMemo, useState } from 'react';
import { ChevronUp, ChevronDown, MapPin, Timer, Search, Compass, CheckCircle2, BookOpen, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import {
    DEFAULT_IQOMAH_HADITHS,
    IqomahHadithItem,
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
import {
    INDONESIA_PROVINCES,
    IndonesiaCity,
    findNearestIndonesiaCity,
    getCitiesByProvince,
    searchIndonesiaCities,
} from '../../utils/indonesiaCities';
import DebouncedTextInput from './Shared/DebouncedTextInput';

interface PrayerSettingsFormProps {
    settings: PrayerSettings;
    corrections: PrayerCorrections;
    onSettingsChange: (settings: PrayerSettings) => void;
    onCorrectionsChange: (corrections: PrayerCorrections) => void;
    mode?: 'all' | 'location' | 'stages';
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
                {settings.isTartil && (
                    <NumberStepper
                        label="Tartil"
                        value={settings.tartilDuration}
                        onChange={(v) => onChange({ ...settings, tartilDuration: v })}
                        min={5}
                        max={60}
                    />
                )}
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

                {/* Manual Adzan Duration (hidden when Audio Adzan is enabled) */}
                {!settings.isAdzan && (
                    <NumberStepper
                        label="Adzan (Manual)"
                        value={settings.adzanDuration}
                        onChange={(v) => onChange({ ...settings, adzanDuration: v })}
                        min={1}
                        max={15}
                    />
                )}

                {/* Imam, Muadzin & Message */}
                <div className="space-y-3">
                    <DebouncedTextInput
                        label="👤 Nama Imam"
                        value={settings.imamName || ''}
                        onChange={(v) => onChange({ ...settings, imamName: v })}
                        placeholder="Contoh: Ust. Fulan"
                    />
                    {!settings.isAdzan && (
                        <DebouncedTextInput
                            label="🎙️ Nama Muadzin (Adzan Manual)"
                            value={settings.muadzinName ?? settings.muadzin ?? ''}
                            onChange={(v) => onChange({ ...settings, muadzinName: v, muadzin: v })}
                            placeholder="Tampil di layar Adzan saat Audio Adzan OFF"
                        />
                    )}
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
    mode = 'all',
}: PrayerSettingsFormProps) => {
    const { settings: appStateSettings, setSettings: setAppStateSettings } = useAppState();
    const nearestCity = useMemo(
        () => findNearestIndonesiaCity(settings.latitude, settings.longitude),
        [settings.latitude, settings.longitude]
    );
    const [selectedProvince, setSelectedProvince] = useState<string>(nearestCity?.province || '');
    const [citySearch, setCitySearch] = useState<string>('');
    const [appliedCityLabel, setAppliedCityLabel] = useState<string | null>(null);

    const citiesInProvince = useMemo(
        () => getCitiesByProvince(selectedProvince),
        [selectedProvince]
    );

    const searchResults = useMemo(
        () => (citySearch.trim().length >= 2 ? searchIndonesiaCities(citySearch, 12) : []),
        [citySearch]
    );

    const applyCityPreset = (city: IndonesiaCity) => {
        onSettingsChange({
            ...settings,
            latitude: city.lat,
            longitude: city.lng,
            timezone: city.timezone,
        });
        setSelectedProvince(city.province);
        setAppliedCityLabel(`${city.city}, ${city.province}`);
        setCitySearch('');
    };

    const showLocation = mode === 'all' || mode === 'location';
    const showStages = mode === 'all' || mode === 'stages';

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

    const iqomahHadiths = appStateSettings.iqomahHadiths ?? DEFAULT_IQOMAH_HADITHS;

    const setIqomahHadiths = (next: IqomahHadithItem[]) => {
        setAppStateSettings({
            ...appStateSettings,
            iqomahHadiths: next,
        });
    };

    const addIqomahHadith = () => {
        setIqomahHadiths([
            ...iqomahHadiths,
            {
                id: Date.now().toString(),
                translation: '',
                source: '',
                enabled: true,
            },
        ]);
    };

    const updateIqomahHadith = (id: string, patch: Partial<IqomahHadithItem>) => {
        setIqomahHadiths(iqomahHadiths.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    };

    const removeIqomahHadith = (id: string) => {
        setIqomahHadiths(iqomahHadiths.filter((item) => item.id !== id));
    };

    const resetIqomahHadiths = () => {
        setIqomahHadiths(DEFAULT_IQOMAH_HADITHS.map((item) => ({ ...item })));
    };

    const handleSettingChange = <K extends keyof PrayerSettings>(key: K, value: PrayerSettings[K]) => {
        onSettingsChange({ ...settings, [key]: value });
    };

    const handleCorrectionChange = (key: keyof PrayerCorrections, value: number) => {
        onCorrectionsChange({ ...corrections, [key]: value });
    };

    return (
        <div className="space-y-8">
            {showLocation && (
                <>
                    {/* Offline 514-City Indonesia Picker */}
                    <section>
                        <div className="flex items-center justify-between gap-2 mb-4">
                            <h3 className="text-xl font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                                <Compass className="w-5 h-5 text-[var(--color-accent)]" />
                                Pilih Kota/Kabupaten Indonesia (Offline)
                            </h3>
                            {(appliedCityLabel || nearestCity) && (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    {appliedCityLabel || `${nearestCity?.city}, ${nearestCity?.province}`}
                                </span>
                            )}
                        </div>
                        <div className="bg-[var(--color-bg-secondary)] rounded-xl p-4 border border-[var(--color-border)] space-y-4">
                            {/* Quick search */}
                            <div className="relative">
                                <Search className="w-4 h-4 text-[var(--color-text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={citySearch}
                                    onChange={(e) => setCitySearch(e.target.value)}
                                    placeholder="Cari nama kota, kabupaten, atau provinsi (contoh: Makassar, Kolaka, Bandung)..."
                                    className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-sm text-[var(--color-text-primary)] focus:border-[var(--color-accent)] outline-none"
                                />
                            </div>

                            {searchResults.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                                    {searchResults.map((city) => (
                                        <button
                                            key={`${city.province}-${city.city}`}
                                            type="button"
                                            onClick={() => applyCityPreset(city)}
                                            className="text-left p-2.5 rounded-lg bg-[var(--color-bg-primary)] hover:bg-[var(--color-accent)]/15 border border-[var(--color-border)] hover:border-[var(--color-accent)] transition-all"
                                        >
                                            <div className="text-sm font-bold text-[var(--color-text-primary)]">{city.city}</div>
                                            <div className="text-xs text-[var(--color-text-secondary)]">
                                                {city.province} • {city.timezone.replace('Asia/', '')}
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* Province + City Dropdowns */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                    <label className="text-xs font-semibold text-[var(--color-text-secondary)] mb-1.5 block">
                                        Provinsi
                                    </label>
                                    <select
                                        value={selectedProvince}
                                        onChange={(e) => setSelectedProvince(e.target.value)}
                                        className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2.5 text-sm text-[var(--color-text-primary)] focus:border-[var(--color-accent)] outline-none"
                                    >
                                        <option value="">-- Pilih Provinsi --</option>
                                        {INDONESIA_PROVINCES.map((prov) => (
                                            <option key={prov} value={prov}>{prov}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="text-xs font-semibold text-[var(--color-text-secondary)] mb-1.5 block">
                                        Kota / Kabupaten
                                    </label>
                                    <select
                                        value=""
                                        onChange={(e) => {
                                            const found = citiesInProvince.find((c) => c.city === e.target.value);
                                            if (found) applyCityPreset(found);
                                        }}
                                        disabled={!selectedProvince}
                                        className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2.5 text-sm text-[var(--color-text-primary)] focus:border-[var(--color-accent)] outline-none disabled:opacity-50"
                                    >
                                        <option value="">
                                            {selectedProvince ? `-- Pilih Kota/Kab di ${selectedProvince} --` : '-- Pilih Provinsi Dulu --'}
                                        </option>
                                        {citiesInProvince.map((c) => (
                                            <option key={c.city} value={c.city}>
                                                {c.city} ({c.lat.toFixed(2)}, {c.lng.toFixed(2)})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Location Settings */}
                    <section>
                        <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-4">📍 Koordinat Presisi (Manual)</h3>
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
                </>
            )}

            {/* Per-Prayer Durations (from AppState) */}
            {showStages && (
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

                    {/* Custom Teks Hadits Menunggu Iqomah */}
                    <div className="mt-10 pt-8 border-t border-[var(--color-border)] space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <h4 className="text-lg font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                                    <BookOpen className="w-5 h-5 text-[var(--color-accent)]" />
                                    Teks Hadits Menunggu Iqomah
                                </h4>
                                <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                                    Ditampilkan bergantian setiap 15 detik di bawah countdown Iqomah, dan otomatis tersembunyi saat peringatan 2 menit terakhir muncul.
                                </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={resetIqomahHadiths}
                                    className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg bg-[var(--color-bg-secondary)] hover:bg-[var(--color-bg-tertiary)] border border-[var(--color-border)] text-[var(--color-text-secondary)] font-semibold transition-all"
                                    title="Kembalikan daftar hadits bawaan"
                                >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    Reset Default
                                </button>
                                <button
                                    type="button"
                                    onClick={addIqomahHadith}
                                    className="flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-lg bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-accent-content)] font-bold transition-all"
                                >
                                    <Plus className="w-3.5 h-3.5" />
                                    Tambah Hadits
                                </button>
                            </div>
                        </div>

                        {iqomahHadiths.length === 0 ? (
                            <div className="text-center py-8 bg-[var(--color-bg-secondary)]/50 rounded-xl border border-dashed border-[var(--color-border)]">
                                <p className="text-sm text-[var(--color-text-secondary)]">
                                    Belum ada teks hadits iqomah. Klik &ldquo;Tambah Hadits&rdquo; atau &ldquo;Reset Default&rdquo;.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {iqomahHadiths.map((hadith, idx) => (
                                    <div
                                        key={hadith.id}
                                        className="bg-[var(--color-bg-secondary)] p-4 rounded-xl border border-[var(--color-border)] space-y-3"
                                    >
                                        <div className="flex flex-col md:flex-row gap-3 items-start md:items-center">
                                            <span className="text-xs font-bold text-[var(--color-text-secondary)] bg-[var(--color-bg-primary)] px-2.5 py-1 rounded-md border border-[var(--color-border)] shrink-0">
                                                #{idx + 1}
                                            </span>
                                            <div className="flex-1 w-full">
                                                <DebouncedTextInput
                                                    value={hadith.translation}
                                                    onChange={(val) => updateIqomahHadith(hadith.id, { translation: val })}
                                                    placeholder="Teks arti hadits..."
                                                    className="w-full px-3 py-2 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                                />
                                            </div>
                                            <div className="w-full md:w-64">
                                                <DebouncedTextInput
                                                    value={hadith.source}
                                                    onChange={(val) => updateIqomahHadith(hadith.id, { source: val })}
                                                    placeholder="Periwayat (cth: HR. Bukhari & Muslim)"
                                                    className="w-full px-3 py-2 bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)]"
                                                />
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => updateIqomahHadith(hadith.id, { enabled: hadith.enabled === false })}
                                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                                                        hadith.enabled !== false
                                                            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                                            : 'bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] border-[var(--color-border)]'
                                                    }`}
                                                >
                                                    {hadith.enabled !== false ? 'AKTIF' : 'NONAKTIF'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => removeIqomahHadith(hadith.id)}
                                                    className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/15 border border-transparent hover:border-rose-500/30 transition-all"
                                                    title="Hapus hadits"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>
            )}
        </div>
    );
};

export default PrayerSettingsForm;
