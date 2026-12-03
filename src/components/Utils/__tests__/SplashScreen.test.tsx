/// <reference types="vitest" />
import { describe, it, expect, vi, afterEach } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen, act } from '@testing-library/react';
import SplashScreen from '../SplashScreen';

describe('SplashScreen', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('renders permanent hardcoded "by @roesch-alGaffar" credit at bottom-center', () => {
        render(<SplashScreen onFinish={vi.fn()} />);

        const credit = screen.getByTestId('splash-credit');
        expect(credit).toBeInTheDocument();
        expect(screen.getByText('by @roesch-alGaffar')).toBeInTheDocument();
    });

    it('uses 10-second (10000ms) default splash duration before starting exit', () => {
        vi.useFakeTimers();
        const onStartExit = vi.fn();
        const onFinish = vi.fn();

        render(<SplashScreen onStartExit={onStartExit} onFinish={onFinish} />);

        act(() => {
            vi.advanceTimersByTime(9999);
        });
        expect(onStartExit).not.toHaveBeenCalled();

        act(() => {
            vi.advanceTimersByTime(1);
        });
        expect(onStartExit).toHaveBeenCalledTimes(1);

        act(() => {
            vi.advanceTimersByTime(800);
        });
        expect(onFinish).toHaveBeenCalledTimes(1);
    });
});
