import { SlideshowGroup } from '../../../types/appState';
import { UnifiedStateEntry } from './slideshowStateCatalog';

interface StateListSidebarProps {
    states: UnifiedStateEntry[];
    selectedId: string;
    defaultEnabledSlideCount?: number;
    findGroupsForKey: (stateKey: string) => SlideshowGroup[];
    onSelectState: (entry: UnifiedStateEntry) => void;
}

export const StateListSidebar = ({
    states,
    selectedId,
    findGroupsForKey,
    onSelectState,
}: StateListSidebarProps) => (
    <div className="lg:col-span-4 space-y-2">
        <div className="text-[11px] font-black uppercase tracking-wider text-[var(--color-text-secondary)] px-1 mb-1">
            Pilih State Slideshow
        </div>
        {states.map((st) => {
            const active = st.id === selectedId;
            const hasDual = Boolean(st.areaKey);
            const fsGrps = findGroupsForKey(st.fullscreenKey);
            const areaGrps = st.areaKey ? findGroupsForKey(st.areaKey) : [];
            const describe = (grps: SlideshowGroup[]) =>
                grps.length === 0
                    ? 'Default (Semua Group)'
                    : grps.length === 1
                      ? grps[0].name
                      : `${grps.length} Group`;
            const countSlides = (grps: SlideshowGroup[]) =>
                new Set(grps.flatMap((g) => g.slideIds)).size;

            return (
                <button
                    key={st.id}
                    type="button"
                    data-active={active ? 'true' : undefined}
                    onClick={() => onSelectState(st)}
                    className={`w-full p-3.5 rounded-2xl border text-left transition-all flex items-center justify-between gap-2 ${
                        active
                            ? 'bg-[var(--color-accent)]/15 border-[var(--color-accent)] shadow'
                            : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] hover:border-[var(--color-accent)]/50'
                    }`}
                >
                    <div className="min-w-0">
                        <div className="text-sm font-black text-[var(--color-text-primary)] truncate">
                            {st.label}
                        </div>
                        <div className="text-[11px] text-[var(--color-text-secondary)] mt-0.5 truncate">
                            {hasDual
                                ? `Area: ${describe(areaGrps)} • Fullscreen: ${describe(fsGrps)}`
                                : fsGrps.length > 0
                                  ? `Group: ${describe(fsGrps)} (${countSlides(fsGrps)} slide)`
                                  : describe(fsGrps)}
                        </div>
                    </div>
                    <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase shrink-0 ${
                            active
                                ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)]'
                                : hasDual
                                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                    : 'bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)]'
                        }`}
                    >
                        {hasDual ? '2 Penyajian' : 'Fullscreen'}
                    </span>
                </button>
            );
        })}
    </div>
);
