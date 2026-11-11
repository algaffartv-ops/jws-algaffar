import { useState, useEffect, ReactNode } from 'react';

// Standard Full HD Resolution
const REFERENCE_WIDTH = 1920;
const REFERENCE_HEIGHT = 1080;

interface ResponsiveScalerProps {
    children: ReactNode;
    mode?: 'contain' | 'stretch' | 'cover';
}

const calculateLayout = (mode: 'contain' | 'stretch' | 'cover') => {
    if (typeof window === 'undefined') {
        return { scale: { x: 1, y: 1 }, position: { left: 0, top: 0 } };
    }
    const windowWidth = window.innerWidth || REFERENCE_WIDTH;
    const windowHeight = window.innerHeight || REFERENCE_HEIGHT;

    const scaleX = windowWidth / REFERENCE_WIDTH;
    const scaleY = windowHeight / REFERENCE_HEIGHT;

    if (mode === 'stretch') {
        return {
            scale: { x: scaleX, y: scaleY },
            position: { left: 0, top: 0 }
        };
    } else if (mode === 'contain') {
        const minScale = Math.min(scaleX, scaleY);
        const scaledWidth = REFERENCE_WIDTH * minScale;
        const scaledHeight = REFERENCE_HEIGHT * minScale;
        return {
            scale: { x: minScale, y: minScale },
            position: {
                left: (windowWidth - scaledWidth) / 2,
                top: (windowHeight - scaledHeight) / 2
            }
        };
    } else {
        const maxScale = Math.max(scaleX, scaleY);
        const scaledWidth = REFERENCE_WIDTH * maxScale;
        const scaledHeight = REFERENCE_HEIGHT * maxScale;
        return {
            scale: { x: maxScale, y: maxScale },
            position: {
                left: (windowWidth - scaledWidth) / 2,
                top: (windowHeight - scaledHeight) / 2
            }
        };
    }
};

const ResponsiveScaler = ({ children, mode = 'stretch' }: ResponsiveScalerProps) => {
    const [{ scale, position }, setDimensions] = useState(() => calculateLayout(mode));

    useEffect(() => {
        const handleResize = () => {
            setDimensions(calculateLayout(mode));
        };

        window.addEventListener('resize', handleResize);
        handleResize();

        return () => window.removeEventListener('resize', handleResize);
    }, [mode]);

    return (
        <div
            style={{
                width: '100vw',
                height: '100vh',
                overflow: 'hidden',
                background: '#000', // Black background for letterboxing
                position: 'relative'
            }}
        >
            <div
                style={{
                    width: REFERENCE_WIDTH,
                    height: REFERENCE_HEIGHT,
                    position: 'absolute',
                    top: position.top,
                    left: position.left,
                    transform: `scale(${scale.x}, ${scale.y})`,
                    transformOrigin: 'top left',
                }}
            >
                {children}
            </div>
        </div>
    );
};

export default ResponsiveScaler;
