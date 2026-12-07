/**
 * IdulAdhaContent - Fullscreen Idul Adha Slideshow
 * Uses shared OfficerListSlide, slideFilter, and FullscreenSlideshowPlayer.
 */

import { useMemo, useCallback } from 'react';
import { Beef, Info } from 'lucide-react';
import { useAppState } from '../../../contexts/AppStateContext';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { IdulAdhaSettings, buildGroupedSlidePlaylist, resolveFullscreenHudGroups } from '../../../types/appState';
import { isSlideWithinResolutionLimit } from '../../../utils/slideFilter';
import InfoImageSlide from './shared/InfoImageSlide';
import OnlineFinanceSlide from './shared/OnlineFinanceSlide';
import InfaqQrSlide from './shared/InfaqQrSlide';
import FinanceQrSlide from './shared/FinanceQrSlide';
import BigAnalogClock from '../Shared/BigAnalogClock';
import WelcomeMasjidSlide from '../Shared/WelcomeMasjidSlide';
import { FullscreenTheme } from './shared/FullscreenShell';
import { FullscreenBackground } from './shared/BackgroundDecor';
import SlideHeader from './shared/SlideHeader';
import FullscreenSlideshowPlayer from './shared/FullscreenSlideshowPlayer';
import OfficerListSlide from './shared/OfficerListSlide';

export const EID_ADHA_THEME: FullscreenTheme = {
    gradient: 'bg-gradient-to-br from-[#064e3b] via-[#065f46] to-[#064e3b]',
    blurColors: ['bg-emerald-500/10', 'bg-teal-600/10'],
    accentColor: 'emerald',
};

export const EidAdhaPetugasSlide = ({ settings }: { settings: IdulAdhaSettings }) => (
    <OfficerListSlide
        title="Petugas Sholat Idul Adha"
        subtitle={`${format(new Date(settings.date), 'eeee, dd MMMM yyyy', { locale: id })} / ${settings.hijriYear} H`}
        accentColor="emerald"
        valueClassName="text-4xl xl:text-6xl font-roboto font-bold"
        officers={[
            { label: 'Khotib', value: settings.petugas.khotib, color: 'from-violet-500 to-violet-700', borderColor: 'border-violet-300/50' },
            { label: 'Imam', value: settings.petugas.imam, color: 'from-emerald-500 to-emerald-700', borderColor: 'border-emerald-300/50' },
        ]}
    />
);

