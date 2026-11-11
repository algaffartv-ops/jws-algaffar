import React from 'react';

export type FullscreenBackground = 
    | { type: 'image'; url: string }
    | null;

interface BackgroundDecorProps {
    background?: FullscreenBackground;
    gradient: string;
    blurColors: string[];
    showPattern?: boolean;
    opacity?: number;
}

const BackgroundDecor: React.FC<BackgroundDecorProps> = ({
    background,
    gradient,
    blurColors,
    showPattern = true,
    opacity = 0.4
}) => {
    return (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {/* 1. LAYER: Image or Gradient */}
            {background?.type === 'image' ? (
                <div className="w-full h-full relative">
                    <img 
                        src={background.url} 
                        alt="Background" 
                        className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/40" />
                </div>
            ) : (
                <div className={`absolute inset-0 ${gradient}`} />
            )}

            {/* 2. LAYER: Effects (Only if not CCTV/Image or with reduced opacity) */}
            <div className="absolute inset-0 overflow-hidden" style={{ opacity: background ? 0.2 : opacity }}>
                <div
                    className={`absolute top-[5%] left-[5%] w-[40rem] h-[40rem] rounded-full blur-[100px] animate-pulse ${blurColors[0] || 'bg-emerald-500/10'}`}
                />
                <div
                    className={`absolute bottom-[5%] right-[5%] w-[50rem] h-[50rem] rounded-full blur-[120px] animate-pulse ${blurColors[1] || 'bg-teal-600/10'}`}
                    style={{ animationDelay: '1.5s' }}
                />
                {blurColors[2] && (
                    <div
                        className={`absolute top-[50%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full blur-3xl animate-pulse ${blurColors[2]}`}
                        style={{ animationDelay: '2s' }}
                    />
                )}
            </div>

            {/* Islamic Pattern Overlay - Subtle overlay */}
            {showPattern && (
                <div
                    className="absolute inset-0 opacity-10"
                    style={{
                        backgroundImage: `radial-gradient(circle at 2px 2px, rgba(255,255,255,0.15) 1px, transparent 0)`,
                        backgroundSize: '40px 40px'
                    }}
                />
            )}

            {/* Vignette effect for better readability when background is present */}
            {background && (
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.5)_100%)]" />
            )}
        </div>
    );
};

export default BackgroundDecor;
