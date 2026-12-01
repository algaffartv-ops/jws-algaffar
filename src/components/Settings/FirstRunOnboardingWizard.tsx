import { useMemo, useState } from 'react';
import {
    Building2,
    Compass,
    Palette,
    CheckCircle2,
    ChevronRight,
    ChevronLeft,
    Search,
    X,
    ShieldCheck,
    Eye,
    EyeOff,
    Clock,
    AlertTriangle,
} from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import { useAuth } from '../../contexts/AuthContext';
import { PrayerSettings } from '../../types/prayerSettings';
import { LayoutPosition } from '../../types/layout';
import { AppStateSettings } from '../../types/appState';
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

const CLOCK_STYLE_OPTIONS: Array<{ id: AppStateSettings['clockStyle']; name: string }> = [
    { id: 'classic', name: 'Classic' },
    { id: 'golden', name: 'Golden Royal' },
    { id: 'glass', name: 'Glass Arctic' },
    { id: 'neon', name: 'Neon Glow' },
    { id: 'emerald', name: 'Emerald Nabawi' },
    { id: 'segmented', name: 'Retro 7-Segment' },
];

const TOTAL_STEPS = 5;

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
    const { users, updateUser } = useAuth();
    const superadmin = useMemo(
        () => users.find((u) => u.role === 'superadmin') || users[0],
        [users]
    );

    const [step, setStep] = useState<number>(1);
    const [mosqueName, setMosqueName] = useState(settings.brand?.name || 'Masjid Al-Gaffar');
    const [mosqueAddress, setMosqueAddress] = useState(settings.brand?.address || '');
    const [selectedProvince, setSelectedProvince] = useState('');
    const [cityQuery, setCityQuery] = useState('');
    const [selectedCity, setSelectedCity] = useState<IndonesiaCity | null>(null);
    const [selectedClockStyle, setSelectedClockStyle] = useState<AppStateSettings['clockStyle']>(
        settings.clockStyle || 'classic'
    );

    // Step 4: Manager Password / PIN Setup
    const [adminUsername, setAdminUsername] = useState(superadmin?.username || 'admin');
    const [adminPin, setAdminPin] = useState('');
    const [adminPinConfirm, setAdminPinConfirm] = useState('');
    const [showPin, setShowPin] = useState(false);
    const [pinError, setPinError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const searchResults = useMemo(
        () => (cityQuery.trim().length >= 2 ? searchIndonesiaCities(cityQuery, 10) : []),
        [cityQuery]
    );
    const provinceCities = useMemo(() => getCitiesByProvince(selectedProvince), [selectedProvince]);

    if (!isOpen) return null;

    const handleNext = () => {
        if (step === 4) {
            setPinError(null);
            const trimmedPin = adminPin.trim();
            const trimmedConfirm = adminPinConfirm.trim();
            if (!adminUsername.trim()) {
                setPinError('Nama akun pengelola tidak boleh kosong.');
                return;
            }
            if (trimmedPin.length > 0 || trimmedConfirm.length > 0) {
                if (trimmedPin.length < 4) {
                    setPinError('Password / PIN pengelola minimal 4 karakter atau digit.');
                    return;
                }
                if (trimmedPin !== trimmedConfirm) {
                    setPinError('Konfirmasi password / PIN tidak cocok.');
                    return;
                }
            }
        }
        setStep((prev) => Math.min(TOTAL_STEPS, prev + 1));
    };

    const handleFinish = async () => {
        setIsSaving(true);
        try {
            setSettings({
                ...settings,
                clockStyle: selectedClockStyle,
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
            if (superadmin) {
                const updates: { username?: string; pin?: string } = {};
                if (adminUsername.trim() && adminUsername.trim() !== superadmin.username) {
                    updates.username = adminUsername.trim();
                }
                if (adminPin.trim().length >= 4) {
                    updates.pin = adminPin.trim();
                }
                if (updates.username || updates.pin) {
                    await updateUser(superadmin.id, updates);
                }
            }
            try {
                localStorage.setItem(ONBOARDING_STORAGE_KEY, '1');
            } catch {
                // ignore
            }
            onClose();
        } finally {
            setIsSaving(false);
        }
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
                            Setup Awal • Langkah {step} dari {TOTAL_STEPS}
                        </span>
                        <h2 className="text-2xl font-black text-white mt-0.5">
                            Selamat Datang di JWS Al-Gaffar Desktop
                        </h2>
                    </div>
                    <button
                        type="button"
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
                        style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
                    />
                </div>

                {/* Step Content */}
                <div className="p-8 min-h-[360px]">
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
                                <h3 className="text-xl font-bold text-white">3. Tema, Gaya Jam &amp; Tata Letak</h3>
                            </div>
                            <div className="space-y-2">
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Pilih Tema Warna</span>
                                <div className="grid grid-cols-3 gap-2.5">
                                    {FEATURED_THEMES.map((t) => (
                                        <button
                                            key={t.id}
                                            type="button"
                                            onClick={() => onSelectTheme(t.id)}
                                            className={`p-3 rounded-xl border text-left transition-all ${
                                                currentTheme === t.id
                                                    ? 'border-emerald-400 bg-emerald-500/15 text-white'
                                                    : 'border-white/10 bg-slate-950 text-slate-300 hover:border-white/30'
                                            }`}
                                        >
                                            <div className="text-sm font-bold">{t.name}</div>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                    <Clock className="w-3.5 h-3.5" /> Gaya Jam Utama
                                </span>
                                <div className="grid grid-cols-3 gap-2.5">
                                    {CLOCK_STYLE_OPTIONS.map((c) => (
                                        <button
                                            key={c.id}
                                            type="button"
                                            onClick={() => setSelectedClockStyle(c.id)}
                                            className={`p-2.5 rounded-xl border text-center text-xs font-bold transition-all ${
                                                selectedClockStyle === c.id
                                                    ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                                                    : 'border-white/10 bg-slate-950 text-slate-300 hover:border-white/30'
                                            }`}
                                        >
                                            {c.name}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Tata Letak Layar</span>
                                <div className="grid grid-cols-3 gap-2.5">
                                    {(['horizontal', 'vertical-left', 'vertical-right'] as LayoutPosition[]).map((l) => (
                                        <button
                                            key={l}
                                            type="button"
                                            onClick={() => onSelectLayout(l)}
                                            className={`p-2.5 rounded-xl border text-center text-xs font-bold capitalize ${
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
                        </div>
                    )}

                    {step === 4 && (
                        <div className="space-y-5">
                            <div className="flex items-center gap-3 text-amber-400">
                                <ShieldCheck className="w-6 h-6" />
                                <h3 className="text-xl font-bold text-white">4. Password / PIN Pengelola</h3>
                            </div>
                            <p className="text-sm text-slate-400">
                                Buat password/PIN pengelola untuk mengamankan akses <strong>Fast Menu (F2)</strong> dan <strong>Pengaturan JWS (Ctrl+T)</strong> agar tidak diubah sembarangan.
                            </p>

                            <div className="space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                                        Nama Akun Pengelola (Superadmin)
                                    </label>
                                    <input
                                        type="text"
                                        value={adminUsername}
                                        onChange={(e) => setAdminUsername(e.target.value)}
                                        className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-white/15 text-white focus:border-amber-400 outline-none"
                                        placeholder="Contoh: admin"
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                                            Password / PIN Baru (min. 4 digit)
                                        </label>
                                        <div className="relative">
                                            <input
                                                type={showPin ? 'text' : 'password'}
                                                value={adminPin}
                                                onChange={(e) => {
                                                    setAdminPin(e.target.value);
                                                    setPinError(null);
                                                }}
                                                className="w-full pl-4 pr-11 py-3 rounded-xl bg-slate-950 border border-white/15 text-white font-mono focus:border-amber-400 outline-none"
                                                placeholder="Contoh: 123456"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPin((p) => !p)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                                                title={showPin ? 'Sembunyikan' : 'Tampilkan'}
                                            >
                                                {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                            </button>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                                            Konfirmasi Password / PIN
                                        </label>
                                        <input
                                            type={showPin ? 'text' : 'password'}
                                            value={adminPinConfirm}
                                            onChange={(e) => {
                                                setAdminPinConfirm(e.target.value);
                                                setPinError(null);
                                            }}
                                            className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-white/15 text-white font-mono focus:border-amber-400 outline-none"
                                            placeholder="Ulangi password / PIN"
                                        />
                                    </div>
                                </div>

                                {pinError && (
                                    <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs font-semibold text-rose-300 flex items-center gap-2">
                                        <AlertTriangle className="w-4 h-4 shrink-0" />
                                        {pinError}
                                    </div>
                                )}

                                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200/85 leading-relaxed">
                                    <strong>Catatan:</strong> Jika tidak membuat password sekarang, aplikasi akan menggunakan <strong>password developer/default (<code>732911</code>)</strong>. Sangat disarankan untuk tetap membuat akun &amp; password pengelola Anda sendiri melalui <strong>Menu User (Sistem → Akses &amp; PIN Recovery)</strong> demi keamanan perangkat.
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 5 && (
                        <div className="space-y-5 text-center py-4">
                            <CheckCircle2 className="w-16 h-16 text-emerald-400 mx-auto" />
                            <h3 className="text-2xl font-black text-white">Siap Digunakan!</h3>
                            <p className="text-sm text-slate-300 max-w-lg mx-auto">
                                Pengaturan awal <strong>{mosqueName}</strong> siap diterapkan. Kapan saja, tekan <kbd className="px-2 py-0.5 bg-white/10 rounded text-white">F2</kbd> untuk membuka <strong>Fast Menu (Quick Access Hub)</strong> atau <kbd className="px-2 py-0.5 bg-white/10 rounded text-white">Ctrl+T</kbd> untuk Pengaturan Penuh.
                            </p>
                            <div className="max-w-md mx-auto p-4 rounded-2xl bg-slate-950/80 border border-white/10 text-left text-xs space-y-1.5 text-slate-300">
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Akun Pengelola:</span>
                                    <span className="font-bold text-white">{adminUsername.trim() || 'admin'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Password / PIN:</span>
                                    <span className={`font-bold ${adminPin.trim().length >= 4 ? 'text-emerald-400' : 'text-amber-400'}`}>
                                        {adminPin.trim().length >= 4 ? 'Password baru siap disimpan' : 'Default Developer (732911)'}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Gaya Jam:</span>
                                    <span className="font-bold text-amber-300 capitalize">{selectedClockStyle}</span>
                                </div>
                            </div>
                            {adminPin.trim().length < 4 && (
                                <div className="max-w-lg mx-auto p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-left text-xs text-amber-200 flex items-start gap-2.5">
                                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                                    <span>
                                        Anda belum membuat password khusus. Sementara akses <strong>Fast Menu</strong> &amp; <strong>Pengaturan</strong> menggunakan password developer <strong><code>732911</code></strong>. Harap segera buat user/password pengelola Anda melalui <strong>Menu User</strong> (<em>Sistem → Akses &amp; PIN Recovery</em>).
                                    </span>
                                </div>
                            )}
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

                    {step < TOTAL_STEPS ? (
                        <button
                            type="button"
                            onClick={handleNext}
                            className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-black flex items-center gap-1.5"
                        >
                            Lanjut <ChevronRight className="w-4 h-4" />
                        </button>
                    ) : (
                        <button
                            type="button"
                            disabled={isSaving}
                            onClick={handleFinish}
                            className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-black disabled:opacity-60"
                        >
                            {isSaving ? 'Menyimpan...' : 'Simpan & Mulai Tampilkan'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default FirstRunOnboardingWizard;
