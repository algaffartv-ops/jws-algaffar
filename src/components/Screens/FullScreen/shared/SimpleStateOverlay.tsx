import React from 'react';
import FullscreenShell from './FullscreenShell';
import { FullscreenBackground } from './BackgroundDecor';
import { useSettings, useRuntimeState } from '../../../../contexts/AppStateContext';
import { LucideIcon, BookOpen, User, Clock, Volume2, Moon, Sparkles } from 'lucide-react';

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
    prayerName,
    formatCountdown
}) => {
    const { settings } = useSettings();
    const { currentState, currentPrayer } = useRuntimeState();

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

        if (record?.khotib) officers.push({ role: 'Khotib', name: record.khotib, icon: BookOpen });
        if (record?.imam) officers.push({ role: 'Imam', name: record.imam, icon: User });
        if (record?.muadzin) officers.push({ role: 'Muadzin', name: record.muadzin, icon: Volume2 });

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

        if (record?.imam) officers.push({ role: 'Imam', name: record.imam, icon: User });
        if (record?.khotib) officers.push({ role: 'Khotib', name: record.khotib, icon: BookOpen });

    } else if (currentState === 'pelaksanaan_sholat') {
        label = "Pelaksanaan Sholat";
        Icon = Clock;
        imageUrl = settings.media?.sholat5WaktuImage;

        const imam = currentPrayer ? settings.prayerSettings?.[currentPrayer]?.imamName : undefined;
        if (imam) {
            officers.push({ role: 'Imam Sholat', name: imam, icon: User });
        }

    } else if (currentState === 'sholat_tarawih') {
        label = "Sholat Tarawih & Witir";
        Icon = Moon;
        message = settings.ramadhan?.sholatMessage || "Khusyuk dalam Melaksanakan Sholat";
        imageUrl = settings.media?.sholatTarawihWitirImage || settings.media?.ceramahTarawihImage;

        const p = settings.ramadhan?.petugas;
        if (p?.imamTarawih) officers.push({ role: 'Imam Tarawih', name: p.imamTarawih, icon: User });
        if (p?.imamWitir) officers.push({ role: 'Imam Witir', name: p.imamWitir, icon: User });

    } else if (currentState === 'khutbah_idul_fitri') {
        label = "Khutbah Idul Fitri";
        Icon = BookOpen;
        message = settings.idulFitri?.khutbahMessage || "Menyimak Khutbah Hari Raya";
        imageUrl = settings.media?.khutbahIdulFitriImage;

        const p = settings.idulFitri?.petugas;
        if (p?.khotib) officers.push({ role: 'Khotib', name: p.khotib, icon: BookOpen });
        if (p?.imam) officers.push({ role: 'Imam', name: p.imam, icon: User });

    } else if (currentState === 'sholat_idul_fitri') {
        label = "Sholat Idul Fitri";
        Icon = Sparkles;
        message = settings.idulFitri?.sholatMessage || "Gema Idul Fitri - Raih Kemenangan";
        imageUrl = settings.media?.sholatIdulFitriImage;

        const p = settings.idulFitri?.petugas;
        if (p?.imam) officers.push({ role: 'Imam', name: p.imam, icon: User });
        if (p?.khotib) officers.push({ role: 'Khotib', name: p.khotib, icon: BookOpen });

    } else if (currentState === 'khutbah_idul_adha') {
        label = "Khutbah Idul Adha";
        Icon = BookOpen;
        message = settings.idulAdha?.khutbahMessage || "Menyimak Khutbah Hari Raya";
        imageUrl = settings.media?.khutbahIdulAdhaImage;

        const p = settings.idulAdha?.petugas;
        if (p?.khotib) officers.push({ role: 'Khotib', name: p.khotib, icon: BookOpen });
        if (p?.imam) officers.push({ role: 'Imam', name: p.imam, icon: User });

    } else if (currentState === 'sholat_idul_adha') {
        label = "Sholat Idul Adha";
        Icon = Sparkles;
        message = settings.idulAdha?.sholatMessage || "Semangat Qurban dan Ketaatan";
        imageUrl = settings.media?.sholatIdulAdhaImage;

        const p = settings.idulAdha?.petugas;
        if (p?.imam) officers.push({ role: 'Imam', name: p.imam, icon: User });
        if (p?.khotib) officers.push({ role: 'Khotib', name: p.khotib, icon: BookOpen });
    }

    const theme = {
        gradient: 'bg-gradient-to-br from-gray-950 via-slate-900 to-black',
        blurColors: ['bg-emerald-500/10', 'bg-teal-500/10'],
        accentColor: '#10b981'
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
            <div className="flex flex-col items-center justify-center text-center p-8 max-w-5xl w-full z-10">
                <div className="mb-6 p-4 rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 shadow-2xl">
                    <Icon className="w-16 h-16 text-[var(--color-accent)] animate-pulse" />
                </div>

                <h2 className="text-5xl md:text-6xl font-black text-white mb-4 uppercase tracking-widest drop-shadow-2xl">
                    {label}
                </h2>

                <p className="text-2xl md:text-3xl font-medium text-white/90 max-w-3xl leading-relaxed italic drop-shadow mb-6">
                    "{message}"
                </p>

                {/* Display Officers (Imam / Khotib / Muadzin) */}
                {officers.length > 0 && (
                    <div className="flex flex-wrap items-center justify-center gap-4 my-6 w-full max-w-4xl animate-fade-in">
                        {officers.map((officer, idx) => {
                            const OfficerIcon = officer.icon;
                            return (
                                <div
                                    key={idx}
                                    className="flex items-center gap-4 px-6 py-4 bg-black/50 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl min-w-[220px] text-left"
                                >
                                    <div className="p-3 rounded-xl bg-white/10 text-emerald-400 shrink-0">
                                        <OfficerIcon className="w-6 h-6" />
                                    </div>
                                    <div className="overflow-hidden">
                                        <span className="block text-xs uppercase font-extrabold tracking-widest text-emerald-400 opacity-90">
                                            {officer.role}
                                        </span>
                                        <span className="block text-xl md:text-2xl font-bold text-white truncate drop-shadow">
                                            {officer.name}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {prayerName && (
                    <div className="mt-4 px-8 py-2.5 rounded-full bg-black/40 backdrop-blur-md border border-white/20 shadow-lg">
                        <span className="text-lg font-bold text-emerald-400 tracking-[0.2em] uppercase">
                            Waktu {prayerName}
                        </span>
                    </div>
                )}
            </div>
        </FullscreenShell>
    );
};

export default SimpleStateOverlay;
