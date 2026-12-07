/**
 * IdulFitriContent - Fullscreen Idul Fitri Slideshow
 * Uses shared OfficerListSlide, RamadhanSummarySlide, and FullscreenSlideshowPlayer.
 */

import { useMemo, useCallback } from 'react';
import { Star } from 'lucide-react';
import { useAppState } from '../../../contexts/AppStateContext';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { IdulFitriSettings, buildGroupedSlidePlaylist, resolveFullscreenHudGroups } from '../../../types/appState';
import { isSlideWithinResolutionLimit } from '../../../utils/slideFilter';
import InfoImageSlide from './shared/InfoImageSlide';
import OnlineFinanceSlide from './shared/OnlineFinanceSlide';
import InfaqQrSlide from './shared/InfaqQrSlide';
import FinanceQrSlide from './shared/FinanceQrSlide';
import BigAnalogClock from '../Shared/BigAnalogClock';
import WelcomeMasjidSlide from '../Shared/WelcomeMasjidSlide';
import { FullscreenTheme } from './shared/FullscreenShell';
import { FullscreenBackground } from './shared/BackgroundDecor';
import FullscreenSlideshowPlayer from './shared/FullscreenSlideshowPlayer';
import OfficerListSlide from './shared/OfficerListSlide';
import RamadhanSummarySlide from './shared/RamadhanSummarySlide';

export const EID_FITRI_THEME: FullscreenTheme = {
    gradient: 'bg-gradient-to-br from-[#1e1b4b] via-[#312e81] to-[#1e1b4b]',
    blurColors: ['bg-indigo-500/20', 'bg-blue-600/10'],
    accentColor: 'indigo',
};

export const EidPetugasSlide = ({ settings }: { settings: IdulFitriSettings }) => (
    <OfficerListSlide
        title="Petugas Sholat Idul Fitri"
        subtitle={`${format(new Date(settings.date), 'eeee, dd MMMM yyyy', { locale: id })} / ${settings.hijriYear} H`}
        accentColor="indigo"
        valueClassName="text-5xl xl:text-6xl font-roboto font-bold"
        officers={[
            { label: 'Khotib', value: settings.petugas.khotib, color: 'from-violet-500 to-violet-700', borderColor: 'border-violet-300/50' },
            { label: 'Imam', value: settings.petugas.imam, color: 'from-indigo-500 to-indigo-700', borderColor: 'border-indigo-300/50' },
        ]}
    />
);

export const EidKeuanganSlide = ({ settings: _settings }: { settings: IdulFitriSettings }) => {
    const { settings: allSettings } = useAppState();
    return <RamadhanSummarySlide ramadhan={allSettings.ramadhan} accentTheme="indigo" />;
};

interface IdulFitriContentProps {
    countdown: number;
    formatCountdown: (seconds: number) => string;
    onOpenSettings?: () => void;
    onOpenQuickAccess?: () => void;
}

const IdulFitriContent = ({
    countdown,
    formatCountdown,
    onOpenSettings,
    onOpenQuickAccess,
}: IdulFitriContentProps) => {
    const { settings: allSettings, forceState } = useAppState();
    const idulFitri = allSettings.idulFitri;

    const hudGroups = useMemo(
        () => resolveFullscreenHudGroups(allSettings.slideshowGroups, 'idul_fitri'),
        [allSettings.slideshowGroups]
    );
    const hudGroup = hudGroups[0] ?? null;

    const slides = useMemo(() => {
        const slidesList = allSettings.slides.slides || [];
        const hasConfiguredGroupSlides = hudGroups.some((g) => g.slideIds.length > 0);
        const isEligible = (s: any) =>
            Boolean(s.enabled) && isSlideWithinResolutionLimit(s, allSettings.slides.maxVideoResolution);

        const playlist = buildGroupedSlidePlaylist(hudGroups, slidesList, {
            perGroupFilter: isEligible,
            fallbackFilter: (s) => Boolean(s.showInIdulFitri) && isEligible(s),
        });
        const userSlides = playlist.map(({ slide, ownerGroup }) => ({
            ...slide,
            duration: slide.duration || 10,
            _ownerGroup: ownerGroup,
        }));

        if (hasConfiguredGroupSlides && userSlides.length > 0) {
            return userSlides;
        }

        const hasPetugas = userSlides.some((s: any) => s.type === 'idulfitri_petugas');
        const hasKeuangan = userSlides.some((s: any) => s.type === 'ramadhan_laporan_akhir');

        const initialCoreSlides: any[] = [];
        if (!hasPetugas) initialCoreSlides.push({ type: 'idulfitri_petugas', duration: 15, _ownerGroup: hudGroup });
        if (!hasKeuangan) initialCoreSlides.push({ type: 'ramadhan_laporan_akhir', duration: 20, _ownerGroup: hudGroup });

        return [...initialCoreSlides, ...userSlides];
    }, [allSettings.slides.slides, allSettings.slides.maxVideoResolution, hudGroups, hudGroup]);

    const handleCycleComplete = useCallback(
        (totalCycles: number) => {
            if (allSettings.standbySlideshow?.repeatCount && totalCycles >= allSettings.standbySlideshow.repeatCount) {
                forceState('idul_fitri_standby');
            }
        },
        [allSettings.standbySlideshow?.repeatCount, forceState]
    );

    const background = useMemo<FullscreenBackground>(() => {
        const fallbackImage = allSettings.media.sholatIdulFitriImage || '';
        return fallbackImage ? { type: 'image', url: fallbackImage } : null;
    }, [allSettings.media]);

    return (
        <FullscreenSlideshowPlayer
            slides={slides}
            theme={EID_FITRI_THEME}
            background={background}
            countdown={countdown}
            formatCountdown={formatCountdown}
            countdownLabel="Idul Fitri"
            countdownIcon={Star}
            countdownVariant="bottom-right"
            hudGroup={hudGroup}
            onOpenSettings={onOpenSettings}
            onOpenQuickAccess={onOpenQuickAccess}
            onCycleComplete={handleCycleComplete}
            renderSlide={(slide: any) => {
                switch (slide.type) {
                    case 'idulfitri_petugas':
                        return <EidPetugasSlide settings={idulFitri} />;
                    case 'ramadhan_laporan_akhir':
                        return <EidKeuanganSlide settings={idulFitri} />;
                    case 'online_finance':
                        return <OnlineFinanceSlide />;
                    case 'qr_infaq':
                        return <InfaqQrSlide />;
                    case 'qr_finance':
                        return <FinanceQrSlide />;
                    case 'analog_clock':
                        return <BigAnalogClock />;
                    case 'welcome':
                        return <WelcomeMasjidSlide slide={slide} />;
                    default:
                        return <InfoImageSlide slide={slide} />;
                }
            }}
        />
    );
};

export default IdulFitriContent;
