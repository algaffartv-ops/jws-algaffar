import React from 'react';
import { MapPin } from 'lucide-react';
import {
    PrayerSettings,
    PrayerCorrections,
    CALCULATION_METHODS,
    MADHAB_LIST,
    TIMEZONE_LIST,
    PRAYER_LABELS,
} from '../../../types/prayerSettings';
import { IndonesiaCity } from '../../../utils/indonesiaCities';
import { CityLocationPicker } from '../Shared/CityLocationPicker';
import { NumberStepper } from '../../ui';

export interface PrayerLocationSectionProps {
    settings: PrayerSettings;
    corrections: PrayerCorrections;
    onSettingsChange: (settings: PrayerSettings) => void;
    onCorrectionsChange: (corrections: PrayerCorrections) => void;
}

export const PrayerLocationSection: React.FC<PrayerLocationSectionProps> = ({
    settings,
    corrections,
    onSettingsChange,
    onCorrectionsChange,
}) => {
    const applyCityPreset = (city: IndonesiaCity) => {
        onSettingsChange({
            ...settings,
            latitude: city.lat,
            longitude: city.lng,
            timezone: city.timezone,
        });
    };

    const handleSettingChange = <K extends keyof PrayerSettings>(key: K, value: PrayerSettings[K]) => {
        onSettingsChange({ ...settings, [key]: value });
    };

    const handleCorrectionChange = (key: keyof PrayerCorrections, value: number) => {
        onCorrectionsChange({ ...corrections, [key]: value });
    };

    return (
        <>
            <section>
                <CityLocationPicker
                    latitude={settings.latitude}
                    longitude={settings.longitude}
                    onSelectCity={applyCityPreset}
                />
            </section>

            <section>
                <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-4">📍 Koordinat Presisi (Manual)</h3>
                <div className="space-y-3">
                    {settings.latitude === 0 && settings.longitude === 0 && (
                        <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl flex gap-3 mb-2">
                            <span className="text-xl">⚠️</span>
                            <div>
                                <p className="text-sm font-bold text-amber-500">Koordinat Belum Diatur (0, 0)</p>
                                <p className="text-xs text-[var(--color-text-secondary)]">
                                    Waktu sholat tidak akan akurat jika koordinat tidak disesuaikan dengan lokasi masjid Anda.
                                </p>
                            </div>
                        </div>
                    )}
                    <NumberStepper
                        label="Latitude"
                        icon={<MapPin className="w-4 h-4 text-[var(--color-accent)] shrink-0" />}
                        value={settings.latitude}
                        onChange={(v) => handleSettingChange('latitude', v)}
                        min={-90}
                        max={90}
                        step={0.0001}
                        precision={4}
                        className="bg-[var(--color-bg-secondary)] p-3"
                    />
                    <NumberStepper
                        label="Longitude"
                        icon={<MapPin className="w-4 h-4 text-[var(--color-accent)] shrink-0" />}
                        value={settings.longitude}
                        onChange={(v) => handleSettingChange('longitude', v)}
                        min={-180}
                        max={180}
                        step={0.0001}
                        precision={4}
                        className="bg-[var(--color-bg-secondary)] p-3"
                    />
                </div>
            </section>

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
                                <option key={m.id} value={m.id}>
                                    {m.label}
                                </option>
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
                                <option key={m.id} value={m.id}>
                                    {m.label}
                                </option>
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
                                <option key={tz.id} value={tz.id}>
                                    {tz.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </section>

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
                    unit="min"
                    colorizeSigned
                    className="bg-[var(--color-bg-secondary)] p-3"
                />
            </section>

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
                    colorizeSigned
                    className="bg-[var(--color-bg-secondary)] p-3"
                />
            </section>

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
                            unit="min"
                            colorizeSigned
                            className="bg-[var(--color-bg-secondary)] p-3"
                        />
                    ))}
                </div>
            </section>
        </>
    );
};
