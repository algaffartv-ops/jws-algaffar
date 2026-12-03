/**
 * LoginScreen - Premium PIN-based login UI
 * Shows user selection and numeric PIN pad.
 */

import { useState, useCallback, useEffect, useRef, KeyboardEvent } from 'react';
import { Shield, User, X, ChevronLeft } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { ROLE_LABELS, ROLE_COLORS, UserRole } from '../../types/authTypes';
import { motion, AnimatePresence } from 'framer-motion';
import { AccountPickerList, PinDots, NumericKeypad } from './PinPadControls';

interface LoginScreenProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    closable?: boolean;
    forceVerify?: boolean;
    allowedRoles?: UserRole[];
    title?: string;
    subtitle?: string;
}

const LoginScreen = ({
    isOpen,
    onClose,
    onSuccess,
    closable = true,
    forceVerify = false,
    allowedRoles,
    title,
    subtitle,
}: LoginScreenProps) => {
    const { users, login, isAuthenticated } = useAuth();
    const [selectedUser, setSelectedUser] = useState<string | null>(null);
    const [pin, setPin] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [shake, setShake] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const firstKeypadButtonRef = useRef<HTMLButtonElement>(null);
    const firstUserButtonRef = useRef<HTMLButtonElement>(null);

    const displayUsers = allowedRoles ? users.filter((u) => allowedRoles.includes(u.role)) : users;

    useEffect(() => {
        if (isOpen && isAuthenticated && !forceVerify) {
            onSuccess();
        }
    }, [isOpen, isAuthenticated, onSuccess, forceVerify]);

    useEffect(() => {
        if (isOpen && displayUsers.length === 1 && !selectedUser) {
            setSelectedUser(displayUsers[0].username);
        }
    }, [isOpen, displayUsers, selectedUser]);

    useEffect(() => {
        if (isOpen) {
            const timer = setTimeout(() => {
                if (selectedUser) {
                    firstKeypadButtonRef.current?.focus();
                } else if (displayUsers.length > 0) {
                    firstUserButtonRef.current?.focus();
                } else {
                    containerRef.current?.focus();
                }
            }, 80);
            return () => clearTimeout(timer);
        }
    }, [isOpen, selectedUser, displayUsers.length]);

    useEffect(() => {
        if (!isOpen) {
            setSelectedUser(null);
            setPin('');
            setError('');
        }
    }, [isOpen]);

    const handlePinDigit = useCallback(
        (digit: string) => {
            if (pin.length >= 8) return;
            setError('');
            const newPin = pin + digit;
            setPin(newPin);

            if (newPin.length === 6 && selectedUser) {
                setIsLoading(true);
                login(selectedUser, newPin).then((success) => {
                    if (success) {
                        setPin('');
                        onSuccess();
                    } else {
                        setError('PIN salah!');
                        setShake(true);
                        setTimeout(() => setShake(false), 500);
                        setPin('');
                    }
                    setIsLoading(false);
                });
            }
        },
        [pin, selectedUser, login, onSuccess]
    );

    const handleDelete = useCallback(() => {
        setPin((prev: string) => prev.slice(0, -1));
        setError('');
    }, []);

    const handleSubmit = useCallback(async () => {
        if (!selectedUser || pin.length < 4) {
            setError('PIN minimal 4 digit');
            return;
        }

        setIsLoading(true);
        setError('');

        const success = await login(selectedUser, pin);

        if (success) {
            setPin('');
            onSuccess();
        } else {
            setError('PIN salah!');
            setShake(true);
            setTimeout(() => setShake(false), 500);
            setPin('');
        }
        setIsLoading(false);
    }, [selectedUser, pin, login, onSuccess]);

    const handleKeyDown = useCallback(
        (e: KeyboardEvent) => {
            if (e.key >= '0' && e.key <= '9') {
                handlePinDigit(e.key);
            } else if (e.key === 'Backspace') {
                handleDelete();
            } else if (e.key === 'Enter') {
                const target = e.target as HTMLElement;
                if (target && target.tagName === 'BUTTON') {
                    return;
                }
                handleSubmit();
            } else if (e.key === 'Escape') {
                if (selectedUser && displayUsers.length > 1) {
                    setSelectedUser(null);
                    setPin('');
                    setError('');
                } else if (closable) {
                    onClose();
                }
            }
        },
        [handlePinDigit, handleDelete, handleSubmit, onClose, selectedUser, displayUsers.length, closable]
    );

    const selectedRole = users.find((u) => u.username === selectedUser)?.role || 'user';

    return (
        <AnimatePresence>
            {isOpen && (!isAuthenticated || forceVerify) && (
                <motion.div
                    role="dialog"
                    aria-modal="true"
                    data-modal="true"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[10001] flex items-center justify-center bg-black/70 backdrop-blur-md"
                    onKeyDown={handleKeyDown}
                    tabIndex={-1}
                    ref={containerRef}
                >
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.9, opacity: 0, y: 20 }}
                        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                        className="w-[480px] bg-[var(--color-bg-primary)] rounded-3xl border border-[var(--color-border)] shadow-2xl overflow-hidden"
                    >
                        <div className="relative bg-gradient-to-r from-[var(--color-accent)] to-[var(--color-accent)]/80 p-6 text-center">
                            <motion.div
                                initial={{ y: -10, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                transition={{ delay: 0.2 }}
                                className="flex items-center justify-center gap-3 mb-2"
                            >
                                <Shield className="w-7 h-7 text-[var(--color-accent-content)]" />
                                <h2 className="text-2xl font-bold text-[var(--color-accent-content)]">
                                    {title || (closable ? 'Login Pengaturan' : 'Login Aplikasi')}
                                </h2>
                            </motion.div>
                            <motion.p
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.3 }}
                                className="text-sm text-[var(--color-accent-content)]/70"
                            >
                                {subtitle || `Masukkan PIN untuk ${closable ? 'mengakses pengaturan' : 'menjalankan aplikasi'}`}
                            </motion.p>
                            {closable && (
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="absolute top-4 right-4 p-2 rounded-xl text-[var(--color-accent-content)]/60 hover:text-[var(--color-accent-content)] hover:bg-white/10 transition-all"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            )}
                        </div>

                        <div className="p-6">
                            <AnimatePresence mode="wait">
                                {!selectedUser ? (
                                    <AccountPickerList
                                        users={displayUsers}
                                        onSelect={setSelectedUser}
                                        firstButtonRef={firstUserButtonRef}
                                    />
                                ) : (
                                    <motion.div
                                        key="pin-pad"
                                        initial={{ x: 20, opacity: 0 }}
                                        animate={{ x: 0, opacity: 1 }}
                                        exit={{ x: -20, opacity: 0 }}
                                        transition={{ duration: 0.3 }}
                                        className="space-y-6"
                                    >
                                        <div className="flex items-center gap-3">
                                            {displayUsers.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedUser(null);
                                                        setPin('');
                                                        setError('');
                                                    }}
                                                    className="p-2 rounded-xl text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-secondary)] transition-all"
                                                >
                                                    <ChevronLeft className="w-5 h-5" />
                                                </button>
                                            )}
                                            <div className="w-10 h-10 rounded-xl bg-[var(--color-accent)]/10 flex items-center justify-center">
                                                <User className="w-5 h-5 text-[var(--color-accent)]" />
                                            </div>
                                            <div>
                                                <div className="font-bold text-[var(--color-text-primary)]">
                                                    {selectedUser}
                                                </div>
                                                <div className={`text-xs font-semibold ${ROLE_COLORS[selectedRole]}`}>
                                                    {ROLE_LABELS[selectedRole]}
                                                </div>
                                            </div>
                                        </div>

                                        <PinDots length={pin.length} shake={shake} />

                                        {error && (
                                            <motion.div
                                                initial={{ opacity: 0, y: -5 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                className="text-center text-sm font-bold text-red-400"
                                            >
                                                {error}
                                            </motion.div>
                                        )}

                                        <NumericKeypad
                                            closable={closable}
                                            onDigit={handlePinDigit}
                                            onDelete={handleDelete}
                                            onClose={onClose}
                                            firstButtonRef={firstKeypadButtonRef}
                                        />

                                        <motion.button
                                            type="button"
                                            whileTap={{ scale: 0.98 }}
                                            onClick={handleSubmit}
                                            disabled={pin.length < 4 || isLoading}
                                            className="w-full py-4 rounded-2xl bg-[var(--color-accent)] text-[var(--color-accent-content)] font-bold text-lg shadow-lg shadow-[var(--color-accent)]/20 hover:opacity-90 focus:ring-4 focus:ring-white/30 outline-none transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                                        >
                                            {isLoading ? 'Memverifikasi...' : 'MASUK'}
                                        </motion.button>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </motion.div>
                </motion.div>
            )}
            <style>{`
                @keyframes shake {
                    0%, 100% { transform: translateX(0); }
                    20% { transform: translateX(-8px); }
                    40% { transform: translateX(8px); }
                    60% { transform: translateX(-6px); }
                    80% { transform: translateX(6px); }
                }
                .animate-shake {
                    animation: shake 0.4s ease-in-out;
                }
            `}</style>
        </AnimatePresence>
    );
};

export default LoginScreen;
