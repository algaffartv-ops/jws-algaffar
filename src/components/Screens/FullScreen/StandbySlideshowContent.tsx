/**
 * StandbySlideshowContent - Alternating fullscreen slideshow
 * Refactored to use modular FullscreenShell and useSlideRotation.
 */

import { useMemo, useCallback, useEffect } from 'react';
import { useSettings, useRuntimeState } from '../../../contexts/AppStateContext';
import { Info } from 'lucide-react';
import {
    JumatPetugasSlide,
    JumatKeuanganSlide
} from './WaktuJumatContent';
import InfoImageSlide from './shared/InfoImageSlide';
import {
    RamadhanPetugasSlide,
    RamadhanKeuanganSlide,
    RamadhanTakjilSlide,
    RamadhanJadwalSlide,
    RamadhanLaporanAkhirSlide
} from './TarawihContent';
import { EidPetugasSlide, EidKeuanganSlide, EID_FITRI_THEME } from './IdulFitriContent';
import { EidAdhaPetugasSlide, QurbanGroupSlide, EID_ADHA_THEME } from './IdulAdhaContent';
import { JUMAT_THEME } from './WaktuJumatContent';
import { RAMADHAN_THEME } from './TarawihContent';
import OnlineFinanceSlide from './shared/OnlineFinanceSlide';
import InfaqQrSlide from './shared/InfaqQrSlide';
import FinanceQrSlide from './shared/FinanceQrSlide';
import JumatQrSlide from './shared/JumatQrSlide';
import BigAnalogClock from '../Shared/BigAnalogClock';
import WelcomeMasjidSlide from '../Shared/WelcomeMasjidSlide';
import FullscreenGroupHudOverlay from '../Shared/FullscreenGroupHudOverlay';
import { resolveActiveSlideshowGroup } from '../../../types/appState';

// Shared Shell & Logic
import FullscreenShell, { FullscreenTheme } from './shared/FullscreenShell';
import useSlideRotation from '../../../hooks/useSlideRotation';
import { motion, AnimatePresence } from 'framer-motion';

import { findEffectiveJumatKeuanganDate, findEffectivePetugasJumatDate } from '../../../contexts/appState/helpers';

import { preloadAssets } from '../../../utils/assetManager';

// ==================== THEMES ====================

const DEFAULT_THEME: FullscreenTheme = {
    gradient: 'bg-gradient-to-br from-slate-950 via-slate-900 to-zinc-950',
    blurColors: ['bg-indigo-900/20', 'bg-slate-800/20'],
    accentColor: 'indigo'
};

const THEMES: Record<string, FullscreenTheme> = {
    jumat: JUMAT_THEME,
    ramadhan: RAMADHAN_THEME,
    idulfitri: EID_FITRI_THEME,
    iduladha: EID_ADHA_THEME
};

const getThemeForSlide = (type: string): FullscreenTheme => {
    if (type.startsWith('jumat_')) return THEMES.jumat;
    if (type.startsWith('ramadhan_')) return THEMES.ramadhan;
    if (type.startsWith('idulfitri_')) return THEMES.idulfitri;
    if (type.startsWith('iduladha_') || type === 'qurban_group') return THEMES.iduladha;
    if (type === 'online_finance') return THEMES.jumat; // Using jumat theme for now as it's professional
    if (type === 'qr_infaq' || type === 'qr_finance' || type === 'qr_jumat') return THEMES.jumat;
    if (type === 'analog_clock' || type === 'welcome') {
        return {
            gradient: 'bg-gradient-to-b from-[#010a07] via-[#031710] to-[#010a07]',
            blurColors: [],
            accentColor: 'amber'
        };
    }
    return DEFAULT_THEME;
};

// ==================== MAIN COMPONENT ====================

interface StandbySlideshowContentProps {
    onOpenSettings?: () => void;
}

