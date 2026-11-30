/**
 * Auth Context - Local PIN-based authentication
 * Manages user accounts and session state via localStorage
 */

import { createContext, useContext, useState, useCallback, useEffect, useRef, ReactNode } from 'react';
import { UserAccount, UserRole, DEFAULT_USERS, hashPin, hasTabAccess, SettingsTab } from '../types/authTypes';
import {
    PinLockoutTracker,
    getOrCreateDeviceCode,
    generateChallengeCode,
    verifyRecoveryCode,
} from '../utils/authRecovery';

// ==================== STORAGE KEYS ====================

const STORAGE_KEY_USERS = 'jws_auth_users';
const STORAGE_KEY_SESSION = 'jws_auth_session';

// ==================== CONTEXT TYPE ====================

interface AuthContextValue {
    // State
    currentUser: UserAccount | null;
    users: UserAccount[];
    isAuthenticated: boolean;
    lockoutRemainingSeconds: number;
    failedAttempts: number;
    deviceCode: string;

    // Auth actions
    login: (username: string, pin: string) => Promise<boolean>;
    logout: () => void;

    // Offline PIN Recovery (compatible with tools/pin_recovery_generator.html)
    generateRecoveryChallenge: () => string;
    recoverSuperadminPin: (
        challengeCode: string,
        recoveryCode: string,
        newPin: string
    ) => Promise<{ success: boolean; error?: string }>;

    // Permission check
    hasAccess: (tab: SettingsTab) => boolean;

    // User management (superadmin only)
    addUser: (username: string, pin: string, role: UserRole) => Promise<{ success: boolean; error?: string }>;
    updateUser: (id: string, updates: { username?: string; pin?: string; role?: UserRole }) => Promise<{ success: boolean; error?: string }>;
    removeUser: (id: string) => { success: boolean; error?: string };
}

const AuthContext = createContext<AuthContextValue | null>(null);

// ==================== HELPERS ====================

const loadUsers = (): UserAccount[] => {
    try {
        const stored = localStorage.getItem(STORAGE_KEY_USERS);
        if (stored) {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed) && parsed.length > 0) {
                return parsed;
            }
        }
    } catch (e) {
        console.error('Failed to load users from localStorage', e);
    }
    // Initialize with defaults
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(DEFAULT_USERS));
    return [...DEFAULT_USERS];
};

const saveUsers = (users: UserAccount[]) => {
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
};

const loadSession = (users: UserAccount[]): UserAccount | null => {
    try {
        const sessionId = localStorage.getItem(STORAGE_KEY_SESSION);
        if (sessionId) {
            return users.find(u => u.id === sessionId) || null;
        }
    } catch (e) {
        console.error('Failed to load session', e);
    }
    return null;
};

