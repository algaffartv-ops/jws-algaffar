/**
 * Waktu Jumat Content Component
 * Refactored to use modular FullscreenShell and shared components.
 */

import { useMemo, useEffect } from 'react';
import { useAppState } from '../../../contexts/AppStateContext';
import { User, Users, Wallet, History, ArrowUpCircle, ArrowDownCircle } from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { findEffectiveJumatKeuanganDate, findEffectivePetugasJumatDate } from '../../../contexts/appState/helpers';
import { JumatSettings } from '../../../types/appState';
import InfoImageSlide from './shared/InfoImageSlide';
import OnlineFinanceSlide from './shared/OnlineFinanceSlide';
import { useOnlineFinance } from '../../../hooks/useOnlineFinance';
import InfaqQrSlide from './shared/InfaqQrSlide';
import FinanceQrSlide from './shared/FinanceQrSlide';
import JumatQrSlide from './shared/JumatQrSlide';
import BigAnalogClock from '../Shared/BigAnalogClock';
import WelcomeMasjidSlide from '../Shared/WelcomeMasjidSlide';
import { motion, AnimatePresence } from 'framer-motion';

// Shared Shell & Logic
import FullscreenShell, { FullscreenTheme } from './shared/FullscreenShell';
import { FullscreenBackground } from './shared/BackgroundDecor';
import SlideHeader from './shared/SlideHeader';
import useSlideRotation from '../../../hooks/useSlideRotation';

// ==================== THEME ====================

export const JUMAT_THEME: FullscreenTheme = {
    gradient: 'bg-gradient-to-br from-[#062c22] via-[#0f4c3a] to-[#042f2e]',
    blurColors: ['bg-emerald-500/10', 'bg-teal-500/10', 'bg-emerald-400/5'],
    accentColor: 'emerald'
};

// ==================== SLIDE COMPONENTS ====================

/**
 * Slide 1: Petugas Jumat
 */
