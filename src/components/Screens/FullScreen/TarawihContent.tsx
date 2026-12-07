/**
 * TarawihContent - Fullscreen Ramadhan Slideshow
 * Refactored to use modular FullscreenSlideshowPlayer and shared slide molecules.
 */

import { useMemo } from 'react';
import { Moon, Wallet, Clock, UtensilsCrossed } from 'lucide-react';
import { useAppState } from '../../../contexts/AppStateContext';
import { usePrayerTime } from '../../../contexts/PrayerTimeContext';
import { RamadhanSettings, buildGroupedSlidePlaylist, resolveFullscreenHudGroups } from '../../../types/appState';
import { getRamadhanNightFromHijri } from '../../../utils/hijri';
import { isSlideWithinResolutionLimit } from '../../../utils/slideFilter';

// Shared Shell & Logic
import { FullscreenTheme } from './shared/FullscreenShell';
import { FullscreenBackground } from './shared/BackgroundDecor';
import SlideHeader from './shared/SlideHeader';
import InfoImageSlide from './shared/InfoImageSlide';
import OnlineFinanceSlide from './shared/OnlineFinanceSlide';
import InfaqQrSlide from './shared/InfaqQrSlide';
import FinanceQrSlide from './shared/FinanceQrSlide';
import BigAnalogClock from '../Shared/BigAnalogClock';
import WelcomeMasjidSlide from '../Shared/WelcomeMasjidSlide';
import FullscreenSlideshowPlayer from './shared/FullscreenSlideshowPlayer';
import OfficerListSlide from './shared/OfficerListSlide';
import RamadhanSummarySlide from './shared/RamadhanSummarySlide';

// ==================== THEME ====================

export const RAMADHAN_THEME: FullscreenTheme = {
    gradient: 'bg-gradient-to-br from-[#011a14] via-[#022c22] to-[#011a14]',
    blurColors: ['bg-emerald-500/10', 'bg-teal-600/10'],
    accentColor: 'amber'
};

// ==================== SLIDE COMPONENTS ====================

/**
 * Helper: Resolve Malam Ramadhan automatically from Hijri date
 */
const useEffectiveRamadhanNight = (fallbackMalamKe: number) => {
    const { prayerItems, prayerSettings } = usePrayerTime();
    const maghribTime = prayerItems.find(p => p.id === 'maghrib')?.time;
    return getRamadhanNightFromHijri(
        new Date(),
        prayerSettings?.hijriAdjustment || 0,
        maghribTime,
        fallbackMalamKe || 1
    );
};

/**
 * Helper: Get formatted Ramadhan subtitle
 */
const getRamadhanSubtitle = (malamKe: number, tahun: string | number, dateOffset: number = 0) => {
    const date = new Date();
    if (dateOffset !== 0) date.setDate(date.getDate() + dateOffset);
    const dayName = date.toLocaleDateString('id-ID', { weekday: 'long' });
    return `${dayName}, Malam ke ${malamKe} Ramadhan ${tahun} H`;
};

/**
 * Slide 1: Petugas Malam Ramadhan
 */
export const RamadhanPetugasSlide = ({ settings }: { settings: RamadhanSettings }) => {
    const nightInfo = useEffectiveRamadhanNight(settings.keuangan.malamKe);
    const effectiveMalamKe = nightInfo.malamKe;
    const effectiveTahun = nightInfo.isRamadhanMonth ? nightInfo.hijriYear : settings.keuangan.tahun;

    return (
        <OfficerListSlide
            title="Petugas Malam Ramadhan"
            subtitle={getRamadhanSubtitle(effectiveMalamKe, effectiveTahun)}
            accentColor="amber"
            officers={[
                { label: 'Penceramah', value: settings.petugas.penceramah[effectiveMalamKe] || '-', color: 'from-violet-500 to-violet-700', borderColor: 'border-violet-300/50' },
                { label: 'Imam Tarawih', value: settings.petugas.imamTarawih, color: 'from-emerald-500 to-emerald-700', borderColor: 'border-emerald-300/50' },
                { label: 'Imam Witir', value: settings.petugas.imamWitir, color: 'from-amber-500 to-amber-700', borderColor: 'border-amber-300/50' },
            ]}
        />
    );
};

