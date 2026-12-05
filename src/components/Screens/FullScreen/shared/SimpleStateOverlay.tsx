import React from 'react';
import { useSettings, useRuntimeState } from '../../../../contexts/AppStateContext';
import { usePrayerTime } from '../../../../contexts/PrayerTimeContext';
import { getRamadhanNightFromHijri } from '../../../../utils/hijri';
import { useResolvedAssetUrl } from '../../../../hooks/useResolvedAssetUrl';
import StateCountdownCard from '../../Shared/StateCountdownCard';
import DiagonalSplitLayout, { SIMPLE_STATE_SPLIT_GEOMETRY } from './DiagonalSplitLayout';
import { LucideIcon, BookOpen, User, Clock, Moon, Sparkles } from 'lucide-react';

interface SimpleStateOverlayProps {
    countdown: number;
    prayerName: string;
    formatCountdown: (sec: number) => string;
    onOpenSettings?: () => void;
    onOpenQuickAccess?: () => void;
}

interface OfficerInfo {
    role: string;
    name: string;
    icon: LucideIcon;
}

function splitStageTitle(stageTitle: string): { prefixTitle: string; mainNameTitle: string } {
    const trimmed = stageTitle.trim();
    if (trimmed.includes('\n')) {
        const [first, ...rest] = trimmed.split('\n');
        return { prefixTitle: first.trim(), mainNameTitle: rest.join(' ').trim() };
    }
    const prefixes = ['Pelaksanaan Sholat ', 'Khutbah ', 'Sholat ', 'Ceramah '];
    const matched = prefixes.find((p) => trimmed.toLowerCase().startsWith(p.toLowerCase()));
    if (matched) {
        return {
            prefixTitle: trimmed.slice(0, matched.length).trim(),
            mainNameTitle: trimmed.slice(matched.length).trim(),
        };
    }
    return { prefixTitle: '', mainNameTitle: trimmed };
}