export const JumatPetugasSlide = ({ settings, date }: { settings: JumatSettings, date?: string }) => {
    const { petugas } = settings;
    const activeDate = date || petugas.selectedDate;
    const record = petugas.records?.[activeDate] || { khotib: petugas.khotib, imam: petugas.imam, muadzin: petugas.muadzin };

    const formatDate = (dateStr: string) => {
        try {
            return format(new Date(dateStr), 'dd MMMM yyyy', { locale: id });
        } catch (e) {
            return dateStr;
        }
    };

    return (
        <div className="flex flex-col items-center justify-center h-full px-8 animate-fade-in w-full">
            <SlideHeader
                icon={Users}
                title="Petugas Sholat Jumat"
                subtitle={`Jumat, ${formatDate(activeDate)}`}
                accentColor="emerald"
            />
            <div className="w-full max-w-[95%] backdrop-blur-xl bg-black/30 border-2 border-white/10 rounded-3xl p-8 shadow-2xl">
                <div className="space-y-6">
                    {[
                        { label: 'Khotib', value: record.khotib, color: 'from-violet-500 to-violet-700', borderColor: 'border-violet-300/50' },
                        { label: 'Imam', value: record.imam, color: 'from-emerald-500 to-emerald-700', borderColor: 'border-emerald-300/50' },
                        { label: 'Muadzin', value: record.muadzin, color: 'from-amber-500 to-amber-700', borderColor: 'border-amber-300/50' },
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
                                <span className="text-4xl xl:text-5xl font-roboto font-medium text-white drop-shadow-lg leading-tight line-clamp-2">{item.value}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};


/**
 * Slide 2: Laporan Keuangan Jumat
 */
export const JumatKeuanganSlide = ({ settings, date }: { settings: JumatSettings, date?: string }) => {
    const { settings: appSettings } = useAppState();
    const { data: onlineData, isLocal } = useOnlineFinance();
    const { keuangan } = settings;
    const activeDate = date || keuangan.selectedDate;

    const formatDate = (dateStr: string) => {
        try {
            return format(new Date(dateStr), 'dd MMMM yyyy', { locale: id });
        } catch (e) {
            return dateStr;
        }
    };

    let saldoAwal: number;
    let pemasukan: number;
    let pengeluaran: number;
    let saldoAkhir: number;
    let displaySubtitle: string;

    const isOnlineSource = keuangan.source === 'online' && appSettings.onlineFinance?.enabled;

    if (isOnlineSource && !isLocal && onlineData) {
        saldoAkhir = onlineData.balance;
        pemasukan = onlineData.income;
        pengeluaran = onlineData.expense;
        saldoAwal = saldoAkhir - pemasukan + pengeluaran;
        displaySubtitle = onlineData.lastUpdated ? `Sync Google Sheets: ${onlineData.lastUpdated}` : formatDate(activeDate);
    } else {
        // Calculate Saldo Awal for activeDate
        let runningSaldo = keuangan.saldoAwal;
        const sortedDates = Object.keys(keuangan.records || {}).sort();
        for (const dateStr of sortedDates) {
            if (dateStr >= activeDate) break;
            const rec = keuangan.records[dateStr] || { pemasukan: 0, pengeluaran: 0 };
            runningSaldo += (rec.pemasukan - rec.pengeluaran);
        }
        saldoAwal = runningSaldo;
        const currentRecord = keuangan.records[activeDate] || { pemasukan: 0, pengeluaran: 0 };
        pemasukan = currentRecord.pemasukan;
        pengeluaran = currentRecord.pengeluaran;
        saldoAkhir = saldoAwal + pemasukan - pengeluaran;
        displaySubtitle = `Jum'at, ${formatDate(activeDate)}`;
    }

    const formatRp = (val: number) => `Rp ${val.toLocaleString('id-ID')}`;
    const slideTitle = keuangan.customTitle || (isOnlineSource ? "Laporan Kas Masjid" : "Laporan Infaq Kas Jum'at");

    return (
        <div className="flex flex-col items-center justify-center h-full px-8 animate-fade-in w-full">
            <SlideHeader icon={Wallet} title={slideTitle} subtitle={displaySubtitle} accentColor="emerald" />
            <div className="w-full max-w-[95%] backdrop-blur-xl bg-black/30 border-2 border-white/10 rounded-3xl p-8 shadow-2xl">
                <div className="grid grid-cols-2 gap-4 mb-4">
                    {/* Saldo Lalu */}
                    <div className="relative overflow-hidden flex flex-col justify-center p-8 bg-gradient-to-br from-slate-600/90 to-slate-800/90 rounded-3xl border-2 border-slate-400/30 shadow-xl">
                        <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
                        <div className="relative z-10">
                            <div className="flex items-center gap-4 mb-4">
                                <History className="w-10 h-10 text-slate-200" />
                                <span className="text-3xl xl:text-4xl text-slate-200 font-black uppercase">Saldo Lalu</span>
                            </div>
                            <span className="text-6xl xl:text-7xl font-roboto font-bold text-white drop-shadow-lg">{formatRp(saldoAwal)}</span>
                        </div>
                    </div>

                    {/* Pemasukan */}
                    <div className="relative overflow-hidden flex flex-col justify-center p-8 bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-3xl border-2 border-emerald-300/50 shadow-xl shadow-emerald-500/30">
                        <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
                        <div className="relative z-10">
                            <div className="flex items-center gap-4 mb-4">
                                <ArrowUpCircle className="w-10 h-10 text-white" />
                                <span className="text-3xl xl:text-4xl text-emerald-100 font-black uppercase">Pemasukan</span>
                            </div>
                            <span className="text-6xl xl:text-7xl font-roboto font-bold text-white drop-shadow-lg">+ {formatRp(pemasukan)}</span>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    {/* Pengeluaran */}
                    <div className="relative overflow-hidden flex flex-col justify-center p-8 bg-gradient-to-br from-red-500 to-red-700 rounded-3xl border-2 border-red-300/50 shadow-xl shadow-red-500/30">
                        <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
                        <div className="relative z-10">
                            <div className="flex items-center gap-4 mb-4">
                                <ArrowDownCircle className="w-10 h-10 text-white" />
                                <span className="text-3xl xl:text-4xl text-red-100 font-black uppercase">Pengeluaran</span>
                            </div>
                            <span className="text-6xl xl:text-7xl font-roboto font-bold text-white drop-shadow-lg">- {formatRp(pengeluaran)}</span>
                        </div>
                    </div>

                    {/* Saldo Akhir */}
                    <div className="relative overflow-hidden flex flex-col justify-center p-8 bg-gradient-to-br from-amber-500 to-amber-700 rounded-3xl border-2 border-amber-300/50 shadow-xl shadow-amber-500/30">
                        <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
                        <div className="relative z-10">
                            <div className="flex items-center gap-4 mb-4">
                                <Wallet className="w-10 h-10 text-white" />
                                <span className="text-3xl xl:text-4xl text-white font-black uppercase">Saldo Akhir</span>
                            </div>
                            <span className="text-6xl xl:text-7xl font-roboto font-bold text-white drop-shadow-lg">{formatRp(saldoAkhir)}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};


// ==================== MAIN COMPONENT ====================

interface WaktuJumatContentProps {
    countdown: number;
    formatCountdown: (seconds: number) => string;
}

const WaktuJumatContent = ({ countdown, formatCountdown }: WaktuJumatContentProps) => {
    const { settings, setActiveSlideType } = useAppState();
    const jumat = settings.jumat;

    const effectiveJumatDate = useMemo(() => {
        return findEffectiveJumatKeuanganDate(jumat.keuangan.records, new Date());
    }, [jumat.keuangan.records]);

    const effectivePetugasDate = useMemo(() => {
        return findEffectivePetugasJumatDate(jumat.petugas.records, new Date());
    }, [jumat.petugas.records]);


    // Build slide sequence
    const slides = useMemo(() => {
        const allSlides = settings.slides.slides || [];
        const enabledSlides = allSlides
            .filter(s => {
                if (!s.enabled || !s.showInJumat) return false;
                if (s.type === 'jumat_keuangan') return !!effectiveJumatDate || (jumat.keuangan.source === 'online' && !!settings.onlineFinance?.enabled);
                if (s.type === 'qr_jumat') return !!effectiveJumatDate || (jumat.keuangan.source === 'online' && !!settings.onlineFinance?.enabled);
                if (s.type === 'jumat_petugas') return !!effectivePetugasDate;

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
            .map(s => ({
                ...s,
                duration: s.duration || 15
            }));

        return enabledSlides.length > 0 ? enabledSlides : [{ type: 'jumat_petugas', duration: 15 }];
    }, [settings.slides.slides]);

    // Use shared rotation hook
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
        let fallbackImage = media.khutbahJumatImage || '';
        if (fallbackImage) return { type: 'image', url: fallbackImage };
        return null;
    }, [settings.media]);

    // Render slide content
    const renderSlideContent = () => {
        if (!currentSlide) return null;

        switch (currentSlide.type) {
            case 'jumat_petugas':
                return <JumatPetugasSlide settings={jumat} date={effectivePetugasDate || undefined} />;
            case 'jumat_keuangan':
                return <JumatKeuanganSlide settings={jumat} date={effectiveJumatDate || undefined} />;
            case 'online_finance':
                return <OnlineFinanceSlide />;
            case 'qr_infaq':
                return <InfaqQrSlide />;
            case 'qr_finance':
                return <FinanceQrSlide />;
            case 'qr_jumat':
                return <JumatQrSlide date={effectiveJumatDate || undefined} />;
            case 'analog_clock':
                return <BigAnalogClock />;
            case 'welcome':
                return <WelcomeMasjidSlide slide={currentSlide} />;
            default:
                // Global slides (image, video, text, live)
                return <InfoImageSlide slide={currentSlide} />;
        }
    };

    return (
        <FullscreenShell
            theme={JUMAT_THEME}
            background={background}
            countdown={countdown}
            formatCountdown={formatCountdown}
            countdownLabel="Menuju Khutbah"
            countdownVariant="bottom-right"
            showProgress={false}
            totalSlides={slides.length}
            currentSlideIndex={currentIndex}
        >
            <div className={`w-full h-full relative overflow-hidden flex items-center justify-center ${['image', 'video', 'text', 'live', 'online_finance', 'qr_infaq', 'qr_finance', 'qr_jumat', 'analog_clock', 'welcome'].includes(currentSlide?.type || '') ? '' : 'p-4'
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

export default WaktuJumatContent;