/**
 * Slide 2: Laporan Kas Ramadhan
 */
export const RamadhanKeuanganSlide = ({ settings }: { settings: RamadhanSettings }) => {
    const { keuangan } = settings;
    const nightInfo = useEffectiveRamadhanNight(keuangan.malamKe);
    const targetMalam = Math.max(1, nightInfo.malamKe - 1);

    let runningSaldo = keuangan.saldoAwal;
    for (let i = 1; i < targetMalam; i++) {
        const rec = keuangan.records[i] || { penerimaanPria: 0, penerimaanWanita: 0, pengeluaran: 0 };
        runningSaldo += (rec.penerimaanPria + rec.penerimaanWanita - rec.pengeluaran);
    }
    const saldoAwal = runningSaldo;
    const currentRecord = keuangan.records[targetMalam] || { penerimaanPria: 0, penerimaanWanita: 0, pengeluaran: 0 };
    const penerimaan = currentRecord.penerimaanPria + currentRecord.penerimaanWanita;
    const saldoAkhir = saldoAwal + penerimaan - currentRecord.pengeluaran;

    const formatRp = (val: number) => `Rp ${val.toLocaleString('id-ID')}`;

    return (
        <div className="flex flex-col items-center justify-center h-full px-8 animate-fade-in w-full">
            <SlideHeader
                icon={Wallet}
                title="Laporan Kas Ramadhan"
                subtitle={getRamadhanSubtitle(targetMalam, keuangan.tahun, -1)}
                accentColor="amber"
            />
            <div className="w-full max-w-[95%] backdrop-blur-xl bg-black/40 border border-white/20 rounded-[40px] p-8 shadow-2xl">
                <div className="space-y-6">
                    <div className="flex items-center justify-between p-6 bg-white/5 rounded-2xl border border-white/10">
                        <span className="text-4xl text-white/80 font-bold uppercase">SALDO AWAL</span>
                        <span className="text-6xl font-mono font-black text-white">{formatRp(saldoAwal)}</span>
                    </div>
                    <div className="flex gap-6">
                        <div className="flex-[3] flex flex-col bg-emerald-500/20 border border-emerald-400/30 rounded-3xl px-8 py-6">
                            <span className="text-2xl text-emerald-300 font-black uppercase mb-4">Penerimaan</span>
                            <div className="space-y-4">
                                <div className="flex justify-between items-center text-4xl">
                                    <span className="text-white/80 font-bold">- Jamaah Laki-laki</span>
                                    <span className="text-5xl text-white font-mono font-bold">
                                        {formatRp(currentRecord.penerimaanPria)}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center text-4xl mt-3">
                                    <span className="text-white/80 font-bold">- Jamaah Wanita</span>
                                    <span className="text-5xl text-white font-mono font-bold">
                                        {formatRp(currentRecord.penerimaanWanita)}
                                    </span>
                                </div>
                                <div className="pt-4 border-t border-emerald-500/30 flex justify-between items-center">
                                    <span className="text-3xl text-emerald-300 font-bold">TOTAL</span>
                                    <span className="text-5xl text-emerald-400 font-mono font-bold">{formatRp(penerimaan)}</span>
                                </div>
                            </div>
                        </div>
                        <div className="flex-[2] flex flex-col bg-red-500/20 border border-red-400/30 rounded-3xl p-8 justify-center items-center">
                            <span className="text-2xl text-red-300 font-black uppercase mb-4">Pengeluaran</span>
                            <span className="text-5xl font-mono font-black text-red-100">{formatRp(currentRecord.pengeluaran)}</span>
                        </div>
                    </div>
                    <div className="flex items-center justify-between px-8 py-6 bg-amber-500/20 rounded-3xl border-2 border-amber-400/50">
                        <span className="text-4xl text-amber-200 font-black uppercase">SALDO AKHIR</span>
                        <span className="text-7xl font-mono font-black text-amber-400 drop-shadow-lg">{formatRp(saldoAkhir)}</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

/**
 * Slide 3: Jadwal Imsakiyah & Berbuka Puasa
 */
export const RamadhanJadwalSlide = ({ settings }: { settings: RamadhanSettings }) => {
    const { prayerItems } = usePrayerTime();
    const nightInfo = useEffectiveRamadhanNight(settings.keuangan.malamKe);
    const tomorrowDay = nightInfo.malamKe || 1;
    const imsakTime = prayerItems.find(p => p.id === 'imsak')?.time;
    const maghribTime = prayerItems.find(p => p.id === 'maghrib')?.time;

    const formatTime = (date?: Date) => date ? date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false }) : '--:--';

    return (
        <div className="flex flex-col items-center justify-center h-full px-8 animate-fade-in w-full">
            <SlideHeader
                icon={Clock}
                title="Jadwal Imsakiyah & Berbuka"
                subtitle={`Esok Hari ke-${tomorrowDay} Ramadhan`}
                accentColor="amber"
            />
            <div className="w-full max-w-[95%] grid grid-cols-2 gap-8">
                {[
                    { label: 'Waktu Imsak', time: formatTime(imsakTime), icon: Moon, color: 'bg-teal-500/20', textColor: 'text-teal-300' },
                    { label: 'Waktu Berbuka', time: formatTime(maghribTime), icon: Clock, color: 'bg-orange-500/20', textColor: 'text-orange-300' },
                ].map((item, i) => (
                    <div key={i} className={`flex flex-col items-center p-10 ${item.color} rounded-[40px] border border-white/10 shadow-xl`}>
                        <item.icon className={`w-12 h-12 ${item.textColor} mb-6`} />
                        <span className={`text-3xl ${item.textColor} font-black mb-4 uppercase tracking-widest`}>{item.label}</span>
                        <span className="text-[10rem] font-mono font-black text-white leading-none">{item.time}</span>
                    </div>
                ))}
            </div>
        </div>
    );
};

