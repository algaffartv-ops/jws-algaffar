import React, { memo, useMemo } from 'react';

export interface FloatingParticlesProps {
    color?: string;
    count?: number;
}

/**
 * Shared GPU-friendly floating ambient particles used across fullscreen states.
 */
export const FloatingParticles: React.FC<FloatingParticlesProps> = memo(
    ({ color = 'rgba(255, 255, 255, 0.45)', count = 16 }) => {
        const particles = useMemo(
            () =>
                Array.from({ length: count }, (_, i) => ({
                    id: i,
                    left: `${(i * 17 + 7) % 94 + 3}%`,
                    size: (i % 4) + 2,
                    duration: `${(i % 5) * 1.4 + 7}s`,
                    delay: `${(i % 6) * 1.1}s`,
                })),
            [count]
        );

        return (
            <div className="absolute inset-0 overflow-hidden pointer-events-none z-10">
                {particles.map((p) => (
                    <div
                        key={p.id}
                        className="absolute bottom-0 rounded-full animate-particle"
                        style={{
                            left: p.left,
                            width: p.size,
                            height: p.size,
                            backgroundColor: color,
                            boxShadow: `0 0 ${p.size * 2.5}px ${color}`,
                            ['--particle-duration' as any]: p.duration,
                            ['--particle-delay' as any]: p.delay,
                        }}
                    />
                ))}
            </div>
        );
    }
);

FloatingParticles.displayName = 'FloatingParticles';

export interface GlowingOrbProps {
    color?: string;
    size?: number;
    position?: string;
}

export const GlowingOrb: React.FC<GlowingOrbProps> = memo(
    ({ color = 'rgba(251, 191, 36, 0.25)', size = 320, position = 'top-1/4 left-1/4' }) => (
        <div
            className={`absolute ${position} rounded-full pointer-events-none blur-3xl animate-pulse-glow`}
            style={{
                width: size,
                height: size,
                background: `radial-gradient(circle, ${color} 0%, transparent 70%)`,
            }}
        />
    )
);

GlowingOrb.displayName = 'GlowingOrb';
