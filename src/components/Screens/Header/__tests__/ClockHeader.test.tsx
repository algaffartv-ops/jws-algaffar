/// <reference types="vitest" />
import { vi } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import ClockHeader from '../ClockHeader';

vi.mock('../../../../contexts/AppStateContext', () => ({
    useAppState: () => ({
        settings: { clockStyle: 'classic' },
    }),
    useSettings: () => ({
        settings: { clockStyle: 'classic' },
    }),
}));

describe('ClockHeader', () => {
    const testDate = new Date('2024-01-15T14:30:45');

    it('should render hours and minutes correctly', () => {
        render(<ClockHeader now={testDate} />);
        expect(screen.getByText('14:30')).toBeInTheDocument();
    });

    it('should render seconds in separate circle', () => {
        render(<ClockHeader now={testDate} />);
        expect(screen.getByText('45')).toBeInTheDocument();
    });

    it('should handle midnight time correctly', () => {
        const midnight = new Date('2024-01-15T00:00:00');
        render(<ClockHeader now={midnight} />);
        expect(screen.getByText('00:00')).toBeInTheDocument();
        expect(screen.getByText('00')).toBeInTheDocument();
    });

    it('should handle end of day time correctly', () => {
        const endOfDay = new Date('2024-01-15T23:59:59');
        render(<ClockHeader now={endOfDay} />);
        expect(screen.getByText('23:59')).toBeInTheDocument();
        expect(screen.getByText('59')).toBeInTheDocument();
    });

    it('should pad single digit seconds correctly', () => {
        const singleDigitSeconds = new Date('2024-01-15T14:30:05');
        render(<ClockHeader now={singleDigitSeconds} />);
        expect(screen.getByText('05')).toBeInTheDocument();
    });
});
