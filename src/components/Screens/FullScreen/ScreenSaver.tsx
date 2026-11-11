import { useState, useEffect } from 'react';
import Brand from '../Header/Brand';

interface ScreenSaverProps {
    onOpenSettings: () => void;
}

const ScreenSaver = ({ onOpenSettings }: ScreenSaverProps) => {
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    // Format time
    const timeString = currentTime.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
    });

    // Floating animation position
    const [position, setPosition] = useState({ x: 50, y: 50 });

    useEffect(() => {
        const moveInterval = setInterval(() => {
            setPosition({
                x: 20 + Math.random() * 60, // 20% - 80%
                y: 20 + Math.random() * 60,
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

            {/* Floating clock */}
            <div
                className="absolute transition-all duration-[5000ms] ease-in-out"
                style={{
                    left: `${position.x}%`,
                    top: `${position.y}%`,
                    transform: 'translate(-50%, -50%)',
                }}
            >
                <div className="text-center">
                    {/* Time */}
                    <p className="text-8xl md:text-9xl font-mono font-bold text-white/80">
                        {timeString}
                    </p>

                    {/* Date */}
                    <p className="text-2xl text-white/40 mt-4">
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
            <div className="absolute inset-0 opacity-30">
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
