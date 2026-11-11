/**
 * IdulFitriContent - Fullscreen Idul Fitri Slideshow
 * Refactored to use modular FullscreenShell and shared components.
 */

import { useMemo, useEffect, useCallback } from 'react';
import { Users, Wallet, Star, User } from 'lucide-react';
import { useAppState } from '../../../contexts/AppStateContext';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { IdulFitriSettings } from '../../../types/appState';
import InfoImageSlide from './shared/InfoImageSlide';
import OnlineFinanceSlide from './shared/OnlineFinanceSlide';
import InfaqQrSlide from './shared/InfaqQrSlide';
import FinanceQrSlide from './shared/FinanceQrSlide';
import BigAnalogClock from '../Shared/BigAnalogClock';
import WelcomeMasjidSlide from '../Shared/WelcomeMasjidSlide';
import { motion, AnimatePresence } from 'framer-motion';

// Shared Shell & Logic
import FullscreenShell, { FullscreenTheme } from './shared/FullscreenShell';
import { FullscreenBackground } from './shared/BackgroundDecor';
import SlideHeader from './shared/SlideHeader';
import useSlideRotation from '../../../hooks/useSlideRotation';

// ==================== THEME ====================

export const EID_FITRI_THEME: FullscreenTheme = {
    gradient: 'bg-gradient-to-br from-[#1e1b4b] via-[#312e81] to-[#1e1b4b]',
    blurColors: ['bg-indigo-500/20', 'bg-blue-600/10'],
    accentColor: 'indigo'
};

// ==================== SLIDE COMPONENTS ====================

