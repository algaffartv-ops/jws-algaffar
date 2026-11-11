/**
 * LiveSlide Component
 * Renders a YouTube Live Stream (Makkah/Madinah)
 */

import { extractYouTubeId } from '../../../utils/youtube';

interface LiveSlideProps {
    videoID: string;
}

const LiveSlide = ({ videoID }: LiveSlideProps) => {
    const cleanId = extractYouTubeId(videoID);
    if (!cleanId) return null;

    return (
        <div className="absolute inset-0 w-full h-full bg-black overflow-hidden animate-fade-in">
            <iframe
                src={`https://www.youtube.com/embed/${cleanId}?rel=0&autoplay=1&mute=1&controls=0&showinfo=0&modestbranding=1&iv_load_policy=3`}
                className="w-full h-full border-0 pointer-events-none"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                referrerPolicy="origin"
                title="Live Stream"
                style={{
                    width: '100%',
                    height: '100%',
                    position: 'absolute',
                    top: 0,
                    left: 0
                }}
            />
            {/* Overlay to prevent interaction */}
            <div className="absolute inset-0 bg-black/5 pointer-events-none" />
        </div>
    );
};

export default LiveSlide;
