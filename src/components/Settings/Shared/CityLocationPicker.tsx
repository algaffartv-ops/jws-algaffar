import React, { useMemo, useState } from 'react';
import { Compass, CheckCircle2, Search } from 'lucide-react';
import {
    INDONESIA_PROVINCES,
    IndonesiaCity,
    findNearestIndonesiaCity,
    getCitiesByProvince,
    searchIndonesiaCities,
} from '../../../utils/indonesiaCities';
import { Select } from '../../ui';

export interface CityLocationPickerProps {
    latitude: number;
    longitude: number;
    onSelectCity: (city: IndonesiaCity) => void;
    title?: string;
    compact?: boolean;
    className?: string;
}

/**
 * Shared offline 514-city Indonesia search & province/city selector.
 * Used by PrayerSettingsForm and FirstRunOnboardingWizard.
 */
export const CityLocationPicker: React.FC<CityLocationPickerProps> = ({
    latitude,
    longitude,
    onSelectCity,
    title = 'Pilih Kota/Kabupaten Indonesia (Offline)',
    compact = false,
    className = '',
}) => {
    const [citySearch, setCitySearch] = useState('');
    const [selectedProvince, setSelectedProvince] = useState('');
    const [appliedCityLabel, setAppliedCityLabel] = useState<string | null>(null);

    const nearestCity = useMemo(
        () => findNearestIndonesiaCity(latitude, longitude),
        [latitude, longitude]
    );

    const searchResults = useMemo(
        () => (citySearch.trim() ? searchIndonesiaCities(citySearch, compact ? 12 : 20) : []),
        [citySearch, compact]
    );

    const citiesInProvince = useMemo(
        () => (selectedProvince ? getCitiesByProvince(selectedProvince) : []),
        [selectedProvince]
    );

    const handleApply = (city: IndonesiaCity) => {
        onSelectCity(city);
        setSelectedProvince(city.province);
        setAppliedCityLabel(`${city.city}, ${city.province}`);
        setCitySearch('');
    };

    return (
        <div className={className}>
            {!compact && (
                <div className="flex items-center justify-between gap-2 mb-4">
                    <h3 className="text-xl font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                        <Compass className="w-5 h-5 text-[var(--color-accent)]" />
                        {title}
                    </h3>
                    {(appliedCityLabel || nearestCity) && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {appliedCityLabel || `${nearestCity?.city}, ${nearestCity?.province}`}
                        </span>
                    )}
                </div>
            )}

            <div className="bg-[var(--color-bg-secondary)] rounded-xl p-4 border border-[var(--color-border)] space-y-4">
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
                                onClick={() => handleApply(city)}
                                className="text-left p-2.5 rounded-lg bg-[var(--color-bg-primary)] hover:bg-[var(--color-accent)]/15 border border-[var(--color-border)] hover:border-[var(--color-accent)] transition-all"
                            >
                                <div className="text-sm font-bold text-[var(--color-text-primary)]">
                                    {city.city}
                                </div>
                                <div className="text-xs text-[var(--color-text-secondary)]">
                                    {city.province} • {city.timezone.replace('Asia/', '')}
                                </div>
                            </button>
                        ))}
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <Select
                        label="Provinsi"
                        value={selectedProvince}
                        onChange={(e) => setSelectedProvince(e.target.value)}
                    >
                        <option value="">-- Pilih Provinsi --</option>
                        {INDONESIA_PROVINCES.map((prov) => (
                            <option key={prov} value={prov}>
                                {prov}
                            </option>
                        ))}
                    </Select>

                    <Select
                        label="Kota / Kabupaten"
                        value=""
                        disabled={!selectedProvince}
                        onChange={(e) => {
                            const found = citiesInProvince.find((c) => c.city === e.target.value);
                            if (found) handleApply(found);
                        }}
                    >
                        <option value="">
                            {selectedProvince
                                ? `-- Pilih Kota/Kab di ${selectedProvince} --`
                                : '-- Pilih Provinsi Dulu --'}
                        </option>
                        {citiesInProvince.map((c) => (
                            <option key={c.city} value={c.city}>
                                {c.city} ({c.lat.toFixed(2)}, {c.lng.toFixed(2)})
                            </option>
                        ))}
                    </Select>
                </div>
            </div>
        </div>
    );
};
