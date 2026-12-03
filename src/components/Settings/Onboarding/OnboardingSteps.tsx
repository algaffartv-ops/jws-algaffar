import React from 'react';
import {
    Building2,
    Compass,
    Palette,
    CheckCircle2,
    ShieldCheck,
    Eye,
    EyeOff,
    Clock,
    AlertTriangle,
} from 'lucide-react';
import { AppStateSettings } from '../../../types/appState';
import { LayoutPosition } from '../../../types/layout';
import { IndonesiaCity } from '../../../utils/indonesiaCities';
import { CityLocationPicker } from '../Shared/CityLocationPicker';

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

export const OnboardingStepIdentity: React.FC<{
    mosqueName: string;
    mosqueAddress: string;
    onNameChange: (v: string) => void;
    onAddressChange: (v: string) => void;
}> = ({ mosqueName, mosqueAddress, onNameChange, onAddressChange }) => (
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
                    onChange={(e) => onNameChange(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-white/15 text-white focus:border-emerald-400 outline-none"
                    placeholder="Contoh: Masjid Agung Al-Gaffar"
                />
            </div>
            <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Alamat Lengkap</label>
                <input
                    type="text"
                    value={mosqueAddress}
                    onChange={(e) => onAddressChange(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-white/15 text-white focus:border-emerald-400 outline-none"
                    placeholder="Jl. Raya Masjid No. 1, Kecamatan, Kota"
                />
            </div>
        </div>
    </div>
);

export const OnboardingStepLocation: React.FC<{
    selectedCity: IndonesiaCity | null;
    fallbackLatitude: number;
    fallbackLongitude: number;
    onSelectCity: (city: IndonesiaCity) => void;
}> = ({ selectedCity, fallbackLatitude, fallbackLongitude, onSelectCity }) => (
    <div className="space-y-5">
        <div className="flex items-center gap-3 text-sky-400">
            <Compass className="w-6 h-6" />
            <h3 className="text-xl font-bold text-white">2. Pilih Lokasi Kota (514 Kota Offline)</h3>
        </div>
        <CityLocationPicker
            compact
            latitude={selectedCity?.lat ?? fallbackLatitude}
            longitude={selectedCity?.lng ?? fallbackLongitude}
            onSelectCity={onSelectCity}
        />
        {selectedCity && (
            <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-sm text-emerald-300">
                Terpilih: <strong>{selectedCity.city}, {selectedCity.province}</strong> ({selectedCity.lat.toFixed(4)}, {selectedCity.lng.toFixed(4)} • {selectedCity.timezone})
            </div>
        )}
    </div>
);

export const OnboardingStepAppearance: React.FC<{
    currentTheme: string;
    onSelectTheme: (themeId: string) => void;
    selectedClockStyle: AppStateSettings['clockStyle'];
    onSelectClockStyle: (style: AppStateSettings['clockStyle']) => void;
    currentLayout: LayoutPosition;
    onSelectLayout: (layout: LayoutPosition) => void;
}> = ({
    currentTheme,
    onSelectTheme,
    selectedClockStyle,
    onSelectClockStyle,
    currentLayout,
    onSelectLayout,
}) => (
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
                        onClick={() => onSelectClockStyle(c.id)}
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
);

export const OnboardingStepSecurity: React.FC<{
    adminUsername: string;
    adminPin: string;
    adminPinConfirm: string;
    showPin: boolean;
    pinError: string | null;
    onUsernameChange: (v: string) => void;
    onPinChange: (v: string) => void;
    onPinConfirmChange: (v: string) => void;
    onToggleShowPin: () => void;
}> = ({
    adminUsername,
    adminPin,
    adminPinConfirm,
    showPin,
    pinError,
    onUsernameChange,
    onPinChange,
    onPinConfirmChange,
    onToggleShowPin,
}) => (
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
                    onChange={(e) => onUsernameChange(e.target.value)}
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
                            onChange={(e) => onPinChange(e.target.value)}
                            className="w-full pl-4 pr-11 py-3 rounded-xl bg-slate-950 border border-white/15 text-white font-mono focus:border-amber-400 outline-none"
                            placeholder="Contoh: 123456"
                        />
                        <button
                            type="button"
                            onClick={onToggleShowPin}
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
                        onChange={(e) => onPinConfirmChange(e.target.value)}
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
);

export const OnboardingStepSummary: React.FC<{
    mosqueName: string;
    adminUsername: string;
    hasCustomPin: boolean;
    selectedClockStyle: AppStateSettings['clockStyle'];
}> = ({ mosqueName, adminUsername, hasCustomPin, selectedClockStyle }) => (
    <div className="space-y-5 text-center py-4">
        <CheckCircle2 className="w-16 h-16 text-emerald-400 mx-auto" />
        <h3 className="text-2xl font-black text-white">Siap Digunakan!</h3>
        <p className="text-sm text-slate-300 max-w-lg mx-auto">
            Pengaturan awal <strong>{mosqueName}</strong> siap diterapkan. Kapan saja, tekan{' '}
            <kbd className="px-2 py-0.5 bg-white/10 rounded text-white">F2</kbd> untuk membuka{' '}
            <strong>Fast Menu (Quick Access Hub)</strong> atau{' '}
            <kbd className="px-2 py-0.5 bg-white/10 rounded text-white">Ctrl+T</kbd> untuk Pengaturan Penuh.
        </p>
        <div className="max-w-md mx-auto p-4 rounded-2xl bg-slate-950/80 border border-white/10 text-left text-xs space-y-1.5 text-slate-300">
            <div className="flex justify-between">
                <span className="text-slate-500">Akun Pengelola:</span>
                <span className="font-bold text-white">{adminUsername.trim() || 'admin'}</span>
            </div>
            <div className="flex justify-between">
                <span className="text-slate-500">Password / PIN:</span>
                <span className={`font-bold ${hasCustomPin ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {hasCustomPin ? 'Password baru siap disimpan' : 'Default Developer (732911)'}
                </span>
            </div>
            <div className="flex justify-between">
                <span className="text-slate-500">Gaya Jam:</span>
                <span className="font-bold text-amber-300 capitalize">{selectedClockStyle}</span>
            </div>
        </div>
        {!hasCustomPin && (
            <div className="max-w-lg mx-auto p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-left text-xs text-amber-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                    Anda belum membuat password khusus. Sementara akses <strong>Fast Menu</strong> &amp; <strong>Pengaturan</strong> menggunakan password developer <strong><code>732911</code></strong>. Harap segera buat user/password pengelola Anda melalui <strong>Menu User</strong> (<em>Sistem → Akses &amp; PIN Recovery</em>).
                </span>
            </div>
        )}
    </div>
);
