import { useState, useEffect } from 'react';
import Brand from '../Header/Brand';
import { ArtisticClock } from '../../Utils/ArtisticClocks';
import { useSettings } from '../../../contexts/AppStateContext';

interface ScreenSaverProps {
    onOpenSettings: () => void;
}

const ScreenSaver = ({ onOpenSettings }: ScreenSaverProps) => {
    const { settings } = useSettings();
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    // Floating animation position (kept within safe margins so Card Jam never clips)
    const [position, setPosition] = useState({ x: 50, y: 50 });

    useEffect(() => {
        const moveInterval = setInterval(() => {
            setPosition({
                x: 26 + Math.random() * 48, // 26% - 74%
                y: 26 + Math.random() * 48, // 26% - 74%
            });
        }, 10000); // Move every 10 seconds
        return () => clearInterval(moveInterval);
    }, []);

    return (
        <div className="fixed inset-0 z-50 bg-black overflow-hidden">
            {/* Top Brand Area with low opacity */}
            <div className="absolute top-4 left-4 z-20 opacity-40 hover:opacity-100 transition-opacity">
                <Brand onOpenSettings={onOpenSettings} variant="fullscreen" />
            </div>

            {/* Floating Active Clock Style Card */}
            <div
                className="absolute z-10 transition-all duration-[5000ms] ease-in-out"
                style={{
                    left: `${position.x}%`,
                    top: `${position.y}%`,
                    transform: 'translate(-50%, -50%)',
                }}
            >
                <div className="flex flex-col items-center text-center opacity-90">
                    {/* Card Jam sesuai Gaya Jam yang Aktif */}
                    <ArtisticClock
                        now={currentTime}
                        style={settings.clockStyle || 'classic'}
                        variant="header"
                    />

                    {/* Date */}
                    <p className="text-2xl text-white/50 font-medium tracking-wide mt-6">
                        {currentTime.toLocaleDateString('id-ID', {
                            weekday: 'long',
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                        })}
                    </p>
                </div>
            </div>

            {/* Subtle moving gradient */}
            <div className="absolute inset-0 opacity-30 pointer-events-none">
                <div
                    className="absolute w-96 h-96 bg-gradient-radial from-blue-500/20 to-transparent rounded-full blur-3xl animate-float"
                    style={{ top: '10%', left: '10%' }}
                />
                <div
                    className="absolute w-64 h-64 bg-gradient-radial from-purple-500/20 to-transparent rounded-full blur-3xl animate-float-delayed"
                    style={{ bottom: '20%', right: '15%' }}
                />
            </div>
        </div>
    );
};

export default ScreenSaver;
