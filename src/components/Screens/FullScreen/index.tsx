/**
 * FullScreen Component
 * Unified container for all fullscreen states.
 * Refactored to use modular components and generic shells.
 */

import { lazy, Suspense, useMemo } from 'react';
import { useSettings, useRuntimeStatus } from '../../../contexts/AppStateContext';
import { getPrayerLabel } from '../../../types/prayerSettings';
import Brand from '../Header/Brand';
import { usePrayerTimeData, usePrayerTimeTicker } from '../../../contexts/PrayerTimeContext';
import { differenceInSeconds, format } from 'date-fns';
import { getPrayerLabelWithFriday } from '../../../constants';
import PrayerTimesList from '../PrayerTimes/PrayerTimesList';
import SmallClock from '../Header/SmallClock';
import MasjidQr from '../../Utils/MasjidQr';
import OnlineFinanceSlide from './shared/OnlineFinanceSlide';
import FinanceQrSlide from './shared/FinanceQrSlide';
import JumatQrSlide from './shared/JumatQrSlide';
import { AnimatePresence, motion } from 'framer-motion';

// Import content components
import AdzanContent from './AdzanContent';
import DoaAdzanContent from './DoaAdzanContent';
import TartilTarhimFullscreen from './TartilTarhimFullscreen';
import IqomahContent from './IqomahContent';
import WaktuJumatContent from './WaktuJumatContent';
import SimpleStateOverlay from './shared/SimpleStateOverlay';
import StandbySlideshowContent from './StandbySlideshowContent';
// Lazy loaded heavy components
const LiveSlide = lazy(() => import('../Shared/LiveSlide'));
const TarawihContent = lazy(() => import('./TarawihContent'));
const IdulFitriContent = lazy(() => import('./IdulFitriContent'));
const IdulAdhaContent = lazy(() => import('./IdulAdhaContent'));

// Shared utility: Format countdown as MM:SS
export const formatCountdown = (seconds: number): string => {
    const totalSeconds = Math.round(Math.abs(seconds));
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

// Card Next Prayer in Bottom Right for Standby Fullscreen
const StandbyNextPrayerCard = () => {
    const { settings } = useSettings();
    const { nextPrayer, countdown, now } = usePrayerTimeTicker();
    const isJumatEnabled = settings.jumat?.enabled ?? true;

    const standbySettings = settings.standbySlideshow;
    const isEnabled = standbySettings?.showNextPrayerCard ?? true;
    const thresholdMinutes = standbySettings?.nextPrayerThresholdMinutes ?? 30;

    if (!isEnabled || !nextPrayer) return null;

    const secondsToNext = differenceInSeconds(nextPrayer.time, now);
    const thresholdSeconds = thresholdMinutes * 60;

    // Only show if approaching prayer time (0 < secondsToNext <= thresholdSeconds)
    if (secondsToNext <= 0 || secondsToNext > thresholdSeconds) {
        return null;
    }

    const prayerLabel = getPrayerLabelWithFriday(nextPrayer.name, now, isJumatEnabled);
    const prayerTimeFormatted = format(nextPrayer.time, 'HH:mm');

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-10 bottom-8 z-[100] pointer-events-none"
        >
            <div className="bg-black/85 backdrop-blur-md border-2 border-white/20 rounded-3xl px-10 py-7 shadow-2xl flex items-center gap-10 animate-border-shimmer">
                <div className="flex flex-col items-center">
                    <span className="text-[20px] font-bold uppercase tracking-[0.25em] text-white/60 leading-none mb-2">
                        Menuju
                    </span>
                    <span className="text-4xl font-black uppercase tracking-wider text-[var(--color-accent)] drop-shadow-md leading-tight">
                        {prayerLabel}
                    </span>
                    <span className="text-4xl font-semibold text-white/60 tracking-wider mt-1.5 items-center">
                        {prayerTimeFormatted}
                    </span>
                </div>

                <div className="h-20 w-[2px] bg-white/20" />

                <div className="flex flex-col items-center">
                    <span className="text-[18px] font-bold uppercase tracking-widest text-white/50 leading-none mb-2">
                        Hitung Mundur
                    </span>
                    <span className="text-6xl font-black font-mono text-white tabular-nums tracking-tight drop-shadow-lg leading-none">
                        {countdown || '--:--'}
                    </span>
                </div>
            </div>
        </motion.div>
    );
};

