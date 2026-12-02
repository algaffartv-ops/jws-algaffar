/**
 * TarawihContent - Fullscreen Ramadhan Slideshow
 * Refactored to use modular FullscreenShell and shared components.
 */

import { useMemo, useEffect } from 'react';
import { Moon, Users, Wallet, Clock, UtensilsCrossed, User } from 'lucide-react';
import { useAppState } from '../../../contexts/AppStateContext';
import { usePrayerTime } from '../../../contexts/PrayerTimeContext';
import { RamadhanSettings } from '../../../types/appState';
import { motion, AnimatePresence } from 'framer-motion';
import { getRamadhanNightFromHijri } from '../../../utils/hijri';

// Shared Shell & Logic
import FullscreenShell, { FullscreenTheme } from './shared/FullscreenShell';
import { FullscreenBackground } from './shared/BackgroundDecor';
import SlideHeader from './shared/SlideHeader';
import InfoImageSlide from './shared/InfoImageSlide';
import OnlineFinanceSlide from './shared/OnlineFinanceSlide';
import InfaqQrSlide from './shared/InfaqQrSlide';
import FinanceQrSlide from './shared/FinanceQrSlide';
import BigAnalogClock from '../Shared/BigAnalogClock';
import WelcomeMasjidSlide from '../Shared/WelcomeMasjidSlide';
import useSlideRotation from '../../../hooks/useSlideRotation';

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
    <div className="flex flex-col items-center justify-center h-full px-8 animate-fade-in w-full">
        <SlideHeader
            icon={Users}
            title="Petugas Malam Ramadhan"
            subtitle={getRamadhanSubtitle(effectiveMalamKe, effectiveTahun)}
            accentColor="amber"
        />
        <div className="w-full max-w-[95%] backdrop-blur-xl bg-black/30 border-2 border-white/10 rounded-3xl p-8 shadow-2xl">
            <div className="space-y-6">
                {[
                    { label: 'Penceramah', value: settings.petugas.penceramah[effectiveMalamKe] || '-', color: 'from-violet-500 to-violet-700', borderColor: 'border-violet-300/50' },
                    { label: 'Imam Tarawih', value: settings.petugas.imamTarawih, color: 'from-emerald-500 to-emerald-700', borderColor: 'border-emerald-300/50' },
                    { label: 'Imam Witir', value: settings.petugas.imamWitir, color: 'from-amber-500 to-amber-700', borderColor: 'border-amber-300/50' },
                ].map((item, i) => (
                    <div key={i} className={`relative overflow-hidden flex items-center justify-between p-8 bg-gradient-to-br ${item.color} rounded-3xl border-2 ${item.borderColor} shadow-xl group hover:scale-[1.01] transition-all duration-300`}>
                        <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
                        <div className="relative z-10 flex items-center gap-8 w-1/3 flex-shrink-0">
                            <div className="p-4 rounded-2xl bg-white/20">
                                <User className="w-10 h-10 text-white" />
                            </div>
                            <span className="text-4xl text-white font-black uppercase tracking-wider">{item.label}</span>
                        </div>
                        <div className="relative z-10 flex-1 text-right ml-8">
                            <span className="text-5xl xl:text-6xl font-roboto font-bold text-white drop-shadow-lg leading-tight line-clamp-2">{item.value}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    </div>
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
export const RamadhanLaporanAkhirSlide = ({ settings }: { settings: RamadhanSettings }) => {
    const { keuangan } = settings;
    let totalMasuk = 0;
    let totalKeluar = 0;

    if (keuangan.records) {
        Object.values(keuangan.records).forEach(rec => {
            totalMasuk += (rec.penerimaanPria + rec.penerimaanWanita);
            totalKeluar += rec.pengeluaran;
        });
    }

    const finalBalance = keuangan.saldoAwal + totalMasuk - totalKeluar;
    const formatRp = (val: number) => `Rp ${val.toLocaleString('id-ID')}`;

    return (
        <div className="flex flex-col items-center justify-center h-full px-8 animate-fade-in w-full">
            <SlideHeader icon={Wallet} title="Laporan Kas Akhir Ramadhan" subtitle={`${keuangan.tahun} Hijriah`} accentColor="amber" />
            <div className="w-full max-w-[95%] grid grid-cols-2 gap-8">
                <div className="bg-emerald-900/40 border border-emerald-500/40 rounded-[40px] p-12 flex flex-col items-center justify-center shadow-2xl">
                    <span className="text-3xl text-emerald-200 font-bold mb-4 uppercase">Total Pemasukan</span>
                    <span className="text-7xl font-mono font-black text-white">{formatRp(totalMasuk)}</span>
                </div>
                <div className="bg-red-900/40 border border-red-500/40 rounded-[40px] p-12 flex flex-col items-center justify-center shadow-2xl">
                    <span className="text-3xl text-red-200 font-bold mb-4 uppercase">Total Pengeluaran</span>
                    <span className="text-7xl font-mono font-black text-white">{formatRp(totalKeluar)}</span>
                </div>
                <div className="col-span-2 bg-amber-900/40 border-2 border-amber-500/50 rounded-[40px] p-12 flex items-center justify-between shadow-2xl mt-4">
                    <span className="text-5xl text-amber-100 font-black uppercase">Saldo Akhir</span>
                    <span className="text-[8rem] font-mono font-black text-amber-400 drop-shadow-lg">{formatRp(finalBalance)}</span>
                </div>
            </div>
        </div>
    );
};

// ==================== MAIN COMPONENT ====================

interface TarawihContentProps {
    countdown: number;
    formatCountdown: (seconds: number) => string;
}

const TarawihContent = ({ countdown, formatCountdown }: TarawihContentProps) => {
    const { settings, setActiveSlideType } = useAppState();
    const ramadhan = settings.ramadhan;
    const nightInfo = useEffectiveRamadhanNight(ramadhan.keuangan.malamKe);
    const effectiveMalamKe = nightInfo.malamKe;

    const slides = useMemo(() => {
        if (ramadhan.isLaporanAkhir) return [{ type: 'ramadhan_laporan_akhir', duration: 30 }];
        const allSlides = settings.slides.slides || [];
        const enabledSlides = allSlides
            .filter(s => s.enabled && s.showInRamadhan)
            .filter(s => {
                if (s.type === 'ramadhan_keuangan' && effectiveMalamKe <= 1) return false;
                if (s.type === 'ramadhan_takjil') {
                    const names = (ramadhan.takjilSchedule?.[effectiveMalamKe || 1] || []).filter(n => n.trim() !== '');
                    if (names.length === 0) return false;
                }

                // RESOLUTION FILTER
                if ((s.type === 'video' || s.type === 'image') && s.resolution) {
                    const limit = settings.slides.maxVideoResolution || '1080p';
                    if (limit !== 'unlimited') {
                        const maxH = limit === '720p' ? 720 : limit === '1080p' ? 1080 : 2160;
                        const maxW = limit === '720p' ? 1280 : limit === '1080p' ? 1920 : 3840;
                        if (s.resolution.height > maxH * 1.1 || s.resolution.width > maxW * 1.1) {
                            return false; 
                        }
                    }
                }

                return true;
            })
            .map(s => ({ ...s, duration: s.duration || 10 }));

        return enabledSlides.length > 0 ? enabledSlides : [{ type: 'ramadhan_petugas', duration: 15 }];
    }, [ramadhan, effectiveMalamKe, settings.slides.slides]);

    const { currentSlide, currentIndex } = useSlideRotation(slides as any);
    
    // Sync active slide type to global state (e.g. to suppress conflicting QR overlay)
    useEffect(() => {
        if (currentSlide) {
            setActiveSlideType((currentSlide as any).type);
        } else {
            setActiveSlideType(null);
        }
        return () => {
            setActiveSlideType(null);
        };
    }, [currentSlide, setActiveSlideType]);

    // Determine the appropriate background (CCTV or Image)
    const background = useMemo<FullscreenBackground>(() => {
        const { media } = settings;
        let fallbackImage = media.ceramahTarawihImage || '';
        if (fallbackImage) return { type: 'image', url: fallbackImage };
        return null;
    }, [settings.media]);

    const renderSlideContent = () => {
        if (!currentSlide) return null;
        switch (currentSlide.type) {
            case 'ramadhan_petugas': return <RamadhanPetugasSlide settings={ramadhan} />;
            case 'ramadhan_keuangan': return <RamadhanKeuanganSlide settings={ramadhan} />;
            case 'ramadhan_jadwal': return <RamadhanJadwalSlide settings={ramadhan} />;
            case 'ramadhan_takjil': return <RamadhanTakjilSlide settings={ramadhan} />;
            case 'ramadhan_laporan_akhir': return <RamadhanLaporanAkhirSlide settings={ramadhan} />;
            case 'online_finance': return <OnlineFinanceSlide />;
            case 'qr_infaq': return <InfaqQrSlide />;
            case 'qr_finance': return <FinanceQrSlide />;
            case 'analog_clock': return <BigAnalogClock />;
            case 'welcome': return <WelcomeMasjidSlide slide={currentSlide} />;
            default: return <InfoImageSlide slide={currentSlide} />;
        }
    };

    return (
        <FullscreenShell
            theme={RAMADHAN_THEME}
            background={background}
            countdown={countdown}
            formatCountdown={formatCountdown}
            countdownIcon={Moon}
            countdownVariant="bottom-right"
            showProgress={false}
            totalSlides={slides.length}
            currentSlideIndex={currentIndex}
        >
            <div className={`w-full h-full relative overflow-hidden flex items-center justify-center ${['image', 'video', 'text', 'live', 'online_finance', 'qr_infaq', 'qr_finance', 'analog_clock', 'welcome'].includes(currentSlide?.type || '') ? '' : 'p-4'
                }`}>
                <AnimatePresence initial={false}>
                    <motion.div
                        key={currentIndex}
                        initial={{ opacity: 0, scale: 1.02 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.99 }}
                        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute inset-0 w-full h-full flex items-center justify-center"
                    >
                        {renderSlideContent()}
                    </motion.div>
                </AnimatePresence>
            </div>
        </FullscreenShell>
    );
};

export default TarawihContent;
