import { useMemo, useState } from 'react';
import { ChevronRight, ChevronLeft, X } from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import { useAuth } from '../../contexts/AuthContext';
import { PrayerSettings } from '../../types/prayerSettings';
import { LayoutPosition } from '../../types/layout';
import { AppStateSettings } from '../../types/appState';
import { IndonesiaCity } from '../../utils/indonesiaCities';
import { ModalShell } from '../ui';
import { ONBOARDING_STORAGE_KEY } from './Onboarding/constants';
import {
    OnboardingStepIdentity,
    OnboardingStepLocation,
    OnboardingStepAppearance,
    OnboardingStepSecurity,
    OnboardingStepSummary,
} from './Onboarding/OnboardingSteps';

export { ONBOARDING_STORAGE_KEY };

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
    const [selectedCity, setSelectedCity] = useState<IndonesiaCity | null>(null);
    const [selectedClockStyle, setSelectedClockStyle] = useState<AppStateSettings['clockStyle']>(
        settings.clockStyle || 'classic'
    );

    const [adminUsername, setAdminUsername] = useState(superadmin?.username || 'admin');
    const [adminPin, setAdminPin] = useState('');
    const [adminPinConfirm, setAdminPinConfirm] = useState('');
    const [showPin, setShowPin] = useState(false);
    const [pinError, setPinError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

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
        <ModalShell
            bare
            zTier="critical"
            ariaLabel="Setup Awal JWS Masjid"
            backdropClassName="bg-slate-950/92 backdrop-blur-xl p-6"
        >
            <div className="w-full max-w-3xl bg-slate-900 border border-white/15 rounded-3xl shadow-2xl overflow-hidden">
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

                <div className="h-1 bg-slate-800 w-full">
                    <div
                        className="h-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
                    />
                </div>

                <div className="p-8 min-h-[360px]">
                    {step === 1 && (
                        <OnboardingStepIdentity
                            mosqueName={mosqueName}
                            mosqueAddress={mosqueAddress}
                            onNameChange={setMosqueName}
                            onAddressChange={setMosqueAddress}
                        />
                    )}

                    {step === 2 && (
                        <OnboardingStepLocation
                            selectedCity={selectedCity}
                            fallbackLatitude={prayerSettings.latitude}
                            fallbackLongitude={prayerSettings.longitude}
                            onSelectCity={setSelectedCity}
                        />
                    )}

                    {step === 3 && (
                        <OnboardingStepAppearance
                            currentTheme={currentTheme}
                            onSelectTheme={onSelectTheme}
                            selectedClockStyle={selectedClockStyle}
                            onSelectClockStyle={setSelectedClockStyle}
                            currentLayout={currentLayout}
                            onSelectLayout={onSelectLayout}
                        />
                    )}

                    {step === 4 && (
                        <OnboardingStepSecurity
                            adminUsername={adminUsername}
                            adminPin={adminPin}
                            adminPinConfirm={adminPinConfirm}
                            showPin={showPin}
                            pinError={pinError}
                            onUsernameChange={setAdminUsername}
                            onPinChange={(v) => {
                                setAdminPin(v);
                                setPinError(null);
                            }}
                            onPinConfirmChange={(v) => {
                                setAdminPinConfirm(v);
                                setPinError(null);
                            }}
                            onToggleShowPin={() => setShowPin((p) => !p)}
                        />
                    )}

                    {step === 5 && (
                        <OnboardingStepSummary
                            mosqueName={mosqueName}
                            adminUsername={adminUsername}
                            hasCustomPin={adminPin.trim().length >= 4}
                            selectedClockStyle={selectedClockStyle}
                        />
                    )}
                </div>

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
        </ModalShell>
    );
};

export default FirstRunOnboardingWizard;
