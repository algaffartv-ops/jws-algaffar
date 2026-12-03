import React, { RefObject } from 'react';
import { User, Lock, X, Delete } from 'lucide-react';
import { motion } from 'framer-motion';
import { ROLE_LABELS, ROLE_COLORS, UserAccount } from '../../types/authTypes';

export interface AccountPickerListProps {
    users: UserAccount[];
    onSelect: (username: string) => void;
    firstButtonRef?: RefObject<HTMLButtonElement | null>;
}

export const AccountPickerList: React.FC<AccountPickerListProps> = ({
    users,
    onSelect,
    firstButtonRef,
}) => (
    <motion.div
        key="user-selection"
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 20, opacity: 0 }}
        transition={{ duration: 0.3 }}
        className="space-y-3"
    >
        <h3 className="text-sm font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-4">
            Pilih Akun
        </h3>
        {users.map((user, idx) => (
            <motion.button
                key={user.id}
                type="button"
                ref={idx === 0 ? firstButtonRef : undefined}
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: idx * 0.05 }}
                onClick={() => onSelect(user.username)}
                className="w-full flex items-center gap-4 p-4 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] hover:border-[var(--color-accent)] hover:bg-[var(--color-accent)]/5 focus:ring-2 focus:ring-[var(--color-accent)] focus:bg-[var(--color-accent)]/10 outline-none transition-all group"
            >
                <div className="w-12 h-12 rounded-xl bg-[var(--color-accent)]/10 flex items-center justify-center group-hover:bg-[var(--color-accent)]/20 group-focus:bg-[var(--color-accent)]/20 transition-all">
                    <User className="w-6 h-6 text-[var(--color-accent)]" />
                </div>
                <div className="flex-1 text-left">
                    <div className="font-bold text-[var(--color-text-primary)]">{user.username}</div>
                    <div className={`text-xs font-semibold ${ROLE_COLORS[user.role]}`}>
                        {ROLE_LABELS[user.role]}
                    </div>
                </div>
                <Lock className="w-4 h-4 text-[var(--color-text-secondary)] opacity-40" />
            </motion.button>
        ))}
    </motion.div>
);

export interface PinDotsProps {
    length: number;
    maxDots?: number;
    shake?: boolean;
}

export const PinDots: React.FC<PinDotsProps> = ({ length, maxDots = 6, shake = false }) => (
    <div className={`flex justify-center gap-3 py-4 ${shake ? 'animate-shake' : ''}`}>
        {Array.from({ length: maxDots }, (_, i) => (
            <motion.div
                key={i}
                animate={
                    i < length
                        ? { scale: 1.2, backgroundColor: 'var(--color-accent)' }
                        : { scale: 1, backgroundColor: 'var(--color-bg-secondary)' }
                }
                className={`w-4 h-4 rounded-full transition-all duration-200 ${
                    i < length
                        ? 'bg-[var(--color-accent)] shadow-lg shadow-[var(--color-accent)]/30'
                        : 'bg-[var(--color-bg-secondary)] border-2 border-[var(--color-border)]'
                }`}
            />
        ))}
    </div>
);

export interface NumericKeypadProps {
    closable: boolean;
    onDigit: (digit: string) => void;
    onDelete: () => void;
    onClose: () => void;
    firstButtonRef?: RefObject<HTMLButtonElement | null>;
}

const NUM_PAD_KEYS = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['back', '0', 'del'],
];

export const NumericKeypad: React.FC<NumericKeypadProps> = ({
    closable,
    onDigit,
    onDelete,
    onClose,
    firstButtonRef,
}) => (
    <div className="grid grid-cols-3 gap-3">
        {NUM_PAD_KEYS.flat().map((key) => {
            if (key === 'back') {
                if (!closable) {
                    return <div key={key} className="h-14" />;
                }
                return (
                    <button
                        key={key}
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup"
                        className="h-14 flex items-center justify-center rounded-2xl bg-red-500/10 text-red-400 font-bold text-sm hover:bg-red-500/20 focus:ring-2 focus:ring-red-500 outline-none transition-all"
                    >
                        <X className="w-5 h-5" />
                    </button>
                );
            }
            if (key === 'del') {
                return (
                    <button
                        key={key}
                        type="button"
                        onClick={onDelete}
                        aria-label="Hapus digit"
                        className="h-14 flex items-center justify-center rounded-2xl bg-[var(--color-bg-secondary)] text-[var(--color-text-secondary)] font-bold hover:bg-[var(--color-accent)]/10 hover:text-[var(--color-accent)] focus:ring-2 focus:ring-[var(--color-accent)] outline-none transition-all"
                    >
                        <Delete className="w-5 h-5" />
                    </button>
                );
            }
            return (
                <motion.button
                    key={key}
                    type="button"
                    ref={key === '1' ? firstButtonRef : undefined}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => onDigit(key)}
                    className="h-14 flex items-center justify-center rounded-2xl bg-[var(--color-bg-secondary)] text-[var(--color-text-primary)] text-xl font-bold hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-content)] focus:ring-2 focus:ring-[var(--color-accent)] outline-none transition-all border border-[var(--color-border)]"
                >
                    {key}
                </motion.button>
            );
        })}
    </div>
);