// States that trigger fullscreen
export const FULLSCREEN_STATES = [
    'tartil', 'tarhim',
    'adzan', 'doa_adzan', 'menunggu_iqomah', 'pelaksanaan_sholat',
    'waktu_jumat', 'khutbah', 'pelaksanaan_jumat',
    'tarawih', 'sholat_tarawih',
    'idul_fitri', 'sholat_idul_fitri', 'khutbah_idul_fitri',
    'idul_adha', 'sholat_idul_adha', 'khutbah_idul_adha',
    'info_qurban', 'standby_slideshow', 'live', 'masjid_qr', 'finance_qr', 'jumat_qr', 'online_finance'
] as const;

const FullScreen = ({ onOpenSettings }: { onOpenSettings: () => void }) => {
    const { settings } = useSettings();
    const { 
        currentState, currentPrayer, countdown, 
        activeVideoId: runtimeVideoId,
        activeSlideType
    } = useRuntimeStatus();
    const { prayerItems, nextPrayer: contextNextPrayer, dateString } = usePrayerTimeData();

    const isFullScreen = FULLSCREEN_STATES.includes(currentState as any);

    const prayerName = useMemo(() => {
        if (currentPrayer) {
            return getPrayerLabel(currentPrayer, new Date(), settings.jumat?.enabled ?? true);
        }
        if (contextNextPrayer?.name) {
            return getPrayerLabel(contextNextPrayer.name, new Date(), settings.jumat?.enabled ?? true);
        }
        return '';
    }, [currentPrayer, contextNextPrayer, dateString, settings.jumat?.enabled]);

    const contentProps = useMemo(() => ({ countdown, prayerName, formatCountdown }), [countdown, prayerName]);

    const renderContent = () => {
        switch (currentState) {
            case 'tartil':
                return <TartilTarhimFullscreen variant="tartil" />;
            case 'tarhim':
                return <TartilTarhimFullscreen variant="tarhim" />;
            case 'adzan':
                return <AdzanContent {...contentProps} prayerTime={null} />;
            case 'doa_adzan':
                return <DoaAdzanContent countdown={countdown} formatCountdown={formatCountdown} />;
            case 'menunggu_iqomah':
                const iqomahDuration = currentPrayer ? (settings.prayerSettings[currentPrayer]?.iqomahDuration || 0) * 60 : 0;
                return <IqomahContent {...contentProps} totalDuration={iqomahDuration} />;
            case 'pelaksanaan_sholat':
            case 'khutbah':
            case 'pelaksanaan_jumat':
            case 'ceramah_tarawih':
            case 'sholat_tarawih':
            case 'sholat_idul_fitri':
            case 'khutbah_idul_fitri':
            case 'sholat_idul_adha':
            case 'khutbah_idul_adha':
                return <SimpleStateOverlay {...contentProps} />;
            case 'waktu_jumat':
                return <WaktuJumatContent {...contentProps} />;
            
            case 'tarawih':
                return <TarawihContent {...contentProps} />;

            case 'idul_fitri':
                return <IdulFitriContent {...contentProps} />;
            case 'idul_adha':
            case 'info_qurban': 
                return <IdulAdhaContent {...contentProps} />;

            case 'standby_slideshow':
                return <StandbySlideshowContent />;
            case 'live':
                return (
                    <div className="relative w-full h-full">
                        <LiveSlide videoID={runtimeVideoId || settings.activeLiveVideoId || settings.liveMode.presets?.makkahId || settings.liveMode.slots[0]?.channelId || 'Cm1v4bteXbI'} />
                        <div className="absolute bottom-2 left-2 right-2 h-[20%] z-50">
                            <PrayerTimesList
                                items={prayerItems}
                                nextPrayer={contextNextPrayer}
                                layout="horizontal"
                            />
                        </div>
                    </div>
                );
            case 'masjid_qr':
                return (
                    <div className="w-full h-full flex items-center justify-center p-20 bg-black/80">
                        <MasjidQr variant="fullscreen" />
                    </div>
                );
            case 'finance_qr':
                return (
                    <div className="w-full h-full flex items-center justify-center p-20 bg-black/80">
                        <FinanceQrSlide />
                    </div>
                );
            case 'jumat_qr':
                return (
                    <div className="w-full h-full flex items-center justify-center p-8 bg-black/80">
                        <JumatQrSlide />
                    </div>
                );
            case 'online_finance':
                return <OnlineFinanceSlide />;
            default:
                return null;
        }
    };

    return (
        <AnimatePresence>
            {isFullScreen && (
                <motion.div 
                    key="fullscreen-overlay"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    className="fixed inset-0 z-[9999] bg-slate-950 overflow-hidden pointer-events-auto"
                >
                    <AnimatePresence initial={false}>
                        <motion.div
                            key={currentState}
                            initial={{ opacity: 0, scale: 1.02 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.99 }}
                            transition={{ 
                                duration: 0.8, 
                                ease: [0.22, 1, 0.36, 1] 
                            }}
                            className="absolute inset-0 overflow-hidden"
                        >
                            {/* Brand & UI elements */}
                            <motion.div
                                initial={{ y: -20, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                transition={{ delay: 0.3, duration: 0.6 }}
                                className="absolute top-4 left-4 z-20"
                            >
                                <Brand onOpenSettings={onOpenSettings} variant="fullscreen" />
                            </motion.div>

                            <Suspense fallback={
                                <div className="w-full h-full flex items-center justify-center bg-slate-950/60" />
                            }>
                                <div className="w-full h-full">
                                    {renderContent()}
                                </div>
                            </Suspense>

                            {/* Small Fullscreen Clock on top right - Hide during tartil/tarhim as they have CompactNextPrayer there */}
                            {!['tartil', 'tarhim', 'doa_adzan', 'waktu_jumat', 'khutbah', 'pelaksanaan_jumat', 'tarawih', 'ceramah_tarawih', 'sholat_tarawih', 'idul_fitri', 'sholat_idul_fitri', 'khutbah_idul_fitri', 'idul_adha', 'sholat_idul_adha', 'khutbah_idul_adha', 'info_qurban'].includes(currentState) && (
                                <motion.div
                                    initial={{ x: 20, opacity: 0 }}
                                    animate={{ x: 0, opacity: 1 }}
                                    transition={{ delay: 0.4, duration: 0.6 }}
                                >
                                    <SmallClock />
                                </motion.div>
                            )}

                            {/* QR Code Overlay - Bottom Left */}
                            {!['tartil', 'tarhim', 'masjid_qr', 'adzan', 'doa_adzan', 'menunggu_iqomah', 'pelaksanaan_sholat', 'khutbah', 'pelaksanaan_jumat', 'ceramah_tarawih', 'sholat_tarawih', 'sholat_idul_fitri', 'khutbah_idul_fitri', 'sholat_idul_adha', 'khutbah_idul_adha', 'waktu_jumat', 'live'].includes(currentState) && 
                             !['qr_infaq', 'qr_finance', 'qr_jumat', 'online_finance', 'live'].includes(activeSlideType || '') && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.8 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: 1, duration: 1.2 }}
                                    className="absolute left-10 bottom-6 z-[100]"
                                >
                                    <MasjidQr />
                                </motion.div>
                            )}

                            {/* Card Next Prayer for Standby Fullscreen - Bottom Right */}
                            {currentState === 'standby_slideshow' && <StandbyNextPrayerCard />}
                        </motion.div>
                    </AnimatePresence>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default FullScreen;
