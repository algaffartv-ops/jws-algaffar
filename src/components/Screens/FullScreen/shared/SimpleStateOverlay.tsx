import React from 'react';
import FullscreenShell from './FullscreenShell';
import { FullscreenBackground } from './BackgroundDecor';
import { useSettings, useRuntimeState } from '../../../../contexts/AppStateContext';
import { usePrayerTime } from '../../../../contexts/PrayerTimeContext';
import { getRamadhanNightFromHijri } from '../../../../utils/hijri';
import { LucideIcon, BookOpen, User, Clock, Moon, Sparkles } from 'lucide-react';

interface SimpleStateOverlayProps {
    countdown: number;
    prayerName: string;
    formatCountdown: (sec: number) => string;
}

interface OfficerInfo {
    role: string;
    name: string;
    icon: LucideIcon;
}

const SimpleStateOverlay: React.FC<SimpleStateOverlayProps> = ({
    countdown,
    prayerName: _prayerName,
    formatCountdown
}) => {
    const { settings } = useSettings();
    const { currentState, currentPrayer } = useRuntimeState();
    const { prayerItems, prayerSettings } = usePrayerTime();

    // 1. Determine Label, Icon, Message, and Image based on state
    let label = "Pelaksanaan Sholat";
    let Icon: LucideIcon = Clock;
    let message = (currentPrayer && settings.prayerSettings?.[currentPrayer]?.sholatMessage) 
        || "Rapatkan Shaf dan Matikan Gadget";
    let imageUrl: string | undefined = undefined;

    const officers: OfficerInfo[] = [];

    if (currentState === 'khutbah') {
        label = "Khutbah Jumat";
        Icon = BookOpen;
        message = settings.jumat?.khutbahMessage || "Harap Tenang dan Menyimak Khutbah";
        imageUrl = settings.media?.khutbahJumatImage;

        const petugasJumat = settings.jumat?.petugas;
        const activeDate = petugasJumat?.selectedDate;
        const record = (activeDate && petugasJumat?.records?.[activeDate])
            ? petugasJumat.records[activeDate]
            : petugasJumat;

        const khotibName = record?.khotib?.trim() || settings.jumat?.petugas?.khotib?.trim() || 'Ust. Fulan Khotib';
        officers.push({ role: 'Khotib', name: khotibName, icon: BookOpen });

    } else if (currentState === 'pelaksanaan_jumat') {
        label = "Sholat Jumat";
        Icon = User;
        message = settings.jumat?.sholatMessage || "Rapatkan Shaf dan Matikan Gadget";
        imageUrl = settings.media?.sholatJumatImage;

        const petugasJumat = settings.jumat?.petugas;
        const activeDate = petugasJumat?.selectedDate;
        const record = (activeDate && petugasJumat?.records?.[activeDate])
            ? petugasJumat.records[activeDate]
            : petugasJumat;

        const imamName = record?.imam?.trim() || settings.jumat?.petugas?.imam?.trim() || 'Ust. Fulan Imam';
        officers.push({ role: 'Imam', name: imamName, icon: User });

    } else if (currentState === 'pelaksanaan_sholat') {
        label = "Pelaksanaan Sholat";
        Icon = Clock;
        imageUrl = settings.media?.sholat5WaktuImage;

        const imam = (currentPrayer && settings.prayerSettings?.[currentPrayer]?.imamName?.trim()) || 'Ust. Fulan Imam';
        officers.push({ role: 'Imam', name: imam, icon: User });

    } else if (currentState === 'sholat_tarawih') {
        label = "Sholat Tarawih & Witir";
        Icon = Moon;
        message = settings.ramadhan?.sholatMessage || "Khusyuk dalam Melaksanakan Sholat";
        imageUrl = settings.media?.sholatTarawihWitirImage || settings.media?.ceramahTarawihImage;

        const p = settings.ramadhan?.petugas;
        const imamTarawih = p?.imamTarawih?.trim() || 'Ust. Fulan Imam';
        officers.push({ role: 'Imam Tarawih', name: imamTarawih, icon: User });
        if (p?.imamWitir?.trim() && p.imamWitir.trim() !== imamTarawih) {
            officers.push({ role: 'Imam Witir', name: p.imamWitir.trim(), icon: User });
        }

    } else if ((currentState as string) === 'ceramah_tarawih') {
        label = "Ceramah Tarawih";
        Icon = BookOpen;
        message = settings.ramadhan?.ceramahMessage || "Harap Tenang dan Menyimak Ceramah";
        imageUrl = settings.media?.ceramahTarawihImage;

        const maghribTime = prayerItems.find(p => p.id === 'maghrib')?.time;
        const nightInfo = getRamadhanNightFromHijri(
            new Date(),
            prayerSettings?.hijriAdjustment || 0,
            maghribTime,
            settings.ramadhan?.keuangan?.malamKe || 1
        );
        const malamKe = nightInfo.malamKe;
        const penceramah = settings.ramadhan?.petugas?.penceramah?.[malamKe]?.trim() || 'Ust. Fulan';
        officers.push({ role: 'Penceramah', name: penceramah, icon: BookOpen });

    } else if (currentState === 'khutbah_idul_fitri') {
        label = "Khutbah Idul Fitri";
        Icon = BookOpen;
        message = settings.idulFitri?.khutbahMessage || "Menyimak Khutbah Hari Raya";
        imageUrl = settings.media?.khutbahIdulFitriImage;

        const p = settings.idulFitri?.petugas;
        const khotibName = p?.khotib?.trim() || 'Ust. Fulan Khotib';
        officers.push({ role: 'Khotib', name: khotibName, icon: BookOpen });

    } else if (currentState === 'sholat_idul_fitri') {
        label = "Sholat Idul Fitri";
        Icon = Sparkles;
        message = settings.idulFitri?.sholatMessage || "Gema Idul Fitri - Raih Kemenangan";
        imageUrl = settings.media?.sholatIdulFitriImage;

        const p = settings.idulFitri?.petugas;
        const imamName = p?.imam?.trim() || 'Ust. Fulan Imam';
        officers.push({ role: 'Imam', name: imamName, icon: User });

    } else if (currentState === 'khutbah_idul_adha') {
        label = "Khutbah Idul Adha";
        Icon = BookOpen;
        message = settings.idulAdha?.khutbahMessage || "Menyimak Khutbah Hari Raya";
        imageUrl = settings.media?.khutbahIdulAdhaImage;

        const p = settings.idulAdha?.petugas;
        const khotibName = p?.khotib?.trim() || 'Ust. Fulan Khotib';
        officers.push({ role: 'Khotib', name: khotibName, icon: BookOpen });

    } else if (currentState === 'sholat_idul_adha') {
        label = "Sholat Idul Adha";
        Icon = Sparkles;
        message = settings.idulAdha?.sholatMessage || "Semangat Qurban dan Ketaatan";
        imageUrl = settings.media?.sholatIdulAdhaImage;

        const p = settings.idulAdha?.petugas;
        const imamName = p?.imam?.trim() || 'Ust. Fulan Imam';
        officers.push({ role: 'Imam', name: imamName, icon: User });
    }

    const theme = {
        gradient: 'bg-gradient-to-br from-gray-950 via-slate-900 to-black',
        blurColors: ['bg-emerald-500/10', 'bg-teal-500/10'],
        accentColor: 'emerald'
    };

    const background: FullscreenBackground = imageUrl ? { type: 'image', url: imageUrl } : null;

    return (
        <FullscreenShell
            theme={theme}
            background={background}
            countdown={countdown}
            formatCountdown={formatCountdown}
            countdownLabel={label}
            countdownIcon={Icon}
        >
            <div className="flex flex-col items-center justify-center text-center p-8 max-w-7xl w-full z-10 -translate-y-12 md:-translate-y-16">
                <div className="mb-4 md:mb-5 p-4 md:p-5 rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 shadow-2xl">
                    <Icon className="w-14 h-14 md:w-18 md:h-18 text-[var(--color-accent)] animate-pulse" />
                </div>

                <h2 className="text-6xl md:text-7xl xl:text-8xl font-bold font-cinzel text-white mb-3 md:mb-4 uppercase tracking-wider drop-shadow-2xl leading-tight">
                    {currentState === 'sholat_tarawih' ? (
                        <>
                            <span className="block">SHOLAT</span>
                            <span className="block whitespace-nowrap">TARAWIH & WITIR</span>
                        </>
                    ) : (
                        label
                    )}
                </h2>

                <p className="text-2xl md:text-3xl font-medium text-white/90 max-w-4xl leading-relaxed italic drop-shadow">
                    "{message}"
                </p>
            </div>

            {/* Officer Card (Nama Imam / Khotib) - Bottom-Left Corner (3x Size, 1 Baris, Lebar Mengikuti Teks) */}
            {officers.length > 0 && (
                <div className="absolute bottom-8 left-8 z-20 flex flex-col items-start gap-4 animate-fade-in pointer-events-none">
                    {officers.map((officer, idx) => {
                        const OfficerIcon = officer.icon;
                        return (
                            <div
                                key={idx}
                                className="flex items-center gap-6 px-10 py-6 bg-black/60 backdrop-blur-2xl border-2 border-white/20 rounded-3xl shadow-2xl w-fit text-left pointer-events-auto"
                            >
                                <div className="p-4 md:p-5 rounded-2xl bg-white/15 text-emerald-400 shrink-0 shadow-inner">
                                    <OfficerIcon className="w-12 h-12 md:w-14 md:h-14" />
                                </div>
                                <div className="flex flex-col justify-center whitespace-nowrap pr-2">
                                    <span className="block text-lg md:text-xl uppercase font-black tracking-[0.25em] text-emerald-400 opacity-95 mb-1 drop-shadow">
                                        {officer.role}
                                    </span>
                                    <span className="block text-4xl md:text-5xl font-black font-roboto text-white drop-shadow-xl whitespace-nowrap leading-tight">
                                        {officer.name}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </FullscreenShell>
    );
};

export default SimpleStateOverlay;
