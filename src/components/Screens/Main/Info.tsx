import { useState, useEffect, memo } from 'react';
import { BookOpen } from 'lucide-react';
import { useAppState } from '../../../contexts/AppStateContext';
import { InfoItem as SettingsInfoItem } from '../../../types/appState';

interface InfoProps {
    now: Date;
}

type InfoItem = {
    title: string;
    content: string;
    subtitle?: string; // Baris ke-3
    subtitleColor?: string; // Custom color for subtitle badge
    icon: React.ElementType;
    color: string; // Tailwind color class for text-color
};

const Info = ({ now }: InfoProps) => {
    const { settings } = useAppState();

    const [currentIndex, setCurrentIndex] = useState(0);
    const [infos, setInfos] = useState<InfoItem[]>([]);

    useEffect(() => {
        const items: InfoItem[] = [];

        // 1. Dynamic Info from Settings
        const settingsItems = settings.info?.items || [];
        settingsItems.filter((item: SettingsInfoItem) => item.enabled).forEach((item: SettingsInfoItem) => {
            items.push({
                title: item.title,
                content: item.content,
                subtitle: item.subtitle,
                subtitleColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
                icon: BookOpen,
                color: 'text-cyan-400'
            });
        });

        setInfos(items);
        if (currentIndex >= items.length) setCurrentIndex(0);

    }, [settings.info, now.getDate(), now.getMonth(), now.getFullYear()]);

    // Rotation timer
    useEffect(() => {
        if (infos.length <= 1) return;
        const interval = setInterval(() => {
            setCurrentIndex(prev => (prev + 1) % infos.length);
        }, 8000);
        return () => clearInterval(interval);
    }, [infos.length]);

    if (infos.length === 0) return null;

    const currentItem = infos[currentIndex] || infos[0];
    const Icon = currentItem.icon;

    // Helper function to scale font size based on text length
    const getFontSizeClass = (text: string) => {
        const length = text.length;
        if (length > 40) return 'text-lg md:text-xl';
        if (length > 35) return 'text-xl md:text-2xl';
        if (length > 20) return 'text-2xl md:text-3xl';
        if (length > 15) return 'text-3xl md:text-4xl';
        return 'text-4xl md:text-5xl';
    };

    return (
        <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center overflow-hidden p-4">

            {/* Row 1: Icon Box (Absolute Top Left) */}
            <div className="absolute top-4 left-4 w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center overflow-hidden shadow-inner group transition-transform duration-500 hover:scale-110 z-20">
                <div className={`absolute inset-0 opacity-20 ${currentItem.color.replace('text-', 'bg-')}`} />
                <Icon className={`w-6 h-6 ${currentItem.color} drop-shadow-md`} />
            </div>

            {/* Row 2: Header Label (Centered) */}
            <div className="w-full flex justify-center mt-6">
                <p className="text-[var(--color-text-secondary)] text-xl md:text-2xl font-black uppercase tracking-[0.25em] truncate opacity-90">
                    {currentItem.title}
                </p>
            </div>

            {/* Row 3: Main Content Title (Centered) - Auto-scaling font size */}
            <div className="w-full flex-1 flex items-center justify-center min-h-[3rem] px-2 text-center">
                <h2
                    key={`${currentIndex}-title`}
                    className={`font-black text-white leading-tight tracking-wide drop-shadow-lg animate-fade-in w-full ${getFontSizeClass(currentItem.content)}`}
                >
                    {currentItem.content}
                </h2>
            </div>

            {/* Row 4: Subtitle / Countdown Badge (Centered) */}
            <div className="mb-2">
                {currentItem.subtitle && (
                    <div className="w-full flex justify-center min-h-[1.75rem] items-center">
                        <span
                            key={`${currentIndex}-sub`}
                            className={`
                                text-base md:text-lg font-bold px-4 py-1.5 rounded-full border inline-block
                                ${currentItem.subtitleColor || 'bg-white/10 text-gray-300 border-white/10'}
                                animate-fade-in max-w-full uppercase tracking-wider shadow-md transform hover:scale-105 transition-transform
                            `}
                        >
                            {currentItem.subtitle}
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
};

export default memo(Info);
