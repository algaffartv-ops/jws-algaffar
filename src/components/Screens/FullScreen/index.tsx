/**
 * FullScreen Component
 * Unified container for all fullscreen states.
 * Refactored to use modular components and generic shells.
 */

import { lazy, Suspense, useMemo } from 'react';
import { useSettings, useRuntimeStatus } from '../../../contexts/AppStateContext';
import { getPrayerLabel } from '../../../types/prayerSettings';
import Brand from '../Header/Brand';
import { usePrayerTimeData } from '../../../contexts/PrayerTimeContext';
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
                        </motion.div>
                    </AnimatePresence>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default FullScreen;