const SimpleStateOverlay: React.FC<SimpleStateOverlayProps> = ({
    countdown,
    prayerName,
    formatCountdown,
    onOpenSettings,
    onOpenQuickAccess,
}) => {
    const { settings } = useSettings();
    const { currentState, currentPrayer } = useRuntimeState();
    const { prayerItems, prayerSettings } = usePrayerTime();

    let stageTitle = 'Pelaksanaan Sholat';
    let countdownLabel = 'Pelaksanaan Sholat';
    let badgeLabel = 'Pelaksanaan Sholat';
    let accentHex = '#10B981';
    let Icon: LucideIcon = Clock;
    let message =
        (currentPrayer && settings.prayerSettings?.[currentPrayer]?.sholatMessage) ||
        'Rapatkan Shaf dan Matikan Gadget';
    let imageUrl: string | undefined = undefined;
    const officers: OfficerInfo[] = [];

    if (currentState === 'khutbah') {
        stageTitle = "Khutbah Jum'at";
        countdownLabel = "Khutbah Jum'at";
        badgeLabel = "Khutbah Jum'at";
        accentHex = '#F59E0B';
        Icon = BookOpen;
        message = settings.jumat?.khutbahMessage || 'Harap Tenang dan Menyimak Khutbah';
        imageUrl = settings.media?.khutbahJumatImage;

        const petugasJumat = settings.jumat?.petugas;
        const activeDate = petugasJumat?.selectedDate;
        const record =
            activeDate && petugasJumat?.records?.[activeDate]
                ? petugasJumat.records[activeDate]
                : petugasJumat;
        const khotibName = record?.khotib?.trim() || settings.jumat?.petugas?.khotib?.trim() || 'Ust. Fulan Khotib';
        officers.push({ role: 'Khotib', name: khotibName, icon: BookOpen });
    } else if (currentState === 'pelaksanaan_jumat') {
        stageTitle = "Sholat Jum'at";
        countdownLabel = "Sholat Jum'at";
        badgeLabel = "Sholat Jum'at";
        accentHex = '#10B981';
        Icon = User;
        message = settings.jumat?.sholatMessage || 'Rapatkan Shaf dan Matikan Gadget';
        imageUrl = settings.media?.sholatJumatImage;

        const petugasJumat = settings.jumat?.petugas;
        const activeDate = petugasJumat?.selectedDate;
        const record =
            activeDate && petugasJumat?.records?.[activeDate]
                ? petugasJumat.records[activeDate]
                : petugasJumat;
        const imamName = record?.imam?.trim() || settings.jumat?.petugas?.imam?.trim() || 'Ust. Fulan Imam';
        officers.push({ role: 'Imam', name: imamName, icon: User });
    } else if (currentState === 'pelaksanaan_sholat') {
        const resolvedPrayer = prayerName?.trim() || 'Fardu';
        stageTitle = `Pelaksanaan Sholat ${resolvedPrayer}`;
        countdownLabel = `Sholat ${resolvedPrayer}`;
        badgeLabel = 'SHOLAT FARDU';
        accentHex = '#10B981';
        Icon = Clock;
        imageUrl = settings.media?.sholat5WaktuImage;

        const imam = (currentPrayer && settings.prayerSettings?.[currentPrayer]?.imamName?.trim()) || 'Ust. Fulan Imam';
        officers.push({ role: 'Imam', name: imam, icon: User });
    } else if (currentState === 'sholat_tarawih') {
        const maghribTime = prayerItems.find((p) => p.id === 'maghrib')?.time;
        const nightInfo = getRamadhanNightFromHijri(
            new Date(),
            prayerSettings?.hijriAdjustment || 0,
            maghribTime,
            settings.ramadhan?.keuangan?.malamKe || 1
        );
        stageTitle = 'SHOLAT\nTARAWIH & WITIR';
        countdownLabel = 'Sholat Tarawih & Witir';
        badgeLabel = `MALAM RAMADHAN KE-${nightInfo.malamKe}`;
        accentHex = '#818CF8';
        Icon = Moon;
        message = settings.ramadhan?.sholatMessage || 'Khusyuk dalam Melaksanakan Sholat';
        imageUrl = settings.media?.sholatTarawihWitirImage || settings.media?.ceramahTarawihImage;

        const p = settings.ramadhan?.petugas;
        const imamTarawih = p?.imamTarawih?.trim() || 'Ust. Fulan Imam';
        const imamWitir = p?.imamWitir?.trim() || '';
        if (imamWitir && imamWitir !== imamTarawih) {
            officers.push({ role: 'Imam Tarawih', name: imamTarawih, icon: User });
            officers.push({ role: 'Imam Witir', name: imamWitir, icon: User });
        } else {
            officers.push({ role: 'Imam Tarawih & Witir', name: imamTarawih, icon: User });
        }
    } else if (currentState === 'ceramah_tarawih') {
        const maghribTime = prayerItems.find((p) => p.id === 'maghrib')?.time;
        const nightInfo = getRamadhanNightFromHijri(
            new Date(),
            prayerSettings?.hijriAdjustment || 0,
            maghribTime,
            settings.ramadhan?.keuangan?.malamKe || 1
        );
        const malamKe = nightInfo.malamKe;
        stageTitle = 'Ceramah Tarawih';
        countdownLabel = 'Ceramah Tarawih';
        badgeLabel = `MALAM RAMADHAN KE-${malamKe}`;
        accentHex = '#F59E0B';
        Icon = BookOpen;
        message = settings.ramadhan?.ceramahMessage || 'Harap Tenang dan Menyimak Ceramah';
        imageUrl = settings.media?.ceramahTarawihImage;

        const penceramah = settings.ramadhan?.petugas?.penceramah?.[malamKe]?.trim() || 'Ust. Fulan';
        officers.push({ role: 'Penceramah', name: penceramah, icon: BookOpen });
    } else if (currentState === 'khutbah_idul_fitri') {
        stageTitle = 'Khutbah Idul Fitri';
        countdownLabel = 'Khutbah Idul Fitri';
        badgeLabel = 'Khutbah Idul Fitri';
        accentHex = '#F59E0B';
        Icon = BookOpen;
        message = settings.idulFitri?.khutbahMessage || 'Menyimak Khutbah Hari Raya';
        imageUrl = settings.media?.khutbahIdulFitriImage;

        const khotibName = settings.idulFitri?.petugas?.khotib?.trim() || 'Ust. Fulan Khotib';
        officers.push({ role: 'Khotib', name: khotibName, icon: BookOpen });
    } else if (currentState === 'sholat_idul_fitri') {
        stageTitle = 'Sholat Idul Fitri';
        countdownLabel = 'Sholat Idul Fitri';
        badgeLabel = 'Sholat Idul Fitri';
        accentHex = '#10B981';
        Icon = Sparkles;
        message = settings.idulFitri?.sholatMessage || 'Gema Idul Fitri - Raih Kemenangan';
        imageUrl = settings.media?.sholatIdulFitriImage;

        const imamName = settings.idulFitri?.petugas?.imam?.trim() || 'Ust. Fulan Imam';
        officers.push({ role: 'Imam', name: imamName, icon: User });
    } else if (currentState === 'khutbah_idul_adha') {
        stageTitle = 'Khutbah Idul Adha';
        countdownLabel = 'Khutbah Idul Adha';
        badgeLabel = 'Khutbah Idul Adha';
        accentHex = '#F59E0B';
        Icon = BookOpen;
        message = settings.idulAdha?.khutbahMessage || 'Menyimak Khutbah Hari Raya';
        imageUrl = settings.media?.khutbahIdulAdhaImage;

        const khotibName = settings.idulAdha?.petugas?.khotib?.trim() || 'Ust. Fulan Khotib';
        officers.push({ role: 'Khotib', name: khotibName, icon: BookOpen });
    } else if (currentState === 'sholat_idul_adha') {
        stageTitle = 'Sholat Idul Adha';
        countdownLabel = 'Sholat Idul Adha';
        badgeLabel = 'Sholat Idul Adha';
        accentHex = '#10B981';
        Icon = Sparkles;
        message = settings.idulAdha?.sholatMessage || 'Semangat Qurban dan Ketaatan';
        imageUrl = settings.media?.sholatIdulAdhaImage;

        const imamName = settings.idulAdha?.petugas?.imam?.trim() || 'Ust. Fulan Imam';
        officers.push({ role: 'Imam', name: imamName, icon: User });
    }

    const { url: resolvedBgUrl } = useResolvedAssetUrl('image', 'custom', imageUrl || undefined);
    const { prefixTitle, mainNameTitle } = splitStageTitle(stageTitle);
    const isLongMainTitle = mainNameTitle.length > 9;

    const middleContent = (
        <div className="w-full flex flex-col gap-1.5">
            {prefixTitle && (
                <span className="text-4xl xl:text-5xl font-sans font-bold uppercase tracking-[0.14em] text-white/90 leading-tight">
                    {prefixTitle}
                </span>
            )}
            <h2
                className={`font-serif font-black uppercase tracking-tight leading-[0.98] drop-shadow-2xl ${
                    isLongMainTitle ? 'text-7xl xl:text-[112px]' : 'text-8xl xl:text-[148px]'
                }`}
                style={{ color: 'var(--color-accent, #fbbf24)' }}
            >
                {mainNameTitle}
            </h2>
            <p className="text-2xl xl:text-4xl font-medium italic text-white/85 leading-snug max-w-[92%] mt-2.5 line-clamp-3">
                “{message}”
            </p>
        </div>
    );

    const bottomLeftContent = (
        <StateCountdownCard
            countdown={countdown}
            formatCountdown={formatCountdown}
            label={countdownLabel}
            icon={Icon}
            variant="inline"
        />
    );

    const rightOverlayContent =
        officers.length > 0 ? (
            <div className="absolute bottom-8 right-9 z-20 flex flex-col items-end gap-4 pointer-events-none">
                {officers.map((officer, idx) => {
                    const OfficerIcon = officer.icon;
                    return (
                        <div key={idx} className="flex flex-col items-end gap-2">
                            <div className="flex items-center gap-3 pr-6">
                                <span
                                    className="w-9 h-[3px] rounded-full"
                                    style={{ backgroundColor: 'var(--color-accent, #fbbf24)' }}
                                />
                                <span
                                    className="text-2xl font-extrabold uppercase tracking-[0.2em] drop-shadow-md"
                                    style={{ color: 'var(--color-accent, #fbbf24)' }}
                                >
                                    {officer.role}
                                </span>
                            </div>
                            <div
                                className="flex items-center gap-5 px-8 py-4 rounded-full border-2 backdrop-blur-xl shadow-2xl pointer-events-auto"
                                style={{
                                    backgroundColor: 'color-mix(in srgb, var(--color-bg-primary, #0f172a) 88%, transparent)',
                                    borderColor: 'color-mix(in srgb, var(--color-accent, #fbbf24) 60%, transparent)',
                                }}
                            >
                                <span className="text-4xl xl:text-5xl font-black text-white tracking-tight max-w-[760px] truncate">
                                    {officer.name}
                                </span>
                                <div
                                    className="p-3.5 rounded-full shrink-0"
                                    style={{
                                        backgroundColor: 'color-mix(in srgb, var(--color-accent, #fbbf24) 18%, transparent)',
                                        color: 'var(--color-accent, #fbbf24)',
                                    }}
                                >
                                    <OfficerIcon className="w-10 h-10" />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        ) : null;

    return (
        <DiagonalSplitLayout
            geometry={SIMPLE_STATE_SPLIT_GEOMETRY}
            accentHex={accentHex}
            badgeLabel={badgeLabel}
            badgeIcon={Icon}
            rightBackgroundImage={resolvedBgUrl || undefined}
            onOpenSettings={onOpenSettings}
            onOpenQuickAccess={onOpenQuickAccess}
            middleContent={middleContent}
            bottomLeftContent={bottomLeftContent}
            rightOverlayContent={rightOverlayContent}
        />
    );
};

export default SimpleStateOverlay;