/**
 * Slide 5: Pembawa Ta'jil
 */
export const RamadhanTakjilSlide = ({ settings }: { settings: RamadhanSettings }) => {
    const nightInfo = useEffectiveRamadhanNight(settings.keuangan.malamKe);
    const tomorrowDay = nightInfo.malamKe || 1;
    const names = (settings.takjilSchedule?.[tomorrowDay] || []).filter(n => n.trim() !== '');
    const useGrid = names.length > 7;

    return (
        <div className="flex flex-col items-center justify-center h-full px-6 animate-fade-in w-full">
            <SlideHeader icon={UtensilsCrossed} title="Pembawa Buka Puasa" subtitle={`Hari ke-${tomorrowDay} Ramadhan`} accentColor="amber" />
            <div className="w-full max-w-[95%] backdrop-blur-xl bg-black/30 border border-white/20 rounded-[40px] p-10 shadow-2xl">
                <div className={`grid ${useGrid ? 'grid-cols-2' : 'grid-cols-1'} gap-4`}>
                    {names.map((name, i) => (
                        <div key={i} className="flex items-center gap-4 p-4 bg-white/5 rounded-2xl border border-white/10">
                            <div className="w-16 h-16 rounded-full bg-amber-500/20 flex items-center justify-center flex-shrink-0">
                                <span className="text-3xl font-bold text-amber-300">{i + 1}</span>
                            </div>
                            <span className="text-4xl font-bold text-white truncate">{name}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

/**
 * Slide 6: Laporan Akhir Ramadhan
 */
export const RamadhanLaporanAkhirSlide = ({ settings }: { settings: RamadhanSettings }) => (
    <RamadhanSummarySlide ramadhan={settings} accentTheme="amber" />
);

// ==================== MAIN COMPONENT ====================

interface TarawihContentProps {
    countdown: number;
    formatCountdown: (seconds: number) => string;
    onOpenSettings?: () => void;
    onOpenQuickAccess?: () => void;
}

const TarawihContent = ({
    countdown,
    formatCountdown,
    onOpenSettings,
    onOpenQuickAccess,
}: TarawihContentProps) => {
    const { settings } = useAppState();
    const ramadhan = settings.ramadhan;
    const nightInfo = useEffectiveRamadhanNight(ramadhan.keuangan.malamKe);
    const effectiveMalamKe = nightInfo.malamKe;

    const hudGroups = useMemo(
        () => resolveFullscreenHudGroups(settings.slideshowGroups, 'tarawih'),
        [settings.slideshowGroups]
    );
    const hudGroup = hudGroups[0] ?? null;

    const slides = useMemo<any[]>(() => {
        if (ramadhan.isLaporanAkhir) {
            return [{ type: 'ramadhan_laporan_akhir', duration: 30, _ownerGroup: hudGroup }];
        }
        const allSlides = settings.slides.slides || [];
        const maxRes = settings.slides.maxVideoResolution || '1080p';
        const isEligible = (s: any) => {
            if (!s.enabled) return false;
            if (s.type === 'ramadhan_keuangan' && effectiveMalamKe <= 1) return false;
            if (s.type === 'ramadhan_takjil') {
                const names = (ramadhan.takjilSchedule?.[effectiveMalamKe || 1] || []).filter(n => n.trim() !== '');
                if (names.length === 0) return false;
            }
            if (!isSlideWithinResolutionLimit(s, maxRes)) return false;
            return true;
        };

        const playlist = buildGroupedSlidePlaylist(hudGroups, allSlides, {
            perGroupFilter: isEligible,
            fallbackFilter: (s) => Boolean(s.showInRamadhan) && isEligible(s),
        });
        const enabledSlides = playlist.map(({ slide, ownerGroup }) => ({
            ...slide,
            duration: slide.duration || 10,
            _ownerGroup: ownerGroup,
        }));

        return enabledSlides.length > 0
            ? enabledSlides
            : [{ type: 'ramadhan_petugas', duration: 15, _ownerGroup: hudGroup }];
    }, [ramadhan, effectiveMalamKe, settings.slides.slides, settings.slides.maxVideoResolution, hudGroups, hudGroup]);

    const background = useMemo<FullscreenBackground>(() => {
        const fallbackImage = settings.media.ceramahTarawihImage || '';
        if (fallbackImage) return { type: 'image', url: fallbackImage };
        return null;
    }, [settings.media]);

    const renderSlideContent = (slide: any) => {
        switch (slide.type) {
            case 'ramadhan_petugas': return <RamadhanPetugasSlide settings={ramadhan} />;
            case 'ramadhan_keuangan': return <RamadhanKeuanganSlide settings={ramadhan} />;
            case 'ramadhan_jadwal': return <RamadhanJadwalSlide settings={ramadhan} />;
            case 'ramadhan_takjil': return <RamadhanTakjilSlide settings={ramadhan} />;
            case 'ramadhan_laporan_akhir': return <RamadhanLaporanAkhirSlide settings={ramadhan} />;
            case 'online_finance': return <OnlineFinanceSlide />;
            case 'qr_infaq': return <InfaqQrSlide />;
            case 'qr_finance': return <FinanceQrSlide />;
            case 'analog_clock': return <BigAnalogClock />;
            case 'welcome': return <WelcomeMasjidSlide slide={slide} />;
            default: return <InfoImageSlide slide={slide} />;
        }
    };

    return (
        <FullscreenSlideshowPlayer
            slides={slides}
            theme={RAMADHAN_THEME}
            background={background}
            countdown={countdown}
            formatCountdown={formatCountdown}
            countdownLabel="Waktu Tarawih"
            countdownIcon={Moon}
            countdownVariant="bottom-right"
            showProgress={false}
            hudGroup={hudGroup}
            onOpenSettings={onOpenSettings}
            onOpenQuickAccess={onOpenQuickAccess}
            renderSlide={(slide) => renderSlideContent(slide)}
        />
    );
};

export default TarawihContent;
