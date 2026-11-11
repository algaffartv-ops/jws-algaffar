/**
 * Tartil Content Component
 * Displays image with audio visualizer during tartil state
 * Premium animated effects for immersive experience
 */

import { useState, useEffect, useMemo, memo } from 'react';
import { useRuntimeState, useSettings } from '../../../../contexts/AppStateContext';
import { getPrayerAssetPath } from '../../../../utils/assetManager';
import AudioVisualizer from './AudioVisualizer';
import { usePrayerTimeData } from '../../../../contexts/PrayerTimeContext';

const PRAYER_LABELS: Record<string, string> = {
    fajr: 'Subuh',
    dhuhr: 'Dzuhur',
    asr: 'Ashar',
    maghrib: 'Maghrib',
    isha: 'Isya',
};

interface TartilContentProps {
    dimensions?: { width: number; height: number };
}

// Floating particles component
const FloatingParticles = memo(() => {
    const particles = useMemo(() => Array.from({ length: 6 }, (_, i) => ({
        id: i,
        left: `${Math.random() * 100}%`,
        duration: 6 + Math.random() * 6,
        delay: Math.random() * 5,
        size: 2 + Math.random() * 4,
    })), []);

    return (
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-10">
            {particles.map((p) => (
                <div
                    key={p.id}
                    className="absolute rounded-full bg-[var(--color-accent)] animate-particle"
                    style={{
                        left: p.left,
                        bottom: 0,
                        width: p.size,
                        height: p.size,
                        '--particle-duration': `${p.duration}s`,
                        '--particle-delay': `${p.delay}s`,
                        opacity: 0.6,
                    } as React.CSSProperties}
                />
            ))}
        </div>
    );
});



const TartilContent = ({ dimensions }: TartilContentProps) => {
    const { currentPrayer } = useRuntimeState();
    const { settings } = useSettings();
    const { dateString } = usePrayerTimeData();
    const [imageUrl, setImageUrl] = useState<string | null>(null);

    const uploadedImage = settings.media?.tartilImage;
    const isFriday = useMemo(() => new Date().getDay() === 5, [dateString]);

    useEffect(() => {
        // If custom image is set (base64 data URL from settings)
        if (uploadedImage) {
            setImageUrl(uploadedImage);
            return;
        }

        // Fallback to prayer-specific default image
        if (!currentPrayer) return;

        const loadImage = async () => {
            try {
                const path = await getPrayerAssetPath('image', 'tartil', currentPrayer);
                if (path) {
                    setImageUrl(`file://${path}`);
                }
            } catch (error) {
                console.error('Error loading tartil image:', error);
            }
        };
        loadImage();
    }, [currentPrayer, uploadedImage]);

    const renderOverlay = () => (
        <div className="absolute bottom-4 right-4 z-20">
            <div className="bg-black/60 backdrop-blur-md border border-white/10 px-10 py-6 rounded-3xl shadow-2xl flex items-center gap-10 animate-slide-up animate-border-shimmer">
                <AudioVisualizer />
                <div>
                    <p className="text-white font-black text-5xl tracking-wide font-poppins drop-shadow-lg">
                        Tartilul Qur'an
                    </p>
                    <p className="text-white/70 text-xl font-bold uppercase tracking-widest mt-1">
                        Menuju {currentPrayer ? ((isFriday && currentPrayer === 'dhuhr' && settings.jumat?.enabled !== false) ? "Jum'at" : (PRAYER_LABELS[currentPrayer] || currentPrayer)) : 'Waktu Sholat'}
                    </p>
                </div>
            </div>
        </div>
    );

    if (!imageUrl) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center animate-fade-in relative">
                <div className="text-8xl mb-4 text-[var(--color-accent)] animate-pulse animate-float">📿</div>
                <p className="text-3xl font-poppins text-white/70">Tartil</p>
                {renderOverlay()}
            </div>
        );
    }

    return (
        <div className="w-full h-full relative animate-fade-in overflow-hidden rounded-xl shadow-2xl">
            {/* Animated Image with Ken Burns Effect */}
            <div className="absolute inset-0 overflow-hidden">
                <img
                    src={imageUrl}
                    alt="tartil"
                    className="absolute inset-0 w-full h-full animate-ken-burns"
                    style={{
                        objectFit: (settings.scaleMode === 'stretch' ? 'fill' : settings.scaleMode || 'fill') as any,
                        ...(dimensions ? { width: dimensions.width, height: dimensions.height } : {})
                    }}
                />
            </div>



            {/* Floating Particles */}
            <FloatingParticles />

            {/* Animated Vignette */}
            <div className="absolute inset-0 animate-vignette-pulse pointer-events-none" />

            {/* Bottom Gradient */}
            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />

            {/* Top Subtle Gradient */}
            <div className="absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-black/30 to-transparent pointer-events-none" />

            {renderOverlay()}
        </div>
    );
};

export default TartilContent;