const StandbySlideshowContent = ({ onOpenSettings }: StandbySlideshowContentProps) => {
    const { settings } = useSettings();
    const { setCurrentState, setActiveSlideType } = useRuntimeState();

    const effectiveJumatDate = useMemo(() => {
        return findEffectiveJumatKeuanganDate(settings.jumat.keuangan.records, new Date());
    }, [settings.jumat.keuangan.records]);

    const effectivePetugasDate = useMemo(() => {
        return findEffectivePetugasJumatDate(settings.jumat.petugas.records, new Date());
    }, [settings.jumat.petugas.records]);

    const activeGroup = useMemo(
        () => resolveActiveSlideshowGroup(settings.slideshowGroups, 'standby_slideshow'),
        [settings.slideshowGroups]
    );

    // 1. Expand slides (handling Qurban groups & active SlideshowGroup filter)
    const activeSlides = useMemo(() => {
        const rawSlides = settings.slides.slides.filter(s => {
            // Master toggle for enabled
            if (!s.enabled) return false;

            // If a SlideshowGroup is active for standby_slideshow with selected slideIds, filter by it
            if (activeGroup && activeGroup.slideIds.length > 0 && !activeGroup.slideIds.includes(s.id)) {
                return false;
            }

            // Fullscreen check
            if (s.showInFullscreen === false) return false;

            // RESOLUTION FILTER: Only for video and image slides
            if ((s.type === 'video' || s.type === 'image') && s.resolution) {
                const limit = settings.slides.maxVideoResolution || '1080p';
                if (limit !== 'unlimited') {
                    const maxH = limit === '720p' ? 720 : limit === '1080p' ? 1080 : 2160;
                    const maxW = limit === '720p' ? 1280 : limit === '1080p' ? 1920 : 3840;
                    
                    // Simple check: if either dimension is significantly above limit, filter it out
                    // We allow a small margin (10%) for slightly non-standard ratios
                    if (s.resolution.height > maxH * 1.1 || s.resolution.width > maxW * 1.1) {
                        return false; 
                    }
                }
            }

            // SPECIAL LOGIC: Friday Finance (jumat_keuangan / qr_jumat)
            // Show if today is within the effective range of a record OR online finance source is explicitly enabled
            if (s.type === 'jumat_keuangan' || s.type === 'qr_jumat') {
                return !!effectiveJumatDate || (settings.jumat.keuangan.source === 'online' && !!settings.onlineFinance?.enabled);
            }

            // SPECIAL LOGIC: Friday Officials
            if (s.type === 'jumat_petugas') {
                return !!effectivePetugasDate;
            }

            return true;
        });

        return rawSlides.flatMap((s): any[] => {
            if (s.type === 'iduladha_qurban') {
                return (settings.idulAdha.groups || []).map((group, idx) => ({
                    ...s,
                    type: 'qurban_group',
                    groupData: group,
                    groupIndex: idx,
                    duration: s.duration || 15
                }));
            }
            return [{ ...s, duration: s.duration || settings.slides.defaultDuration || 10 }];
        });
    }, [settings.slides.slides, settings.idulAdha.groups, settings.slides.defaultDuration, settings.jumat.keuangan.selectedDate, settings.onlineFinance?.enabled, effectiveJumatDate, effectivePetugasDate, activeGroup]);

    // 2. Handle Cycle Completion
    const handleCycleComplete = useCallback((totalCycles: number) => {
        if (totalCycles >= (settings.standbySlideshow.repeatCount || 1)) {
            setCurrentState('standby');
        }
    }, [settings.standbySlideshow.repeatCount, setCurrentState]);

    // 3. Logic Hook
    const { currentSlide, currentIndex } = useSlideRotation(activeSlides as any, handleCycleComplete);

    // 3.1 Sync active slide type to global state for dynamic UI (like QR code)
    useEffect(() => {
        if (currentSlide) {
            setActiveSlideType((currentSlide as any).type);
        } else {
            setActiveSlideType(null);
        }

        // Reset when unmounting
        return () => setActiveSlideType(null);
    }, [currentSlide, setActiveSlideType]);

    // 4. Render Mapping
    const renderSlideContent = () => {
        if (!currentSlide) return null;

        switch ((currentSlide as any).type) {
            // Jumat
            case 'jumat_petugas': return <JumatPetugasSlide settings={settings.jumat} date={effectivePetugasDate || undefined} />;
            case 'jumat_keuangan': return <JumatKeuanganSlide settings={settings.jumat} date={effectiveJumatDate || undefined} />;

            // Ramadhan
            case 'ramadhan_petugas': return <RamadhanPetugasSlide settings={settings.ramadhan} />;
            case 'ramadhan_keuangan': return <RamadhanKeuanganSlide settings={settings.ramadhan} />;
            case 'ramadhan_takjil': return <RamadhanTakjilSlide settings={settings.ramadhan} />;
            case 'ramadhan_jadwal': return <RamadhanJadwalSlide settings={settings.ramadhan} />;

            // Eid
            case 'idulfitri_petugas': return <EidPetugasSlide settings={settings.idulFitri} />;

            // Note: ramadhan_laporan_akhir is used for both Tarawih and Idul Fitri
            case 'ramadhan_laporan_akhir':
                return settings.idulFitri.enabled ?
                    <EidKeuanganSlide settings={settings.idulFitri} /> :
                    <RamadhanLaporanAkhirSlide settings={settings.ramadhan} />;

            // Qurban
            case 'iduladha_petugas': return <EidAdhaPetugasSlide settings={settings.idulAdha} />;
            case 'qurban_group': return <QurbanGroupSlide group={(currentSlide as any).groupData} index={(currentSlide as any).groupIndex} />;
            case 'online_finance': return <OnlineFinanceSlide />;
            case 'qr_infaq': return <InfaqQrSlide />;
            case 'qr_finance': return <FinanceQrSlide />;
            case 'qr_jumat': return <JumatQrSlide date={effectiveJumatDate || undefined} />;
            case 'analog_clock': return <BigAnalogClock />;
            case 'welcome': return <WelcomeMasjidSlide slide={currentSlide as any} />;

            // Default (Images, Videos, Live, Text)
            default: return <InfoImageSlide slide={currentSlide as any} />;
        }
    };

    // Preload media assets for active fullscreen slides
    useEffect(() => {
        const mediaSlides = activeSlides.filter((s: any) => s.type === 'image' || s.type === 'video');
        if (mediaSlides.length > 0) {
            preloadAssets(mediaSlides.map((s: any) => ({
                type: s.type,
                category: 'slides',
                filename: s.content
            }))).catch(() => {});
        }
    }, [activeSlides]);

    if (activeSlides.length === 0) return null;

    const theme = getThemeForSlide((currentSlide as any)?.type || '');

    const currentSlideType = (currentSlide as any)?.type || '';
    const isEdgeToEdgeSlide = ['image', 'video', 'live', 'cctv', 'text', 'qurban_group', 'analog_clock', 'welcome'].includes(currentSlideType);

    return (
        <FullscreenShell
            theme={theme}
            showProgress={false}
            totalSlides={activeSlides.length}
            currentSlideIndex={currentIndex}
            countdownIcon={Info}
        >
            <FullscreenGroupHudOverlay
                group={activeGroup}
                activeSlideType={currentSlideType}
                onOpenSettings={onOpenSettings}
            >
                <div className={`w-full h-full flex items-center justify-center relative overflow-hidden ${isEdgeToEdgeSlide ? '' : 'p-4'}`}>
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
            </FullscreenGroupHudOverlay>
        </FullscreenShell>
    );
};

export default StandbySlideshowContent;
