import { Timer } from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';
import {
    DEFAULT_ADZAN_HADITHS,
    DEFAULT_IQOMAH_HADITHS,
    IqomahHadithItem,
    PrayerId,
    PrayerStateSettings,
} from '../../types/appState';
import { PrayerSettings, PrayerCorrections, PRAYER_LABELS } from '../../types/prayerSettings';
import { PrayerLocationSection } from './Prayer/PrayerLocationSection';
import { PrayerStageCard } from './Prayer/PrayerStageCard';
import { IqomahHadithEditor } from './Prayer/IqomahHadithEditor';

interface PrayerSettingsFormProps {
    settings: PrayerSettings;
    corrections: PrayerCorrections;
    onSettingsChange: (settings: PrayerSettings) => void;
    onCorrectionsChange: (corrections: PrayerCorrections) => void;
    mode?: 'all' | 'location' | 'stages';
}

const PrayerSettingsForm = ({
    settings,
    corrections,
    onSettingsChange,
    onCorrectionsChange,
    mode = 'all',
}: PrayerSettingsFormProps) => {
    const { settings: appStateSettings, setSettings: setAppStateSettings } = useAppState();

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

    const adzanHadiths = appStateSettings.adzanHadiths ?? DEFAULT_ADZAN_HADITHS;
    const iqomahHadiths = appStateSettings.iqomahHadiths ?? DEFAULT_IQOMAH_HADITHS;

    const setAdzanHadiths = (next: IqomahHadithItem[]) => {
        setAppStateSettings({
            ...appStateSettings,
            adzanHadiths: next,
        });
    };

    const setIqomahHadiths = (next: IqomahHadithItem[]) => {
        setAppStateSettings({
            ...appStateSettings,
            iqomahHadiths: next,
        });
    };

    return (
        <div className="space-y-8">
            {showLocation && (
                <PrayerLocationSection
                    settings={settings}
                    corrections={corrections}
                    onSettingsChange={onSettingsChange}
                    onCorrectionsChange={onCorrectionsChange}
                />
            )}

            {showStages && (
                <section>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                        <div className="flex items-center gap-2">
                            <Timer className="w-5 h-5 text-[var(--color-accent)]" />
                            <h3 className="text-xl font-bold text-[var(--color-text-primary)]">
                                Durasi &amp; Konfigurasi Sholat
                            </h3>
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
                            <PrayerStageCard
                                key={prayerId}
                                prayerId={prayerId}
                                settings={appStateSettings.prayerSettings[prayerId]}
                                onChange={(s) => updatePrayerSettings(prayerId, s)}
                            />
                        ))}
                    </div>

                    <IqomahHadithEditor
                        hadiths={adzanHadiths}
                        onChange={setAdzanHadiths}
                        title="Teks Hadits Layar Adzan"
                        subtitle="Ditampilkan bergantian setiap 15 detik pada layar Adzan berlangsung."
                        defaultHadiths={DEFAULT_ADZAN_HADITHS}
                        emptyText='Belum ada teks hadits adzan. Klik "Tambah Hadits" atau "Reset Default".'
                    />

                    <IqomahHadithEditor hadiths={iqomahHadiths} onChange={setIqomahHadiths} />
                </section>
            )}
        </div>
    );
};

export default PrayerSettingsForm;
