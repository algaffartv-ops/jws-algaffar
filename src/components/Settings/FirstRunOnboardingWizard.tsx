import { useMemo, useState } from 'react';
import { Building2, Compass, Palette, CheckCircle2, ChevronRight, ChevronLeft, Search, X } from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import { PrayerSettings } from '../../types/prayerSettings';
import { LayoutPosition } from '../../types/layout';
import {
    INDONESIA_PROVINCES,
    IndonesiaCity,
    getCitiesByProvince,
    searchIndonesiaCities,
} from '../../utils/indonesiaCities';

export const ONBOARDING_STORAGE_KEY = 'jws_desktop_onboarding_done';

interface FirstRunOnboardingWizardProps {
    isOpen: boolean;
    onClose: () => void;
    prayerSettings: PrayerSettings;
    onPrayerSettingsChange: (settings: PrayerSettings) => void;
    currentTheme: string;
    onSelectTheme: (themeId: string) => void;
    currentLayout: LayoutPosition;
    onSelectLayout: (layout: LayoutPosition) => void;
}

const FEATURED_THEMES = [
    { id: 'dark', name: 'Midnight Emerald' },
    { id: 'royal-gold', name: 'Royal Gold' },
    { id: 'masjid-nabawi', name: 'Masjid Nabawi' },
    { id: 'deep-ocean', name: 'Deep Ocean' },
    { id: 'kaabah-black', name: 'Kaabah Black' },
    { id: 'light', name: 'Clean Light' },
];

