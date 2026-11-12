/// <reference types="vitest" />
import { describe, it, expect } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { ArtisticClock, ClockStyle } from '../ArtisticClocks';

describe('ArtisticClocks Component', () => {
    const testDate = new Date('2026-03-15T12:34:56');
    const allStyles: ClockStyle[] = [
        'classic',
        'golden',
        'glass',
        'wood',
        'neon',
        'segmented',
        'emerald',
        'monochrome',
    ];

    allStyles.forEach((style) => {
        it(`should render ${style} style in header variant without crashing`, () => {
            const { container } = render(<ArtisticClock now={testDate} style={style} variant="header" />);
            expect(container).toBeInTheDocument();
            // Checking seconds '56' exists in all clock styles
            expect(screen.getByText('56')).toBeInTheDocument();
        });

        it(`should render ${style} style in main variant without crashing`, () => {
            const { container } = render(<ArtisticClock now={testDate} style={style} variant="main" />);
            expect(container).toBeInTheDocument();
            expect(container.textContent).toContain('56');
        });
    });
});
