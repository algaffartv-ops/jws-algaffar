import { useState, useEffect, useRef } from 'react';

interface DebouncedTextInputProps {
    label?: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
    delay?: number;
}

const DebouncedTextInput = ({
    label,
    value,
    onChange,
    placeholder,
    className = "",
    delay = 500
}: DebouncedTextInputProps) => {
    const [localValue, setLocalValue] = useState(value);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Update local value if external value changes (but not by the user typing)
    useEffect(() => {
        setLocalValue(value);
    }, [value]);

    const handleChange = (newValue: string) => {
        setLocalValue(newValue);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
            onChange(newValue);
        }, delay);
    };

    // Cleanup timer on unmount
    useEffect(() => {
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, []);

    return (
        <div className={`space-y-1 ${className}`}>
            {label && (
                <label className="text-xs text-[var(--color-text-secondary)] uppercase font-semibold tracking-wider">
                    {label}
                </label>
            )}
            <input
                type="text"
                value={localValue}
                onChange={(e) => handleChange(e.target.value)}
                placeholder={placeholder}
                className="w-full bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] px-4 py-3 rounded-xl border border-[var(--color-border)] focus:ring-2 focus:ring-[var(--color-accent)] focus:border-transparent transition-all outline-none"
            />
        </div>
    );
};

export default DebouncedTextInput;