// ==================== PROVIDER ====================

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [users, setUsers] = useState<UserAccount[]>(loadUsers);
    const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => loadSession(loadUsers()));
    const lockoutRef = useRef(new PinLockoutTracker(5, 60_000));
    const [lockoutRemainingSeconds, setLockoutRemainingSeconds] = useState(0);
    const [failedAttempts, setFailedAttempts] = useState(0);
    const [deviceCode] = useState<string>(() => getOrCreateDeviceCode());

    // Tick lockout countdown every second while locked
    useEffect(() => {
        if (lockoutRemainingSeconds <= 0) return;
        const timer = setInterval(() => {
            const rem = lockoutRef.current.remainingLockoutSeconds();
            setLockoutRemainingSeconds(rem);
            if (rem <= 0) {
                setFailedAttempts(lockoutRef.current.currentFailedAttempts());
            }
        }, 1000);
        return () => clearInterval(timer);
    }, [lockoutRemainingSeconds]);

    // Sync users to localStorage whenever they change
    useEffect(() => {
        saveUsers(users);
    }, [users]);

    const login = useCallback(async (username: string, pin: string): Promise<boolean> => {
        const rem = lockoutRef.current.remainingLockoutSeconds();
        if (rem > 0) {
            setLockoutRemainingSeconds(rem);
            return false;
        }

        const user = users.find(u => u.username.toLowerCase() === username.toLowerCase());
        if (!user) {
            lockoutRef.current.recordFailure();
            setFailedAttempts(lockoutRef.current.currentFailedAttempts());
            setLockoutRemainingSeconds(lockoutRef.current.remainingLockoutSeconds());
            return false;
        }

        const pinHashed = await hashPin(pin);
        if (pinHashed !== user.pinHash) {
            lockoutRef.current.recordFailure();
            setFailedAttempts(lockoutRef.current.currentFailedAttempts());
            setLockoutRemainingSeconds(lockoutRef.current.remainingLockoutSeconds());
            return false;
        }

        lockoutRef.current.recordSuccess();
        setFailedAttempts(0);
        setLockoutRemainingSeconds(0);
        setCurrentUser(user);
        localStorage.setItem(STORAGE_KEY_SESSION, user.id);
        return true;
    }, [users]);

    const generateRecoveryChallenge = useCallback(() => generateChallengeCode(6), []);

    const recoverSuperadminPin = useCallback(async (
        challengeCode: string,
        recoveryCode: string,
        newPin: string
    ): Promise<{ success: boolean; error?: string }> => {
        if (newPin.trim().length < 4) {
            return { success: false, error: 'PIN baru minimal 4 digit.' };
        }
        const valid = await verifyRecoveryCode(deviceCode, challengeCode, recoveryCode);
        if (!valid) {
            return { success: false, error: 'Kode pemulihan tidak valid atau sudah kedaluwarsa.' };
        }
        const newHash = await hashPin(newPin.trim());
        setUsers((prev) =>
            prev.map((u) => (u.role === 'superadmin' ? { ...u, pinHash: newHash } : u))
        );
        lockoutRef.current.recordSuccess();
        setFailedAttempts(0);
        setLockoutRemainingSeconds(0);
        return { success: true };
    }, [deviceCode]);

    const logout = useCallback(() => {
        setCurrentUser(null);
        localStorage.removeItem(STORAGE_KEY_SESSION);
    }, []);

    const hasAccess = useCallback((tab: SettingsTab): boolean => {
        if (!currentUser) return false;
        return hasTabAccess(currentUser.role, tab);
    }, [currentUser]);

    const addUser = useCallback(async (username: string, pin: string, role: UserRole) => {
        // Validate
        if (!username.trim()) return { success: false, error: 'Username tidak boleh kosong' };
        if (pin.length < 4) return { success: false, error: 'PIN minimal 4 digit' };
        if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
            return { success: false, error: 'Username sudah digunakan' };
        }

        const newUser: UserAccount = {
            id: `u-${Date.now()}`,
            username: username.trim(),
            pinHash: await hashPin(pin),
            role,
            createdAt: new Date().toISOString(),
        };

        setUsers(prev => [...prev, newUser]);
        return { success: true };
    }, [users]);

    const updateUser = useCallback(async (id: string, updates: { username?: string; pin?: string; role?: UserRole }) => {
        const user = users.find(u => u.id === id);
        if (!user) return { success: false, error: 'User tidak ditemukan' };

        // Prevent changing the last superadmin's role
        if (user.role === 'superadmin' && updates.role && updates.role !== 'superadmin') {
            const superadminCount = users.filter(u => u.role === 'superadmin').length;
            if (superadminCount <= 1) {
                return { success: false, error: 'Tidak dapat mengubah role superadmin terakhir' };
            }
        }

        // Validate username uniqueness
        if (updates.username && updates.username.toLowerCase() !== user.username.toLowerCase()) {
            if (users.some(u => u.id !== id && u.username.toLowerCase() === updates.username!.toLowerCase())) {
                return { success: false, error: 'Username sudah digunakan' };
            }
        }

        const updatedUser: UserAccount = {
            ...user,
            username: updates.username?.trim() || user.username,
            pinHash: updates.pin ? await hashPin(updates.pin) : user.pinHash,
            role: updates.role || user.role,
        };

        setUsers(prev => prev.map(u => u.id === id ? updatedUser : u));

        // Update session if current user was updated
        if (currentUser?.id === id) {
            setCurrentUser(updatedUser);
        }

        return { success: true };
    }, [users, currentUser]);

    const removeUser = useCallback((id: string) => {
        const user = users.find(u => u.id === id);
        if (!user) return { success: false, error: 'User tidak ditemukan' };

        // Prevent deleting the last superadmin
        if (user.role === 'superadmin') {
            const superadminCount = users.filter(u => u.role === 'superadmin').length;
            if (superadminCount <= 1) {
                return { success: false, error: 'Tidak dapat menghapus superadmin terakhir' };
            }
        }

        // If deleting current user, logout
        if (currentUser?.id === id) {
            logout();
        }

        setUsers(prev => prev.filter(u => u.id !== id));
        return { success: true };
    }, [users, currentUser, logout]);

    return (
        <AuthContext.Provider value={{
            currentUser,
            users,
            isAuthenticated: !!currentUser,
            lockoutRemainingSeconds,
            failedAttempts,
            deviceCode,
            login,
            logout,
            generateRecoveryChallenge,
            recoverSuperadminPin,
            hasAccess,
            addUser,
            updateUser,
            removeUser,
        }}>
            {children}
        </AuthContext.Provider>
    );
};

// ==================== HOOK ====================

export const useAuth = (): AuthContextValue => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
};
