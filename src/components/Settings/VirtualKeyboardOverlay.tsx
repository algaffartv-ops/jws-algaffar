import React, { useEffect, useRef, useState } from 'react';
import { Delete, CornerDownLeft, Space, X, ArrowUp, Keyboard } from 'lucide-react';

interface VirtualKeyboardOverlayProps {
    mode: 'auto' | 'enabled' | 'disabled';
}

const ROWS_LOWER = [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', ':'],
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '/'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', '.', ','],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm', '@', '_', '?'],
];

const ROWS_UPPER = [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '+', '='],
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '/'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', '.', ','],
    ['Z', 'X', 'C', 'V', 'B', 'N', 'M', '@', '&', '!'],
];

const TEXT_INPUT_TYPES = new Set(['text', 'search', 'url', 'email', 'tel', 'password', 'number', '']);

function setNativeInputValue(el: HTMLInputElement | HTMLTextAreaElement, nextValue: string) {
    const proto = el instanceof HTMLTextAreaElement
        ? window.HTMLTextAreaElement.prototype
        : window.HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (setter) {
        setter.call(el, nextValue);
    } else {
        el.value = nextValue;
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
}

export const VirtualKeyboardOverlay: React.FC<VirtualKeyboardOverlayProps> = ({ mode }) => {
    const [visible, setVisible] = useState(false);
    const [shift, setShift] = useState(false);
    const [activeLabel, setActiveLabel] = useState<string>('');
    const targetRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

    const isAllowed = (() => {
        if (mode === 'disabled') return false;
        if (mode === 'enabled') return true;
        // 'auto': activate only on coarse pointer / touch devices
        if (typeof window !== 'undefined' && window.matchMedia) {
            return window.matchMedia('(pointer: coarse)').matches;
        }
        return false;
    })();

    useEffect(() => {
        if (!isAllowed) {
            setVisible(false);
            targetRef.current = null;
            return;
        }

        const handleFocusIn = (e: FocusEvent) => {
            const el = e.target as HTMLElement | null;
            if (!el) return;
            if (el instanceof HTMLTextAreaElement) {
                targetRef.current = el;
                setActiveLabel(el.placeholder || 'Teks');
                setVisible(true);
            } else if (el instanceof HTMLInputElement && TEXT_INPUT_TYPES.has((el.type || '').toLowerCase())) {
                if (el.readOnly || el.disabled) return;
                targetRef.current = el;
                setActiveLabel(el.placeholder || el.type || 'Input');
                setVisible(true);
            }
        };

        document.addEventListener('focusin', handleFocusIn);
        return () => document.removeEventListener('focusin', handleFocusIn);
    }, [isAllowed]);

    if (!isAllowed || !visible) return null;

    const insertText = (char: string) => {
        const el = targetRef.current;
        if (!el) return;
        const start = el.selectionStart ?? el.value.length;
        const end = el.selectionEnd ?? el.value.length;
        const next = el.value.slice(0, start) + char + el.value.slice(end);
        setNativeInputValue(el, next);
        try {
            el.focus();
            el.setSelectionRange(start + char.length, start + char.length);
        } catch {
            // type="number" does not support setSelectionRange
        }
    };

    const handleBackspace = () => {
        const el = targetRef.current;
        if (!el || !el.value.length) return;
        const start = el.selectionStart ?? el.value.length;
        const end = el.selectionEnd ?? el.value.length;
        if (start !== end) {
            const next = el.value.slice(0, start) + el.value.slice(end);
            setNativeInputValue(el, next);
            try {
                el.focus();
                el.setSelectionRange(start, start);
            } catch { /* ignore */ }
        } else if (start > 0) {
            const next = el.value.slice(0, start - 1) + el.value.slice(start);
            setNativeInputValue(el, next);
            try {
                el.focus();
                el.setSelectionRange(start - 1, start - 1);
            } catch { /* ignore */ }
        }
    };

    const handleClose = () => {
        setVisible(false);
        targetRef.current?.blur();
    };

    const rows = shift ? ROWS_UPPER : ROWS_LOWER;

    return (
        <div
            onMouseDown={(e) => e.preventDefault()}
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[10100] w-[min(980px,95vw)] bg-slate-950/95 backdrop-blur-xl border-2 border-[var(--color-accent)]/40 rounded-3xl p-4 shadow-[0_24px_64px_rgba(0,0,0,0.85)] space-y-2 select-none"
        >
            <div className="flex items-center justify-between px-2 pb-1 border-b border-white/10">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-accent)]">
                    <Keyboard className="w-4 h-4" />
                    <span>Keyboard Virtual</span>
                    {activeLabel && (
                        <span className="text-white/40 font-normal truncate max-w-[320px]">— {activeLabel}</span>
                    )}
                </div>
                <button
                    type="button"
                    onClick={handleClose}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 hover:bg-rose-500/20 text-white/80 hover:text-rose-300 text-xs font-bold transition-colors"
                >
                    <X className="w-3.5 h-3.5" />
                    Selesai
                </button>
            </div>

            <div className="space-y-1.5">
                {rows.map((row, rowIdx) => (
                    <div key={rowIdx} className="flex justify-center gap-1.5">
                        {row.map((keyChar) => (
                            <button
                                key={keyChar}
                                type="button"
                                onClick={() => insertText(keyChar)}
                                className="flex-1 min-w-[44px] h-11 rounded-xl bg-white/10 hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-content)] active:scale-95 text-white font-bold text-base transition-all border border-white/10"
                            >
                                {keyChar}
                            </button>
                        ))}
                    </div>
                ))}

                {/* Bottom Action Row */}
                <div className="flex justify-center gap-2 pt-1">
                    <button
                        type="button"
                        onClick={() => setShift((prev) => !prev)}
                        className={`px-5 h-11 rounded-xl font-bold text-xs flex items-center gap-1.5 border transition-all ${
                            shift
                                ? 'bg-[var(--color-accent)] text-[var(--color-accent-content)] border-transparent'
                                : 'bg-white/10 text-white border-white/10 hover:bg-white/20'
                        }`}
                    >
                        <ArrowUp className="w-4 h-4" />
                        {shift ? 'CAPS ON' : 'SHIFT'}
                    </button>

                    <button
                        type="button"
                        onClick={() => insertText(' ')}
                        className="flex-1 max-w-[380px] h-11 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-white/80 font-bold text-xs flex items-center justify-center gap-2 border border-white/10 transition-all"
                    >
                        <Space className="w-4 h-4" />
                        SPASI
                    </button>

                    <button
                        type="button"
                        onClick={handleBackspace}
                        className="px-5 h-11 rounded-xl bg-amber-500/20 hover:bg-amber-500/40 active:scale-95 text-amber-300 font-bold text-xs flex items-center gap-1.5 border border-amber-500/30 transition-all"
                    >
                        <Delete className="w-4 h-4" />
                        HAPUS
                    </button>

                    <button
                        type="button"
                        onClick={handleClose}
                        className="px-5 h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-black text-xs flex items-center gap-1.5 transition-all"
                    >
                        <CornerDownLeft className="w-4 h-4" />
                        OK
                    </button>
                </div>
            </div>
        </div>
    );
};

export default VirtualKeyboardOverlay;
