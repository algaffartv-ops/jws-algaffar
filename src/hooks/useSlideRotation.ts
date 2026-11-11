/**
 * useSlideRotation Hook
 * Encapsulates the logic for cycling through a sequence of slides with 
 * independent durations.
 */

import { useState, useEffect, useRef, useCallback } from 'react';

interface Slide {
    duration: number;
    [key: string]: any;
}

export const useSlideRotation = (
    slides: Slide[],
    onCycleComplete?: (totalCycles: number) => void
) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [cycleCount, setCycleCount] = useState(0);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const onCycleCompleteRef = useRef(onCycleComplete);

    // Keep onCycleCompleteRef synchronized without causing advance to recreate
    useEffect(() => {
        onCycleCompleteRef.current = onCycleComplete;
    }, [onCycleComplete]);

    const advance = useCallback(() => {
        setCurrentIndex(prevIndex => {
            if (slides.length <= 1) return 0;
            const nextIndex = prevIndex + 1;
            if (nextIndex >= slides.length) {
                setCycleCount(prevCycle => {
                    const nextCycle = prevCycle + 1;
                    if (onCycleCompleteRef.current) {
                        onCycleCompleteRef.current(nextCycle);
                    }
                    return nextCycle;
                });
                return 0;
            }
            return nextIndex;
        });
    }, [slides.length]);

    // Reset index if slides length changes and currentIndex is out of range
    useEffect(() => {
        if (slides.length > 0 && currentIndex >= slides.length) {
            setCurrentIndex(0);
        }
    }, [slides.length, currentIndex]);

    // Timer scheduling: only restart when changing slide index or slides length
    useEffect(() => {
        if (!slides || slides.length === 0) return;

        const currentSlide = slides[currentIndex % slides.length];
        const duration = Math.max(1, (currentSlide?.duration || 10)) * 1000;

        timerRef.current = setTimeout(advance, duration);

        return () => {
            if (timerRef.current) {
                clearTimeout(timerRef.current);
            }
        };
    }, [currentIndex, slides.length, advance]);

    return {
        currentIndex,
        currentSlide: slides[currentIndex % slides.length],
        cycleCount,
        setCurrentIndex
    };
};

export default useSlideRotation;
