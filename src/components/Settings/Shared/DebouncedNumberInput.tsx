import { useState, useEffect, useRef } from 'react';

interface DebouncedNumberInputProps {
    label?: string;
    value: number;
    onChange: (value: number) => void;
    min?: number;
    max?: number;
    step?: number;
    delay?: number;
    isCurrency?: boolean;
    unit?: string;
    className?: string;
    placeholder?: string;
    showStepButtons?: boolean;
}

const DebouncedNumberInput = ({
    label,
    value,
    onChange,
    min,
    max,
    step = 1,
    delay = 500,
    isCurrency = false,
    unit,
    className = "",
    placeholder,
    showStepButtons = true
}: DebouncedNumberInputProps) => {
    const [localValue, setLocalValue] = useState<string | number>(value);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Update local value if external value changes (but not by the user typing)
    useEffect(() => {
        setLocalValue(value);
    }, [value]);

    const handleStep = (delta: number) => {
        const currentNum = typeof localValue === 'number' ? localValue : (parseInt(String(localValue)) || 0);
        let nextVal = currentNum + delta;
        if (min !== undefined && nextVal < min) nextVal = min;
        if (max !== undefined && nextVal > max) nextVal = max;
        setLocalValue(nextVal);
        if (timerRef.current) clearTimeout(timerRef.current);
        onChange(nextVal);
    };

    const handleChange = (newStrValue: string) => {
        setLocalValue(newStrValue);

        if (timerRef.current) clearTimeout(timerRef.current);

        timerRef.current = setTimeout(() => {
            const numValue = parseInt(newStrValue) || 0;
            // Respect min/max if provided
            let finalValue = numValue;
            if (min !== undefined && finalValue < min) finalValue = min;
            if (max !== undefined && finalValue > max) finalValue = max;

            onChange(finalValue);
        }, delay);
    };

    // Cleanup timer on unmount
    useEffect(() => {
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, []);

    const canStep = showStepButtons && !isCurrency;

    return (
        <div className={`space-y-1 ${className}`}>
            {label && (
                <label className="text-xs text-[var(--color-text-secondary)] uppercase font-semibold tracking-wider">
                    {label}
                </label>
            )}
            <div className="relative flex items-center gap-2">
                {canStep && (
                    <button
                        type="button"
                        onClick={() => handleStep(-step)}
                        disabled={min !== undefined && (typeof localValue === 'number' ? localValue : parseInt(String(localValue)) || 0) <= min}
                        className="w-10 h-10 flex items-center justify-center rounded-xl bg-[var(--color-bg-secondary)] hover:bg-[var(--color-accent)] hover:text-white text-[var(--color-text-primary)] border border-[var(--color-border)] disabled:opacity-30 disabled:pointer-events-none transition-all font-bold text-lg select-none shrink-0 focus:ring-2 focus:ring-[var(--color-accent)] active:scale-95"
                        title="Kurangi"
                        tabIndex={0}
                    >
                        -
                    </button>
                )}
                <div className="relative flex-1">
                    {isCurrency && (
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)] font-bold">Rp</span>
                    )}
                    <input
                        type="number"
                        value={localValue}
                        onChange={(e) => handleChange(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                                e.preventDefault();
                            }
                        }}
                        placeholder={placeholder}
                        className={`w-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] ${isCurrency ? 'pl-10' : 'px-4'} pr-4 py-2.5 rounded-xl border border-[var(--color-border)] focus:ring-2 focus:ring-[var(--color-accent)] focus:border-transparent transition-all outline-none font-mono ${isCurrency ? 'text-lg' : ''}`}
                    />
                </div>
                {canStep && (
                    <button
                        type="button"
                        onClick={() => handleStep(step)}
                        disabled={max !== undefined && (typeof localValue === 'number' ? localValue : parseInt(String(localValue)) || 0) >= max}
                        className="w-10 h-10 flex items-center justify-center rounded-xl bg-[var(--color-bg-secondary)] hover:bg-[var(--color-accent)] hover:text-white text-[var(--color-text-primary)] border border-[var(--color-border)] disabled:opacity-30 disabled:pointer-events-none transition-all font-bold text-lg select-none shrink-0 focus:ring-2 focus:ring-[var(--color-accent)] active:scale-95"
                        title="Tambah"
                        tabIndex={0}
                    >
                        +
                    </button>
                )}
                {unit && (
                    <span className="text-sm font-bold text-[var(--color-text-secondary)] whitespace-nowrap">
                        {unit}
                    </span>
                )}
            </div>
        </div>
    );
};

export default DebouncedNumberInput;
