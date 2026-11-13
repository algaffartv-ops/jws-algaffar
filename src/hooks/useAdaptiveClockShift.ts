import { useState, useEffect, useRef, useCallback } from 'react';

interface UseAdaptiveClockShiftOptions {
    minGap?: number; // Minimum gap between Brand and Clock (default: 28px)
    rightGap?: number; // Minimum gap between Clock and Right item (default: 24px)
    brandSelector?: string; // Optional CSS selector to find Brand if outside container
}

/**
 * useAdaptiveClockShift
 * 
 * Dynamically keeps the Clock Area centered by default on the screen/header,
 * but if Area Logo & Nama Masjid widens ("melebar") and would collide with or
 * overlap the Clock Area, the Clock automatically and smoothly shifts to the
 * right so that it never covers ("tidak menutupi") Area Logo & Nama Masjid.
 */
export const useAdaptiveClockShift = ({
    minGap = 28,
    rightGap = 24,
    brandSelector,
}: UseAdaptiveClockShiftOptions = {}) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const brandRef = useRef<HTMLDivElement | null>(null);
    const clockRef = useRef<HTMLDivElement | null>(null);
    const rightRef = useRef<HTMLDivElement | null>(null);

    const [shiftX, setShiftX] = useState<number>(0);

    const calculateShift = useCallback(() => {
        if (!containerRef.current || !clockRef.current) {
            return;
        }

        const containerEl = containerRef.current;
        const clockEl = clockRef.current;

        // Resolve Brand element: from direct ref, provided selector, or global data attribute
        const brandEl = brandRef.current ||
            (brandSelector ? document.querySelector<HTMLDivElement>(brandSelector) : null) ||
            document.querySelector<HTMLDivElement>('[data-brand-area="true"]');

        if (!brandEl) {
            setShiftX(0);
            return;
        }

        const containerRect = containerEl.getBoundingClientRect();
        const brandRect = brandEl.getBoundingClientRect();
        const clockRect = clockEl.getBoundingClientRect();

        // Calculate scaling factor from ResponsiveScaler (if active)
        const unscaledContainerWidth = containerEl.offsetWidth || 1920;
        const scaleX = containerRect.width > 0 && unscaledContainerWidth > 0
            ? containerRect.width / unscaledContainerWidth
            : 1;

        // Convert measurements to unscaled local coordinates
        const containerWidth = unscaledContainerWidth;
        const clockWidth = clockEl.offsetWidth || (clockRect.width / scaleX);
        const brandRight = (brandRect.right - containerRect.left) / scaleX;

        if (containerWidth <= 0 || clockWidth <= 0) return;

        // Ideal position: clock centered horizontally in container
        const idealClockLeft = (containerWidth - clockWidth) / 2;

        // Minimum required left position so clock does not overlap Brand
        const minClockLeft = brandRight + minGap;

        // Determine right boundary constraint (Tanggal or NextPrayer)
        let maxClockLeft = containerWidth - clockWidth - rightGap;
        if (rightRef.current) {
            const rightRect = rightRef.current.getBoundingClientRect();
            const rightLeft = (rightRect.left - containerRect.left) / scaleX;
            maxClockLeft = rightLeft - clockWidth - rightGap;
        }

        // Target left position: centered by default, but shift right if Brand expands
        let targetLeft = Math.max(idealClockLeft, minClockLeft);

        // Clamp to avoid overlapping right element (if space is tightly constrained)
        if (maxClockLeft > idealClockLeft) {
            targetLeft = Math.min(targetLeft, maxClockLeft);
        }

        const delta = Math.max(0, targetLeft - idealClockLeft);
        setShiftX(Math.round(delta));
    }, [minGap, rightGap, brandSelector]);

    useEffect(() => {
        // Initial calculation
        calculateShift();

        // Recalculate on next frame after CSS styles/fonts apply
        const frameId = requestAnimationFrame(() => calculateShift());

        if (typeof ResizeObserver === 'undefined') {
            window.addEventListener('resize', calculateShift);
            return () => {
                cancelAnimationFrame(frameId);
                window.removeEventListener('resize', calculateShift);
            };
        }

        const observer = new ResizeObserver(() => {
            calculateShift();
        });

        if (containerRef.current) observer.observe(containerRef.current);
        if (brandRef.current) observer.observe(brandRef.current);
        if (clockRef.current) observer.observe(clockRef.current);
        if (rightRef.current) observer.observe(rightRef.current);

        const brandEl = brandSelector
            ? document.querySelector(brandSelector)
            : document.querySelector('[data-brand-area="true"]');
        if (brandEl && brandEl !== brandRef.current) {
            observer.observe(brandEl);
        }

        window.addEventListener('resize', calculateShift);

        return () => {
            cancelAnimationFrame(frameId);
            observer.disconnect();
            window.removeEventListener('resize', calculateShift);
        };
    }, [calculateShift, brandSelector]);

    return {
        containerRef,
        brandRef,
        clockRef,
        rightRef,
        shiftX,
        calculateShift,
    };
};
