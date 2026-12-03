/// <reference types="vitest" />
import { describe, it, expect, vi } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import {
    Button,
    IconButton,
    ToggleSwitch,
    NumberStepper,
    CurrencyInput,
    Tabs,
    ModalShell,
    Badge,
    AlertBanner,
} from '../index';

describe('Atomic UI Primitives (src/components/ui)', () => {
    it('Button renders with type="button" by default and handles click', () => {
        const onClick = vi.fn();
        render(<Button onClick={onClick}>Simpan</Button>);
        const btn = screen.getByRole('button', { name: 'Simpan' });
        expect(btn).toHaveAttribute('type', 'button');
        fireEvent.click(btn);
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('IconButton exposes accessible label', () => {
        const onClick = vi.fn();
        render(<IconButton label="Hapus" onClick={onClick}>X</IconButton>);
        const btn = screen.getByRole('button', { name: 'Hapus' });
        fireEvent.click(btn);
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('ToggleSwitch renders semantic focusable switch across all variants', () => {
        const onChange = vi.fn();
        const { rerender } = render(
            <ToggleSwitch checked={false} onChange={onChange} label="Mode Aktif" variant="switch" />
        );
        const sw = screen.getByRole('switch');
        expect(sw.tagName).toBe('BUTTON');
        expect(sw).toHaveAttribute('aria-checked', 'false');
        fireEvent.click(sw);
        expect(onChange).toHaveBeenLastCalledWith(true);

        rerender(<ToggleSwitch checked={true} onChange={onChange} label="Mode Aktif" variant="row" />);
        expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');

        rerender(<ToggleSwitch checked={false} onChange={onChange} variant="pill" />);
        expect(screen.getByRole('switch')).toHaveTextContent('NONAKTIF');
    });

    it('NumberStepper clamps values to min/max on step clicks', () => {
        const onChange = vi.fn();
        render(<NumberStepper label="Durasi" value={5} min={1} max={6} step={1} onChange={onChange} />);

        fireEvent.click(screen.getByTitle('Tambah'));
        expect(onChange).toHaveBeenLastCalledWith(6);
        expect(screen.getByTitle('Tambah')).toBeDisabled();

        fireEvent.click(screen.getByTitle('Kurangi'));
        expect(onChange).toHaveBeenLastCalledWith(5);

        fireEvent.click(screen.getByTitle('Kurangi'));
        expect(onChange).toHaveBeenLastCalledWith(4);
    });

    it('CurrencyInput parses numeric input and renders Rp prefix', () => {
        const onChange = vi.fn();
        render(<CurrencyInput label="Saldo" value={10000} onChange={onChange} />);
        expect(screen.getByText('Rp')).toBeInTheDocument();
        const input = screen.getByRole('spinbutton');
        fireEvent.change(input, { target: { value: '25000' } });
        expect(onChange).toHaveBeenCalledWith(25000);
    });

    it('Tabs sets data-active="true" for spatialNavigation focus discovery', () => {
        const onChange = vi.fn();
        render(
            <Tabs
                value="b"
                onChange={onChange}
                items={[
                    { id: 'a', label: 'Tab A' },
                    { id: 'b', label: 'Tab B' },
                ]}
            />
        );
        const tabA = screen.getByRole('tab', { name: 'Tab A' });
        const tabB = screen.getByRole('tab', { name: 'Tab B' });
        expect(tabB).toHaveAttribute('data-active', 'true');
        expect(tabA).not.toHaveAttribute('data-active');
        fireEvent.click(tabA);
        expect(onChange).toHaveBeenCalledWith('a');
    });

    it('ModalShell exposes spatialNavigation attributes and handles Escape when enabled', () => {
        const onClose = vi.fn();
        render(
            <ModalShell title="Konfirmasi" onClose={onClose} closeOnEscape zTier="confirm">
                <div>Konten Modal</div>
            </ModalShell>
        );
        const dialog = screen.getByRole('dialog');
        expect(dialog).toHaveAttribute('aria-modal', 'true');
        expect(dialog).toHaveAttribute('data-modal', 'true');
        expect(dialog.className).toContain('fixed inset-0');
        expect(dialog.className).toContain('z-[10001]');

        fireEvent.keyDown(window, { key: 'Escape' });
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('Badge and AlertBanner render content cleanly', () => {
        render(
            <>
                <Badge variant="success">ONLINE</Badge>
                <AlertBanner variant="warning" title="Perhatian">
                    PIN masih bawaan
                </AlertBanner>
            </>
        );
        expect(screen.getByText('ONLINE')).toBeInTheDocument();
        expect(screen.getByRole('alert')).toHaveTextContent('PIN masih bawaan');
    });
});