const FirstRunOnboardingWizard = ({
    isOpen,
    onClose,
    prayerSettings,
    onPrayerSettingsChange,
    currentTheme,
    onSelectTheme,
    currentLayout,
    onSelectLayout,
}: FirstRunOnboardingWizardProps) => {
    const { settings, setSettings } = useAppState();
    const [step, setStep] = useState<number>(1);
    const [mosqueName, setMosqueName] = useState(settings.brand?.name || 'Masjid Al-Gaffar');
    const [mosqueAddress, setMosqueAddress] = useState(settings.brand?.address || '');
    const [selectedProvince, setSelectedProvince] = useState('');
    const [cityQuery, setCityQuery] = useState('');
    const [selectedCity, setSelectedCity] = useState<IndonesiaCity | null>(null);

    const searchResults = useMemo(
        () => (cityQuery.trim().length >= 2 ? searchIndonesiaCities(cityQuery, 10) : []),
        [cityQuery]
    );
    const provinceCities = useMemo(() => getCitiesByProvince(selectedProvince), [selectedProvince]);

    if (!isOpen) return null;

    const handleFinish = () => {
        setSettings({
            ...settings,
            brand: {
                ...settings.brand,
                name: mosqueName.trim() || settings.brand.name,
                address: mosqueAddress.trim(),
            },
        });
        if (selectedCity) {
            onPrayerSettingsChange({
                ...prayerSettings,
                latitude: selectedCity.lat,
                longitude: selectedCity.lng,
                timezone: selectedCity.timezone,
            });
        }
        try {
            localStorage.setItem(ONBOARDING_STORAGE_KEY, '1');
        } catch {
            // ignore
        }
        onClose();
    };

    const handleSkip = () => {
        try {
            localStorage.setItem(ONBOARDING_STORAGE_KEY, '1');
        } catch {
            // ignore
        }
        onClose();
    };

    return (
        <div className="fixed inset-0 z-[10005] bg-slate-950/92 backdrop-blur-xl flex items-center justify-center p-6">
            <div className="w-full max-w-3xl bg-slate-900 border border-white/15 rounded-3xl shadow-2xl overflow-hidden">
                {/* Header */}
                <div className="px-8 py-5 border-b border-white/10 flex items-center justify-between bg-slate-950/70">
                    <div>
                        <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                            Setup Awal • Langkah {step} dari 4
                        </span>
                        <h2 className="text-2xl font-black text-white mt-0.5">
                            Selamat Datang di JWS Al-Gaffar Desktop
                        </h2>
                    </div>
                    <button
                        onClick={handleSkip}
                        className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white"
                        title="Lewati Setup"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Progress Bar */}
                <div className="h-1 bg-slate-800 w-full">
                    <div
                        className="h-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${(step / 4) * 100}%` }}
                    />
                </div>

                {/* Step Content */}
                <div className="p-8 min-h-[320px]">
                    {step === 1 && (
                        <div className="space-y-5">
                            <div className="flex items-center gap-3 text-emerald-400">
                                <Building2 className="w-6 h-6" />
                                <h3 className="text-xl font-bold text-white">1. Identitas Masjid</h3>
                            </div>
                            <p className="text-sm text-slate-400">
                                Masukkan nama dan alamat masjid yang akan ditampilkan di bagian atas layar utama.
                            </p>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">Nama Masjid</label>
                                    <input
                                        type="text"
                                        value={mosqueName}
                                        onChange={(e) => setMosqueName(e.target.value)}
                                        className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-white/15 text-white focus:border-emerald-400 outline-none"
                                        placeholder="Contoh: Masjid Agung Al-Gaffar"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">Alamat Lengkap</label>
                                    <input
                                        type="text"
                                        value={mosqueAddress}
                                        onChange={(e) => setMosqueAddress(e.target.value)}
                                        className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-white/15 text-white focus:border-emerald-400 outline-none"
                                        placeholder="Jl. Raya Masjid No. 1, Kecamatan, Kota"
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-5">
                            <div className="flex items-center gap-3 text-sky-400">
                                <Compass className="w-6 h-6" />
                                <h3 className="text-xl font-bold text-white">2. Pilih Lokasi Kota (514 Kota Offline)</h3>
                            </div>
                            <div className="relative">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={cityQuery}
                                    onChange={(e) => setCityQuery(e.target.value)}
                                    placeholder="Ketik nama kota/kabupaten..."
                                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-white/15 text-sm text-white focus:border-sky-400 outline-none"
                                />
                            </div>
                            {searchResults.length > 0 && (
                                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                                    {searchResults.map((c) => (
                                        <button
                                            key={`${c.province}-${c.city}`}
                                            type="button"
                                            onClick={() => {
                                                setSelectedCity(c);
                                                setSelectedProvince(c.province);
                                                setCityQuery('');
                                            }}
                                            className="p-2.5 rounded-xl bg-slate-950 border border-white/10 hover:border-sky-400 text-left"
                                        >
                                            <div className="text-sm font-bold text-white">{c.city}</div>
                                            <div className="text-xs text-slate-400">{c.province}</div>
                                        </button>
                                    ))}
                                </div>
                            )}
                            <div className="grid grid-cols-2 gap-3">
                                <select
                                    value={selectedProvince}
                                    onChange={(e) => setSelectedProvince(e.target.value)}
                                    className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/15 text-sm text-white"
                                >
                                    <option value="">-- Pilih Provinsi --</option>
                                    {INDONESIA_PROVINCES.map((p) => (
                                        <option key={p} value={p}>{p}</option>
                                    ))}
                                </select>
                                <select
                                    value={selectedCity?.city || ''}
                                    onChange={(e) => {
                                        const found = provinceCities.find((c) => c.city === e.target.value);
                                        if (found) setSelectedCity(found);
                                    }}
                                    disabled={!selectedProvince}
                                    className="px-3 py-2.5 rounded-xl bg-slate-950 border border-white/15 text-sm text-white disabled:opacity-50"
                                >
                                    <option value="">-- Pilih Kota/Kab --</option>
                                    {provinceCities.map((c) => (
                                        <option key={c.city} value={c.city}>{c.city}</option>
                                    ))}
                                </select>
                            </div>
                            {selectedCity && (
                                <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-sm text-emerald-300">
                                    Terpilih: <strong>{selectedCity.city}, {selectedCity.province}</strong> ({selectedCity.lat.toFixed(4)}, {selectedCity.lng.toFixed(4)} • {selectedCity.timezone})
                                </div>
                            )}
                        </div>
                    )}

                    {step === 3 && (
                        <div className="space-y-5">
                            <div className="flex items-center gap-3 text-purple-400">
                                <Palette className="w-6 h-6" />
                                <h3 className="text-xl font-bold text-white">3. Tema & Tata Letak Layar</h3>
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                                {FEATURED_THEMES.map((t) => (
                                    <button
                                        key={t.id}
                                        type="button"
                                        onClick={() => onSelectTheme(t.id)}
                                        className={`p-3.5 rounded-xl border text-left transition-all ${
                                            currentTheme === t.id
                                                ? 'border-emerald-400 bg-emerald-500/15 text-white'
                                                : 'border-white/10 bg-slate-950 text-slate-300 hover:border-white/30'
                                        }`}
                                    >
                                        <div className="text-sm font-bold">{t.name}</div>
                                    </button>
                                ))}
                            </div>
                            <div className="grid grid-cols-3 gap-3 pt-2">
                                {(['horizontal', 'vertical-left', 'vertical-right'] as LayoutPosition[]).map((l) => (
                                    <button
                                        key={l}
                                        type="button"
                                        onClick={() => onSelectLayout(l)}
                                        className={`p-3 rounded-xl border text-center text-sm font-bold capitalize ${
                                            currentLayout === l
                                                ? 'border-sky-400 bg-sky-500/15 text-white'
                                                : 'border-white/10 bg-slate-950 text-slate-300'
                                        }`}
                                    >
                                        {l.replace('-', ' ')}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {step === 4 && (
                        <div className="space-y-5 text-center py-4">
                            <CheckCircle2 className="w-16 h-16 text-emerald-400 mx-auto" />
                            <h3 className="text-2xl font-black text-white">Siap Digunakan!</h3>
                            <p className="text-sm text-slate-300 max-w-lg mx-auto">
                                Pengaturan awal <strong>{mosqueName}</strong> siap diterapkan. Kapan saja, tekan <kbd className="px-2 py-0.5 bg-white/10 rounded text-white">F2</kbd> untuk membuka <strong>Quick Access Hub</strong> atau <kbd className="px-2 py-0.5 bg-white/10 rounded text-white">Ctrl+T</kbd> untuk Pengaturan Penuh.
                            </p>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-8 py-4 border-t border-white/10 bg-slate-950/70 flex items-center justify-between">
                    <button
                        type="button"
                        onClick={() => (step > 1 ? setStep(step - 1) : handleSkip())}
                        className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-sm font-semibold flex items-center gap-1.5"
                    >
                        {step > 1 ? (
                            <>
                                <ChevronLeft className="w-4 h-4" /> Kembali
                            </>
                        ) : (
                            'Lewati'
                        )}
                    </button>

                    {step < 4 ? (
                        <button
                            type="button"
                            onClick={() => setStep(step + 1)}
                            className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-black flex items-center gap-1.5"
                        >
                            Lanjut <ChevronRight className="w-4 h-4" />
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={handleFinish}
                            className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-black"
                        >
                            Simpan & Mulai Tampilkan
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default FirstRunOnboardingWizard;
