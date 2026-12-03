import { useEffect, useRef } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { moveFocus } from '../utils/spatialNavigation';

const ARROW_KEY_TO_DIRECTION: Record<string, 'up' | 'down' | 'left' | 'right'> = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
};

export interface UseGlobalShortcutsOptions {
    isAnyModalOpen: boolean;
    onOpenSettings: () => void;
    onOpenQuickAccess: () => void;
    onToggleDebug: () => void;
    onOpenDebug: () => void;
    onCloseModals: () => void;
}

/**
 * Handles desktop keyboard shortcuts (Ctrl+T/G/D/M, F2, M), TV remote secret arrow
 * sequences (Up-Up-Down-Down-Enter -> Settings, Left-Right-Left-Right-Enter -> Debug),
 * modal D-Pad spatial navigation, and Escape/Backspace modal dismissal.
 */
export function useGlobalShortcuts({
    isAnyModalOpen,
    onOpenSettings,
    onOpenQuickAccess,
    onToggleDebug,
    onOpenDebug,
    onCloseModals,
}: UseGlobalShortcutsOptions) {
    const keySequenceRef = useRef<string[]>([]);
    const sequenceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.ctrlKey) {
                if (e.key.toLowerCase() === 't') {
                    e.preventDefault();
                    e.stopPropagation();
                    onOpenSettings();
                    return;
                }
                if (e.key.toLowerCase() === 'g') {
                    e.preventDefault();
                    e.stopPropagation();
                    getCurrentWindow().minimize();
                    return;
                }
                if (e.key.toLowerCase() === 'd') {
                    e.preventDefault();
                    e.stopPropagation();
                    onToggleDebug();
                    return;
                }
                if (e.key.toLowerCase() === 'm') {
                    e.preventDefault();
                    e.stopPropagation();
                    onOpenQuickAccess();
                    return;
                }
            }

            if (e.key === 'F2') {
                e.preventDefault();
                e.stopPropagation();
                onOpenQuickAccess();
                return;
            }

            const isArrowOrEnter = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.key);
            if (isArrowOrEnter && !isAnyModalOpen) {
                const next = [...keySequenceRef.current, e.key].slice(-5);
                keySequenceRef.current = next;

                if (next.join(',') === 'ArrowUp,ArrowUp,ArrowDown,ArrowDown,Enter') {
                    onOpenSettings();
                    keySequenceRef.current = [];
                    e.preventDefault();
                    return;
                }
                if (next.join(',') === 'ArrowLeft,ArrowRight,ArrowLeft,ArrowRight,Enter') {
                    onOpenDebug();
                    keySequenceRef.current = [];
                    e.preventDefault();
                    return;
                }

                if (sequenceTimeoutRef.current) clearTimeout(sequenceTimeoutRef.current);
                sequenceTimeoutRef.current = setTimeout(() => {
                    keySequenceRef.current = [];
                }, 2000);
                return;
            }

            if (e.defaultPrevented) return;

            const target = e.target as HTMLElement;
            const isInput =
                target?.tagName === 'INPUT' ||
                target?.tagName === 'TEXTAREA' ||
                (target as HTMLElement & { isContentEditable?: boolean })?.isContentEditable;

            if (isAnyModalOpen) {
                const direction = ARROW_KEY_TO_DIRECTION[e.key];
                if (direction && (!isInput || direction === 'up' || direction === 'down')) {
                    moveFocus(direction);
                    e.preventDefault();
                }
            }

            if (e.key === 'Escape' || e.key === 'Backspace') {
                if (isInput && e.key === 'Backspace') {
                    return;
                }
                if (isAnyModalOpen) {
                    onCloseModals();
                    e.preventDefault();
                }
            }

            if (!isInput && !isAnyModalOpen && e.key.toLowerCase() === 'm') {
                onOpenSettings();
            }
        };

        window.addEventListener('keydown', handleKeyDown, false);
        return () => {
            window.removeEventListener('keydown', handleKeyDown, false);
            if (sequenceTimeoutRef.current) clearTimeout(sequenceTimeoutRef.current);
        };
    }, [isAnyModalOpen, onOpenSettings, onOpenQuickAccess, onToggleDebug, onOpenDebug, onCloseModals]);
}
