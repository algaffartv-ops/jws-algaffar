import { Input } from '../../ui';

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
    className = '',
    delay = 500,
}: DebouncedTextInputProps) => {
    return (
        <Input
            label={label}
            value={value}
            onValueChange={onChange}
            placeholder={placeholder}
            debounceMs={delay}
            containerClassName={className}
            className="py-3"
        />
    );
};

export default DebouncedTextInput;
