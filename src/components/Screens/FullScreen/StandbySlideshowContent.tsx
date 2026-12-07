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
import BigAnalogClock from '../Shared/BigAnalogClock';
import WelcomeMasjidSlide from '../Shared/WelcomeMasjidSlide';
import FullscreenGroupHudOverlay from '../Shared/FullscreenGroupHudOverlay';
import { buildGroupedSlidePlaylist, resolveActiveSlideshowGroups } from '../../../types/appState';

// Shared Shell & Logic
import FullscreenShell, { FullscreenTheme } from './shared/FullscreenShell';
import useSlideRotation from '../../../hooks/useSlideRotation';
import { motion, AnimatePresence } from 'framer-motion';

import { findEffectiveJumatKeuanganDate, findEffectivePetugasJumatDate } from '../../../contexts/appState/helpers';

import { preloadAssets } from '../../../utils/assetManager';
import { isSlideWithinResolutionLimit } from '../../../utils/slideFilter';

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
    if (type === 'qr_infaq' || type === 'qr_finance') return THEMES.jumat;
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
    onOpenQuickAccess?: () => void;
}

const StandbySlideshowContent = ({ onOpenSettings, onOpenQuickAccess }: StandbySlideshowContentProps) => {
    const { settings } = useSettings();
    const { setCurrentState, currentState, setActiveSlideType } = useRuntimeState();

    const effectiveJumatDate = useMemo(() => {
        return findEffectiveJumatKeuanganDate(settings.jumat.keuangan.records, new Date());
    }, [settings.jumat.keuangan.records]);

    const effectivePetugasDate = useMemo(() => {
        return findEffectivePetugasJumatDate(settings.jumat.petugas.records, new Date());
    }, [settings.jumat.petugas.records]);

    const activeGroups = useMemo(
        () => resolveActiveSlideshowGroups(settings.slideshowGroups, 'standby_slideshow'),
        [settings.slideshowGroups]
    );

    // 1. Expand slides per-group (handling Qurban groups & per-group HUD isolation)
    const activeSlides = useMemo(() => {
        const isEligible = (s: any) => {
            if (!s.enabled) return false;
            if (!isSlideWithinResolutionLimit(s, settings.slides.maxVideoResolution)) {
                return false;
            }
            if (s.type === 'jumat_keuangan') {
                return !!effectiveJumatDate || (settings.jumat.keuangan.source === 'online' && !!settings.onlineFinance?.enabled);
            }
            if (s.type === 'jumat_petugas') {
                return !!effectivePetugasDate;
            }
            return true;
        };

        const playlist = buildGroupedSlidePlaylist(activeGroups, settings.slides.slides || [], {
            perGroupFilter: isEligible,
            fallbackFilter: (s) => s.showInFullscreen !== false && isEligible(s),
        });

        return playlist.flatMap(({ slide: s, ownerGroup }): any[] => {
            if (s.type === 'iduladha_qurban') {
                return (settings.idulAdha.groups || []).map((group, idx) => ({
                    ...s,
                    type: 'qurban_group',
                    groupData: group,
                    groupIndex: idx,
                    duration: s.duration || 15,
                    _ownerGroup: ownerGroup,
                }));
            }
            return [{ ...s, duration: s.duration || settings.slides.defaultDuration || 10, _ownerGroup: ownerGroup }];
        });
    }, [settings.slides.slides, settings.idulAdha.groups, settings.slides.defaultDuration, settings.slides.maxVideoResolution, settings.jumat.keuangan.source, settings.onlineFinance?.enabled, effectiveJumatDate, effectivePetugasDate, activeGroups]);

    // 2. Handle Cycle Completion
    const handleCycleComplete = useCallback((totalCycles: number) => {
        if (totalCycles >= (settings.standbySlideshow.repeatCount || 1)) {
            setCurrentState('standby');
        }
    }, [settings.standbySlideshow.repeatCount, setCurrentState]);

    // 3. Logic Hook
    const { currentSlide, currentIndex } = useSlideRotation(activeSlides as any, handleCycleComplete);

    // 3.1 Sync active slide type to global state for dynamic UI (like QR code & Clock hiding)
    useEffect(() => {
        if (currentState !== 'standby_slideshow') return;
        if (currentSlide) {
            setActiveSlideType((currentSlide as any).type);
        } else {
            setActiveSlideType(null);
        }
    }, [currentSlide, currentState, setActiveSlideType]);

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
    const currentHudGroup = (currentSlide as any)?._ownerGroup ?? activeGroups[0] ?? null;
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
                group={currentHudGroup}
                activeSlideType={currentSlideType}
                onOpenSettings={onOpenSettings}
                onOpenQuickAccess={onOpenQuickAccess}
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
