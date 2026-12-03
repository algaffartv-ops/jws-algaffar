import React from 'react';

export interface ColorPickerFieldProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    className?: string;
}

export const ColorPickerField: React.FC<ColorPickerFieldProps> = ({
    label,
    value,
    onChange,
    className = '',
}) => {
    const isRgba = value.startsWith('rgba');

    return (
        <div className={`space-y-2 ${className}`}>
            <label className="text-sm text-[var(--color-text-secondary)] block">{label}</label>
            <div className="flex items-center gap-3">
                <input
                    type="color"
                    value={isRgba ? '#000000' : value}
                    onChange={(e) => onChange(e.target.value)}
                    className="h-10 w-14 rounded cursor-pointer bg-transparent border-0 p-0"
                    disabled={isRgba}
                    title={
                        isRgba
                            ? 'Format RGBA tidak didukung pemilih warna kotak ini. Silakan ketik HEX manual.'
                            : 'Pilih Warna'
                    }
                />
                <input
                    type="text"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="w-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--color-accent)] font-mono"
                />
            </div>
            {isRgba && (
                <p className="text-[10px] text-yellow-500">
                    Gunakan format HEX (contoh: #ff0000) untuk color picker.
                </p>
            )}
        </div>
    );
};
