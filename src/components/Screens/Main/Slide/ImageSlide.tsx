/**
 * Image Slide Component
 */

import { useResolvedAssetUrl } from '../../../../hooks/useResolvedAssetUrl';
import { useSettings } from '../../../../contexts/AppStateContext';

interface ImageSlideProps {
    src: string;
    dimensions?: { width: number; height: number };
}

const ImageSlide = ({ src, dimensions }: ImageSlideProps) => {
    const { url, handleError } = useResolvedAssetUrl('image', 'slides', src);

    const { settings } = useSettings();
    const scaleMode = settings.scaleMode === 'stretch' ? 'fill' : settings.scaleMode || 'cover';

    if (!url) return <div className="w-full h-full bg-slate-950/80" />;

    return (
        <div className="w-full h-full relative overflow-hidden rounded-xl shadow-2xl bg-slate-950 flex items-center justify-center">
            {/* Ambient blurred backdrop for soft contrast */}
            <img
                src={url}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-40 scale-110 pointer-events-none"
            />
            <img
                src={url}
                alt="Slide"
                onError={handleError}
                className="relative z-10 w-full h-full"
                style={{
                    objectFit: scaleMode as any,
                    ...(dimensions ? { width: dimensions.width, height: dimensions.height } : {})
                }}
            />
        </div>
    );
};

export default ImageSlide;
