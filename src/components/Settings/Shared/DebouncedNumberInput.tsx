import { CurrencyInput, NumberStepper } from '../../ui';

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
    className = '',
    placeholder,
    showStepButtons = true,
}: DebouncedNumberInputProps) => {
    if (isCurrency) {
        return (
            <CurrencyInput
                label={label}
                value={value}
                onChange={onChange}
                min={min}
                max={max}
                debounceMs={delay}
                placeholder={placeholder}
                className={className}
            />
        );
    }

    return (
        <NumberStepper
            variant="stacked"
            label={label}
            value={value}
            onChange={onChange}
            min={min}
            max={max}
            step={step}
            debounceMs={delay}
            unit={unit}
            placeholder={placeholder}
            showStepButtons={showStepButtons}
            className={className}
        />
    );
};

export default DebouncedNumberInput;
