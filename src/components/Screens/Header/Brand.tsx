import { memo } from 'react';
import { Settings, MapPin } from 'lucide-react';
import { useSettings } from '../../../contexts/AppStateContext';

interface BrandProps {
    onOpenSettings: () => void;
    variant?: 'default' | 'fullscreen';
}

const Brand = ({ onOpenSettings, variant = 'default' }: BrandProps) => {
    const { settings } = useSettings();
    const { name, address, logo } = settings.brand;

    const isFullscreen = variant === 'fullscreen';
    const textColorPrimary = isFullscreen ? 'text-white' : 'text-[var(--color-text-primary)]';
    const textColorSecondary = isFullscreen ? 'text-white/70' : 'text-[var(--color-text-secondary)]';

    return (
        <div className="flex flex-col pt-2" data-brand-area="true">
            <button
                onClick={onOpenSettings}
                className="flex items-center gap-4 group focus-visible:ring-4 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--color-bg-primary)] rounded-2xl p-2 transition-all duration-300 text-left outline-none"
                aria-label="Open Settings"
            >
                <div className="flex-shrink-0 relative">
                    {logo ? (
                        <div className="w-16 h-16 md:w-20 md:h-20 relative rounded-full overflow-hidden border-2 border-[var(--color-accent)]/20 bg-white/10 p-1 shadow-lg group-hover:border-[var(--color-accent)]/50 group-focus-visible:border-[var(--color-accent)] transition-all duration-300">
                            <img
                                src={logo}
                                alt="Logo"
                                className="w-full h-full object-cover rounded-full drop-shadow-md group-hover:scale-110 group-focus-visible:scale-110 transition-transform duration-500"
                            />
                            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity bg-black/40 backdrop-blur-[2px]">
                                <Settings className="w-6 h-6 text-white drop-shadow-md animate-spin-slow" />
                            </div>
                        </div>
                    ) : (
                        <div className="w-14 h-14 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center group-hover:bg-[var(--color-accent)] group-focus-visible:bg-[var(--color-accent)] group-hover:text-[var(--color-accent-content)] group-focus-visible:text-[var(--color-accent-content)] transition-all shadow-lg">
                            <Settings className="w-7 h-7" />
                        </div>
                    )}
                </div>

                <div className="flex flex-col justify-center min-w-0">
                    <h1 className={`text-fluid-3xl md:text-fluid-4xl font-bold ${textColorPrimary} leading-tight drop-shadow-sm group-hover:text-[var(--color-accent)] transition-colors duration-300 break-words`}>
                        {name}
                    </h1>
                    {address && (
                        <div className={`flex items-center gap-2 ${textColorSecondary} mt-1`}>
                            <MapPin className="w-fluid-base h-fluid-base flex-shrink-0 opacity-70" />
                            <span className="text-fluid-xl md:text-fluid-2xl opacity-90 break-words">{address}</span>
                        </div>
                    )}
                </div>
            </button>
        </div>
    );
};

export default memo(Brand);