export const EidPetugasSlide = ({ settings }: { settings: IdulFitriSettings }) => (
    <div className="flex flex-col items-center justify-center h-full px-8 animate-fade-in w-full">
        <SlideHeader
            icon={Users}
            title="Petugas Sholat Idul Fitri"
            subtitle={`${format(new Date(settings.date), 'eeee, dd MMMM yyyy', { locale: id })} / ${settings.hijriYear} H`}
            accentColor="indigo"
        />
        <div className="w-full max-w-[95%] backdrop-blur-xl bg-black/30 border-2 border-white/10 rounded-3xl p-8 shadow-2xl">
            <div className="space-y-6">
                {[
                    { label: 'Khotib', value: settings.petugas.khotib, color: 'from-violet-500 to-violet-700', borderColor: 'border-violet-300/50' },
                    { label: 'Imam', value: settings.petugas.imam, color: 'from-indigo-500 to-indigo-700', borderColor: 'border-indigo-300/50' },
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

export const EidKeuanganSlide = ({ settings }: { settings: IdulFitriSettings }) => {
    // Note: Use global settings for Ramadhan finance context
    const { settings: allSettings } = useAppState();
    const ramadhan = allSettings.ramadhan;

    let totalMasuk = 0;
    let totalKeluar = 0;
    if (ramadhan.keuangan.records) {
        Object.values(ramadhan.keuangan.records).forEach(rec => {
            totalMasuk += (rec.penerimaanPria + rec.penerimaanWanita);
            totalKeluar += rec.pengeluaran;
        });
    }
    const finalBalance = ramadhan.keuangan.saldoAwal + totalMasuk - totalKeluar;
    const formatRp = (val: number) => `Rp ${val.toLocaleString('id-ID')}`;

    console.log('EidKeuanganSlide using settings:', settings); // Just to use the prop if needed

    return (
        <div className="flex flex-col items-center justify-center h-full px-8 animate-fade-in w-full">
            <SlideHeader icon={Wallet} title="Laporan Akhir Ramadhan" subtitle={`${ramadhan.keuangan.tahun || ''} Hijriah`} accentColor="indigo" />
            <div className="w-full max-w-[95%] grid grid-cols-2 gap-8">
                <div className="bg-indigo-900/40 border border-indigo-500/40 rounded-[40px] p-12 flex flex-col items-center justify-center shadow-2xl">
                    <span className="text-3xl text-indigo-200 font-bold mb-4 uppercase">Total Pemasukan</span>
                    <span className="text-7xl font-mono font-black text-white">{formatRp(totalMasuk)}</span>
                </div>
                <div className="bg-red-900/40 border border-red-500/40 rounded-[40px] p-12 flex flex-col items-center justify-center shadow-2xl">
                    <span className="text-3xl text-red-200 font-bold mb-4 uppercase">Total Pengeluaran</span>
                    <span className="text-7xl font-mono font-black text-white">{formatRp(totalKeluar)}</span>
                </div>
                <div className="col-span-2 bg-indigo-500/20 border-2 border-indigo-400/50 rounded-[40px] p-12 flex items-center justify-between shadow-2xl mt-4">
                    <span className="text-5xl text-indigo-100 font-black uppercase">Saldo Akhir</span>
                    <span className="text-[8rem] font-mono font-black text-white drop-shadow-lg">{formatRp(finalBalance)}</span>
                </div>
            </div>
        </div>
    );
};

// ==================== MAIN COMPONENT ====================

interface IdulFitriContentProps {
    countdown: number;
    formatCountdown: (seconds: number) => string;
}

const IdulFitriContent = ({ countdown, formatCountdown }: IdulFitriContentProps) => {
    const { settings: allSettings, forceState, setActiveSlideType } = useAppState();
    const idulFitri = allSettings.idulFitri;

    const slides = useMemo(() => {
        const slidesList = allSettings.slides.slides || [];
        const userSlides = slidesList
            .filter((s: any) => {
                if (!s.enabled || !s.showInIdulFitri) return false;
                
                // RESOLUTION FILTER
                if ((s.type === 'video' || s.type === 'image') && s.resolution) {
                    const limit = allSettings.slides.maxVideoResolution || '1080p';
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
            .map((s: any) => ({ ...s, duration: s.duration || 10 }));

        // Deduplicate core Eid slides if already added by user
        const hasPetugas = userSlides.some((s: any) => s.type === 'idulfitri_petugas');
        const hasKeuangan = userSlides.some((s: any) => s.type === 'ramadhan_laporan_akhir');

        const initialCoreSlides = [];
        if (!hasPetugas) initialCoreSlides.push({ type: 'idulfitri_petugas', duration: 15 });
        if (!hasKeuangan) initialCoreSlides.push({ type: 'ramadhan_laporan_akhir', duration: 20 });

        return [
            ...initialCoreSlides,
            ...userSlides
        ];
    }, [allSettings.slides.slides]);

    const handleCycleComplete = useCallback((totalCycles: number) => {
        if (allSettings.standbySlideshow?.repeatCount && totalCycles >= allSettings.standbySlideshow.repeatCount) {
            forceState('idul_fitri_standby');
        }
    }, [allSettings.standbySlideshow?.repeatCount, forceState]);

    const { currentSlide, currentIndex } = useSlideRotation(slides as any, handleCycleComplete);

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
        const { media } = allSettings;

        // Use sholat background for the slideshow
        let fallbackImage = media.sholatIdulFitriImage || '';

        if (fallbackImage) return { type: 'image', url: fallbackImage };
        return null;
    }, [allSettings.media]);

    const renderSlideContent = () => {
        if (!currentSlide) return null;
        switch ((currentSlide as any).type) {
            case 'idulfitri_petugas': return <EidPetugasSlide settings={idulFitri} />;
            case 'ramadhan_laporan_akhir': return <EidKeuanganSlide settings={idulFitri} />;
            case 'online_finance': return <OnlineFinanceSlide />;
            case 'qr_infaq': return <InfaqQrSlide />;
            case 'qr_finance': return <FinanceQrSlide />;
            case 'analog_clock': return <BigAnalogClock />;
            case 'welcome': return <WelcomeMasjidSlide slide={currentSlide as any} />;
            default: return <InfoImageSlide slide={currentSlide as any} />;
        }
    };

    return (
        <FullscreenShell
            theme={EID_FITRI_THEME}
            background={background}
            countdown={countdown}
            formatCountdown={formatCountdown}
            countdownIcon={Star}
            countdownVariant="bottom-right"
            showProgress={false}
            totalSlides={slides.length}
            currentSlideIndex={currentIndex}
        >
            <div className={`w-full h-full relative overflow-hidden flex items-center justify-center ${['image', 'video', 'text', 'live', 'online_finance', 'qr_infaq', 'qr_finance', 'analog_clock', 'welcome'].includes((currentSlide as any)?.type || '') ? '' : 'p-4'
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

export default IdulFitriContent;
