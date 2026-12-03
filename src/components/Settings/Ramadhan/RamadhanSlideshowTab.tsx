import React from 'react';
import { RamadhanSettings } from '../../../types/appState';
import DebouncedTextInput from '../Shared/DebouncedTextInput';
import { NumberStepper } from '../../ui';

export interface RamadhanSlideshowTabProps {
    ramadhan: RamadhanSettings;
    onUpdateRamadhan: (updates: Partial<RamadhanSettings>) => void;
}

export const RamadhanSlideshowTab: React.FC<RamadhanSlideshowTabProps> = ({
    ramadhan,
    onUpdateRamadhan,
}) => (
    <div className="space-y-4">
        <h3 className="text-xl font-bold text-[var(--color-text-primary)]">Pengaturan Slideshow</h3>
        <div className="bg-[var(--color-bg-secondary)] p-6 rounded-2xl border border-[var(--color-border)] space-y-4">
            <h4 className="font-semibold text-[var(--color-text-primary)]">Durasi Mode Tarawih</h4>
            <p className="text-xs text-[var(--color-text-secondary)]">
                Urutan otomatis setelah Sholat Isya: Slide Tarawih → Ceramah Ramadhan → Sholat Tarawih (set 0 menit untuk melewati Ceramah).
            </p>
            <NumberStepper
                label="Durasi Slide Tarawih"
                value={ramadhan.tarawihDuration || 15}
                onChange={(v) => onUpdateRamadhan({ tarawihDuration: v })}
                min={1}
                max={60}
                unit="menit"
                step={1}
            />
            <NumberStepper
                label="Durasi Ceramah Ramadhan"
                value={ramadhan.ceramahDuration ?? 15}
                onChange={(v) => onUpdateRamadhan({ ceramahDuration: v })}
                min={0}
                max={90}
                unit="menit"
                step={1}
            />
            <NumberStepper
                label="Durasi Sholat Tarawih"
                value={ramadhan.sholatTarawihDuration || 45}
                onChange={(v) => onUpdateRamadhan({ sholatTarawihDuration: v })}
                min={5}
                max={120}
                unit="menit"
                step={5}
            />

            <div className="pt-4 border-t border-[var(--color-border)] space-y-4">
                <h4 className="font-semibold text-[var(--color-text-primary)]">Custom Message Overlay</h4>
                <DebouncedTextInput
                    label="Pesan Ceramah"
                    value={ramadhan.ceramahMessage || ''}
                    onChange={(v) => onUpdateRamadhan({ ceramahMessage: v })}
                    placeholder="Contoh: Harap Tenang dan Menyimak Ceramah"
                />
                <DebouncedTextInput
                    label="Pesan Sholat"
                    value={ramadhan.sholatMessage || ''}
                    onChange={(v) => onUpdateRamadhan({ sholatMessage: v })}
                    placeholder="Contoh: Khusyuk dalam Melaksanakan Sholat"
                />
            </div>
        </div>
    </div>
);
