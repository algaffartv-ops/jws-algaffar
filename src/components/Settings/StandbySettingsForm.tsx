import { Clock, ImageIcon } from 'lucide-react';
import { useAppState } from '../../contexts/AppStateContext';

const StandbySettingsForm = () => {
    const { settings, updateSettings } = useAppState();
    const { standbySlideshow } = settings;

    const updateStandbySlideshow = async (updates: Partial<typeof standbySlideshow>) => {
        try {
            await updateSettings({
                ...settings,
                standbySlideshow: { ...standbySlideshow, ...updates }
            });
        } catch (err) {
            console.error('Failed to update standby slideshow settings:', err);
        }
    };

    return (
        <div className="space-y-8 animate-fade-in">
            {/* Header / Toggle */}
            <div className="flex items-center justify-between bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)]">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-[var(--color-accent-soft)] flex items-center justify-center">
                        <ImageIcon className="w-6 h-6 text-[var(--color-accent)]" />
                    </div>
                    <div>
                        <h4 className="font-bold text-[var(--color-text-primary)]">Fullscreen Standby</h4>
                        <p className="text-sm text-[var(--color-text-secondary)]">Tampilkan slideshow layar penuh secara bergantian saat standby</p>
                    </div>
                </div>
                <button
                    onClick={() => updateStandbySlideshow({ enabled: !standbySlideshow.enabled })}
                    className="focus:outline-none transition-transform active:scale-95"
                >
                    <div className={`w-14 h-8 rounded-full transition-colors relative ${standbySlideshow.enabled ? 'bg-[var(--color-accent)]' : 'bg-white/10'}`}>
                        <div className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white transition-transform ${standbySlideshow.enabled ? 'translate-x-6' : ''}`} />
                    </div>
                </button>
            </div>

            {standbySlideshow.enabled && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Main Screen Duration */}
                    <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-4">
                        <h5 className="font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                            <Clock className="w-4 h-4 text-[var(--color-accent)]" />
                            Durasi Layar Utama
                        </h5>
                        <div className="flex items-center gap-4">
                            <input
                                type="number"
                                value={standbySlideshow.durationMain}
                                onChange={(e) => updateStandbySlideshow({ durationMain: parseInt(e.target.value) || 0 })}
                                className="w-24 bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] px-4 py-3 rounded-xl border border-[var(--color-border)] outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
                            />
                            <span className="text-[var(--color-text-secondary)] font-medium">Detik</span>
                        </div>
                        <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                            * Berapa lama layar jadwal/utama tampil sebelum berganti ke tampilan slideshow penuh.
                        </p>
                    </div>

                    {/* Cycle/Repeat Count */}
                    <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-4">
                        <h5 className="font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                            <ImageIcon className="w-4 h-4 text-[var(--color-accent)]" />
                            Jumlah Putaran
                        </h5>
                        <div className="flex items-center gap-4">
                            <input
                                type="number"
                                value={standbySlideshow.repeatCount}
                                onChange={(e) => updateStandbySlideshow({ repeatCount: parseInt(e.target.value) || 0 })}
                                className="w-24 bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] px-4 py-3 rounded-xl border border-[var(--color-border)] outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
                            />
                            <span className="text-[var(--color-text-secondary)] font-medium">Kali Putaran</span>
                        </div>
                        <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                            * Berapa kali semua daftar slide diputar sampai habis sebelum kembali ke layar jadwal.
                        </p>
                    </div>

                    {/* Card Next Prayer Menjelang Sholat */}
                    <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-4 md:col-span-2">
                        <div className="flex items-center justify-between">
                            <div className="space-y-1">
                                <h5 className="font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                                    <Clock className="w-4 h-4 text-[var(--color-accent)]" />
                                    Card Next Prayer Menjelang Adzan
                                </h5>
                                <p className="text-xs text-[var(--color-text-secondary)]">
                                    Tampilkan kartu info sholat berikutnya di pojok kanan bawah saat waktu adzan sudah mendekati.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => updateStandbySlideshow({ showNextPrayerCard: !(standbySlideshow.showNextPrayerCard ?? true) })}
                                className="focus:outline-none transition-transform active:scale-95"
                            >
                                <div className={`w-14 h-8 rounded-full transition-colors relative ${(standbySlideshow.showNextPrayerCard ?? true) ? 'bg-[var(--color-accent)]' : 'bg-white/10'}`}>
                                    <div className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white transition-transform ${(standbySlideshow.showNextPrayerCard ?? true) ? 'translate-x-6' : ''}`} />
                                </div>
                            </button>
                        </div>

                        {(standbySlideshow.showNextPrayerCard ?? true) && (
                            <div className="pt-2 border-t border-[var(--color-border)] flex items-center gap-4">
                                <span className="text-sm text-[var(--color-text-secondary)] font-medium">
                                    Batas Waktu Muncul:
                                </span>
                                <input
                                    type="number"
                                    min={5}
                                    max={120}
                                    step={5}
                                    value={standbySlideshow.nextPrayerThresholdMinutes ?? 30}
                                    onChange={(e) => updateStandbySlideshow({ nextPrayerThresholdMinutes: parseInt(e.target.value) || 30 })}
                                    className="w-24 bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] px-4 py-2.5 rounded-xl border border-[var(--color-border)] outline-none focus:ring-2 focus:ring-[var(--color-accent)] font-mono font-bold"
                                />
                                <span className="text-[var(--color-text-secondary)] font-medium text-sm">Menit Sebelum Adzan</span>
                            </div>
                        )}
                        <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed italic">
                            * Contoh: jika diset 30 menit, maka saat sisa waktu menuju adzan &le; 30 menit, kartu Next Prayer akan muncul di pojok kanan bawah layar standby fullscreen agar screen tidak kehilangan info Next Prayer.
                        </p>
                    </div>
                </div>
            )}

            {/* Info Message */}
            <div className="bg-amber-500/10 border border-amber-500/20 p-5 rounded-2xl text-amber-200/80 text-xs leading-relaxed">
                <p>
                    <strong>Info:</strong> Fullscreen Standby menggunakan slide yang telah Anda atur dan aktifkan di menu <strong>Pengaturan &gt; Daftar Slide</strong> (dengan checkbox Fullscreen tercentang).
                </p>
            </div>
        </div>
    );
};

export default StandbySettingsForm;
