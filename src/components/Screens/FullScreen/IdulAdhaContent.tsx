/**
 * IdulAdhaContent - Fullscreen Idul Adha Slideshow
 * Refactored to use modular FullscreenShell and useSlideRotation.
 */

import { useMemo, useEffect, useCallback } from 'react';
import { Users, Beef, Info, User } from 'lucide-react';
import { useAppState } from '../../../contexts/AppStateContext';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { IdulAdhaSettings } from '../../../types/appState';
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

export const EID_ADHA_THEME: FullscreenTheme = {
    gradient: 'bg-gradient-to-br from-[#064e3b] via-[#065f46] to-[#064e3b]',
    blurColors: ['bg-emerald-500/10', 'bg-teal-600/10'],
    accentColor: 'emerald'
};

// ==================== SLIDE COMPONENTS ====================

export const EidAdhaPetugasSlide = ({ settings }: { settings: IdulAdhaSettings }) => (
    <div className="flex flex-col items-center justify-center h-full px-8 animate-fade-in w-full">
        <SlideHeader
            icon={Users}
            title="Petugas Sholat Idul Adha"
            subtitle={`${format(new Date(settings.date), 'eeee, dd MMMM yyyy', { locale: id })} / ${settings.hijriYear} H`}
            accentColor="emerald"
        />
        <div className="w-full max-w-[95%] backdrop-blur-xl bg-black/30 border-2 border-white/10 rounded-3xl p-4 xl:p-6 shadow-2xl">
            <div className="space-y-4 xl:space-y-6">
                {[
                    { label: 'Khotib', value: settings.petugas.khotib, color: 'from-violet-500 to-violet-700', borderColor: 'border-violet-300/50' },
                    { label: 'Imam', value: settings.petugas.imam, color: 'from-emerald-500 to-emerald-700', borderColor: 'border-emerald-300/50' },
                ].map((item, i) => (
                    <div key={i} className={`relative overflow-hidden flex items-center justify-between p-4 xl:p-6 bg-gradient-to-br ${item.color} rounded-3xl border-2 ${item.borderColor} shadow-xl group hover:scale-[1.01] transition-all duration-300`}>
                        <div className="absolute top-0 right-0 w-32 h-32 xl:w-48 xl:h-48 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
                        <div className="relative z-10 flex items-center gap-4 xl:gap-6 w-1/3 flex-shrink-0">
                            <div className="p-3 xl:p-4 rounded-2xl bg-white/20">
                                <User className="w-8 h-8 xl:w-10 xl:h-10 text-white" />
                            </div>
                            <span className="text-3xl xl:text-4xl text-white font-black uppercase tracking-wider">{item.label}</span>
                        </div>
                        <div className="relative z-10 flex-1 text-right ml-4 xl:ml-6">
                            <span className="text-4xl xl:text-6xl font-roboto font-bold text-white drop-shadow-lg leading-tight line-clamp-2">{item.value}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    </div>
);

export const QurbanGroupSlide = ({ group, index }: { group: any, index: number }) => {
    const members = group.members || [];
    const useGrid = members.length > 5;

    return (
        <div className="flex flex-col items-center justify-center h-full px-8 animate-fade-in w-full">
            <SlideHeader
                icon={Beef}
                title={group.groupName || `Grup Qurban ${index + 1}`}
                subtitle={group.animalType === 'Sapi' ? 'Hewan Qurban : Sapi' : 'Hewan Qurban : Kambing'}
                accentColor="emerald"
            />
            <div className="w-full max-w-[95%] backdrop-blur-xl bg-black/30 border-2 border-white/10 rounded-3xl p-4 xl:p-6 shadow-2xl">
                <div className={`grid ${useGrid ? 'grid-cols-2' : 'grid-cols-1'} gap-2 xl:gap-3`}>
                    {members.map((member: string, i: number) => (
                        <div key={i} className="relative overflow-hidden flex items-center gap-3 xl:gap-4 p-2 xl:p-3 bg-gradient-to-r from-emerald-900/40 to-emerald-800/20 rounded-2xl border border-emerald-500/20 hover:border-emerald-400/40 hover:bg-emerald-800/30 transition-all duration-300 group">
                            <div className="absolute left-0 top-0 w-2 h-full bg-emerald-500" />
                            <div className="w-10 h-10 xl:w-16 xl:h-16 rounded-xl bg-emerald-500/20 flex flex-shrink-0 items-center justify-center border border-emerald-400/30 group-hover:scale-110 transition-transform duration-300">
                                <span className="font-black text-emerald-300 text-3xl xl:text-4xl">{i + 1}</span>
                            </div>
                            <span className="text-4xl xl:text-5xl font-bold text-white uppercase tracking-tight drop-shadow-md flex-1 text-left leading-tight line-clamp-2">{member}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};


// ==================== MAIN COMPONENT ====================

interface IdulAdhaContentProps {
    countdown: number;
    formatCountdown: (seconds: number) => string;
}

const IdulAdhaContent = ({ countdown, formatCountdown }: IdulAdhaContentProps) => {
    const { settings, forceState, currentState, setActiveSlideType } = useAppState();
    const idulAdha = settings.idulAdha;

    const slides = useMemo(() => {
        const allSlides = settings.slides.slides || [];
        const userSlides = allSlides
            .filter((s: any) => {
                if (!s.enabled || !s.showInIdulAdha) return false;
                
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
            .flatMap((s: any): any[] => {
                if (s.type === 'iduladha_qurban') {
                    return (idulAdha.groups || []).map((group, idx) => ({
                        ...s,
                        type: 'qurban_group',
                        groupData: group,
                        groupIndex: idx,
                        duration: s.duration || 15
                    }));
                }
                return [{ ...s, duration: s.duration || 10 }];
            });

        // Deduplicate core Idul Adha slides if already added by user
        const hasPetugas = userSlides.some((s: any) => s.type === 'iduladha_petugas');
        const hasQurban = userSlides.some((s: any) => s.type === 'iduladha_qurban' || s.type === 'qurban_group');

        const initialCoreSlides: any[] = [];
        if (!hasPetugas) {
            initialCoreSlides.push({ type: 'iduladha_petugas', duration: 15 });
        }
        if (!hasQurban && idulAdha.groups && idulAdha.groups.length > 0) {
            idulAdha.groups.forEach((group: any, idx: number) => {
                initialCoreSlides.push({
                    type: 'qurban_group',
                    groupData: group,
                    groupIndex: idx,
                    duration: 15
                });
            });
        }

        return [
            ...initialCoreSlides,
            ...userSlides
        ];
    }, [idulAdha.groups, settings.slides.slides, settings.slides.maxVideoResolution]);

    const handleCycleComplete = useCallback((totalCycles: number) => {
        if (settings.standbySlideshow?.repeatCount && totalCycles >= settings.standbySlideshow.repeatCount) {
            if (currentState === 'info_qurban') {
                forceState('info_qurban_standby');
            } else {
                forceState('idul_adha_standby');
            }
        }
    }, [settings.standbySlideshow?.repeatCount, currentState, forceState]);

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
        const { media } = settings;

        // Use sholat background for the slideshow
        let fallbackImage = media.sholatIdulAdhaImage || '';

        if (fallbackImage) return { type: 'image', url: fallbackImage };
        return null;
    }, [settings.media]);

    const renderSlideContent = () => {
        if (!currentSlide) return null;
        switch ((currentSlide as any).type) {
            case 'iduladha_petugas': return <EidAdhaPetugasSlide settings={idulAdha} />;
            case 'qurban_group': return <QurbanGroupSlide group={(currentSlide as any).groupData} index={(currentSlide as any).groupIndex} />;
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
            theme={EID_ADHA_THEME}
            background={background}
            countdown={countdown}
            formatCountdown={formatCountdown}
            countdownIcon={Info}
            countdownVariant="bottom-right"
            showProgress={false}
            totalSlides={slides.length}
            currentSlideIndex={currentIndex}
        >
            <div className={`w-full h-full relative overflow-hidden flex items-center justify-center ${['image', 'video', 'text', 'live', 'qurban_group', 'online_finance', 'qr_infaq', 'qr_finance', 'analog_clock', 'welcome'].includes((currentSlide as any)?.type || '') ? '' : 'p-4'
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

export default IdulAdhaContent;
