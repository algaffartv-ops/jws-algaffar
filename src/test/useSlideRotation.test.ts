import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSlideRotation } from '../hooks/useSlideRotation';

describe('useSlideRotation', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('should advance slide after duration', () => {
        const slides = [
            { type: 'slide1', duration: 5 },
            { type: 'slide2', duration: 10 },
        ];

        const { result } = renderHook(() => useSlideRotation(slides));

        expect(result.current.currentIndex).toBe(0);
        expect(result.current.currentSlide.type).toBe('slide1');

        // Advance 5 seconds
        act(() => {
            vi.advanceTimersByTime(5000);
        });

        expect(result.current.currentIndex).toBe(1);
        expect(result.current.currentSlide.type).toBe('slide2');
    });

    it('should NOT reset timer when re-rendered with new callback reference', () => {
        const slides = [
            { type: 'slide1', duration: 5 },
            { type: 'slide2', duration: 5 },
        ];

        // Simulate re-rendering every second with a new callback instance (like countdown tick)
        const onCycle = vi.fn();
        const { result, rerender } = renderHook(
            ({ cb }) => useSlideRotation(slides, cb),
            { initialProps: { cb: () => onCycle() } }
        );

        // Tick 1s
        act(() => {
            vi.advanceTimersByTime(1000);
        });
        rerender({ cb: () => onCycle() });

        // Tick 2s
        act(() => {
            vi.advanceTimersByTime(1000);
        });
        rerender({ cb: () => onCycle() });

        // Tick 3s
        act(() => {
            vi.advanceTimersByTime(1000);
        });
        rerender({ cb: () => onCycle() });

        // Tick 4s
        act(() => {
            vi.advanceTimersByTime(1000);
        });
        rerender({ cb: () => onCycle() });

        // Tick 5s -> should advance to slide 1 despite 4 re-renders!
        act(() => {
            vi.advanceTimersByTime(1000);
        });

        expect(result.current.currentIndex).toBe(1);
        expect(result.current.currentSlide.type).toBe('slide2');
    });

    it('should cycle through slides and call onCycleComplete', () => {
        const slides = [
            { type: 'slide1', duration: 3 },
            { type: 'slide2', duration: 3 },
        ];

        const onCycleComplete = vi.fn();
        const { result } = renderHook(() => useSlideRotation(slides, onCycleComplete));

        // Slide 1 -> Slide 2
        act(() => {
            vi.advanceTimersByTime(3000);
        });
        expect(result.current.currentIndex).toBe(1);

        // Slide 2 -> Loop back to Slide 1
        act(() => {
            vi.advanceTimersByTime(3000);
        });
        expect(result.current.currentIndex).toBe(0);
        expect(result.current.cycleCount).toBe(1);
        expect(onCycleComplete).toHaveBeenCalledWith(1);
    });
});