export const QurbanGroupSlide = ({ group, index }: { group: any; index: number }) => {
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
                        <div
                            key={i}
                            className="relative overflow-hidden flex items-center gap-3 xl:gap-4 p-2 xl:p-3 bg-gradient-to-r from-emerald-900/40 to-emerald-800/20 rounded-2xl border border-emerald-500/20 hover:border-emerald-400/40 hover:bg-emerald-800/30 transition-all duration-300 group"
                        >
                            <div className="absolute left-0 top-0 w-2 h-full bg-emerald-500" />
                            <div className="w-10 h-10 xl:w-16 xl:h-16 rounded-xl bg-emerald-500/20 flex flex-shrink-0 items-center justify-center border border-emerald-400/30 group-hover:scale-110 transition-transform duration-300">
                                <span className="font-black text-emerald-300 text-3xl xl:text-4xl">{i + 1}</span>
                            </div>
                            <span className="text-4xl xl:text-5xl font-bold text-white uppercase tracking-tight drop-shadow-md flex-1 text-left leading-tight line-clamp-2">
                                {member}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

interface IdulAdhaContentProps {
    countdown: number;
    formatCountdown: (seconds: number) => string;
    onOpenSettings?: () => void;
    onOpenQuickAccess?: () => void;
}

const IdulAdhaContent = ({
    countdown,
    formatCountdown,
    onOpenSettings,
    onOpenQuickAccess,
}: IdulAdhaContentProps) => {
    const { settings, forceState, currentState } = useAppState();
    const idulAdha = settings.idulAdha;

    const hudGroups = useMemo(
        () => resolveFullscreenHudGroups(settings.slideshowGroups, currentState === 'info_qurban' ? 'info_qurban' : 'idul_adha'),
        [settings.slideshowGroups, currentState]
    );
    const hudGroup = hudGroups[0] ?? null;

    const slides = useMemo(() => {
        const allSlides = settings.slides.slides || [];
        const hasConfiguredGroupSlides = hudGroups.some((g) => g.slideIds.length > 0);
        const isEligible = (s: any) =>
            Boolean(s.enabled) && isSlideWithinResolutionLimit(s, settings.slides.maxVideoResolution);

        const playlist = buildGroupedSlidePlaylist(hudGroups, allSlides, {
            perGroupFilter: isEligible,
            fallbackFilter: (s) => Boolean(s.showInIdulAdha) && isEligible(s),
        });
        const userSlides = playlist.flatMap(({ slide: s, ownerGroup }): any[] => {
            if (s.type === 'iduladha_qurban') {
                return (idulAdha.groups || []).map((group, idx) => ({
                    ...s,
                    type: 'qurban_group',
                    groupData: group,
                    groupIndex: idx,
                    duration: s.duration || 15,
                    _ownerGroup: ownerGroup,
                }));
            }
            return [{ ...s, duration: s.duration || 10, _ownerGroup: ownerGroup }];
        });

        if (hasConfiguredGroupSlides && userSlides.length > 0) {
            return userSlides;
        }

        const hasPetugas = userSlides.some((s: any) => s.type === 'iduladha_petugas');
        const hasQurban = userSlides.some((s: any) => s.type === 'iduladha_qurban' || s.type === 'qurban_group');

        const initialCoreSlides: any[] = [];
        if (!hasPetugas) {
            initialCoreSlides.push({ type: 'iduladha_petugas', duration: 15, _ownerGroup: hudGroup });
        }
        if (!hasQurban && idulAdha.groups && idulAdha.groups.length > 0) {
            idulAdha.groups.forEach((group: any, idx: number) => {
                initialCoreSlides.push({
                    type: 'qurban_group',
                    groupData: group,
                    groupIndex: idx,
                    duration: 15,
                    _ownerGroup: hudGroup,
                });
            });
        }

        return [...initialCoreSlides, ...userSlides];
    }, [idulAdha.groups, settings.slides.slides, settings.slides.maxVideoResolution, hudGroups, hudGroup]);

    const handleCycleComplete = useCallback(
        (totalCycles: number) => {
            if (currentState === 'idul_adha' && settings.standbySlideshow?.repeatCount && totalCycles >= settings.standbySlideshow.repeatCount) {
                forceState('idul_adha_standby');
            }
        },
        [settings.standbySlideshow?.repeatCount, currentState, forceState]
    );

    const background = useMemo<FullscreenBackground>(() => {
        const fallbackImage = settings.media.sholatIdulAdhaImage || '';
        return fallbackImage ? { type: 'image', url: fallbackImage } : null;
    }, [settings.media]);

    return (
        <FullscreenSlideshowPlayer
            slides={slides}
            theme={EID_ADHA_THEME}
            background={background}
            countdown={countdown}
            formatCountdown={formatCountdown}
            countdownLabel={currentState === 'info_qurban' ? 'Info Qurban' : 'Idul Adha'}
            countdownIcon={Info}
            countdownVariant="bottom-right"
            hudGroup={hudGroup}
            onOpenSettings={onOpenSettings}
            onOpenQuickAccess={onOpenQuickAccess}
            onCycleComplete={handleCycleComplete}
            edgeToEdgeTypes={[
                'image',
                'video',
                'text',
                'live',
                'qurban_group',
                'online_finance',
                'qr_infaq',
                'qr_finance',
                'analog_clock',
                'welcome',
            ]}
            renderSlide={(slide: any) => {
                switch (slide.type) {
                    case 'iduladha_petugas':
                        return <EidAdhaPetugasSlide settings={idulAdha} />;
                    case 'qurban_group':
                        return <QurbanGroupSlide group={slide.groupData} index={slide.groupIndex} />;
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

export default IdulAdhaContent;
