/**
 * Auth Types - User Role System
 * Local PIN-based authentication with 3 roles
 */

// ==================== ROLE TYPES ====================

export type UserRole = 'superadmin' | 'admin' | 'user';

export interface UserAccount {
    id: string;
    username: string;
    pinHash: string;       // SHA-256 hashed PIN
    role: UserRole;
    createdAt: string;     // ISO date string
}

// ==================== TAB PERMISSIONS ====================

/**
 * Settings tab IDs (must match SettingsModal Tab type)
 */
export type SettingsTab =
    | 'brand' | 'masjidQr' | 'onlineFinance' | 'themes' | 'layout' | 'clock'
    | 'prayer' | 'audio' | 'customAudio' | 'state'
    | 'overlayText' | 'info' | 'slides' | 'media'
    | 'jumat' | 'ramadhan' | 'idulFitri' | 'idulAdha'
    | 'live' | 'switches' | 'network' | 'remote_help' | 'backup' | 'logs'
    | 'standbySlideshow'
    | 'userManagement';

/**
 * Tabs restricted from 'user' role
 * User CANNOT access these tabs
 */
const RESTRICTED_TABS_USER: SettingsTab[] = [
    'brand',           // Identitas
    'prayer',          // Waktu Sholat
    'audio',           // Audio Sholat
    'state',           // State Machine
    'switches',        // Hardware Saklar
    'network',         // Jaringan / Remote
    'backup',          // Backup & Restore
    'userManagement',  // Kelola User
];

/**
 * Tabs restricted from 'admin' role
 * Admin cannot manage users
 */
const RESTRICTED_TABS_ADMIN: SettingsTab[] = [
    'userManagement',
];

/**
 * Check if a role has access to a specific tab
 */
export const hasTabAccess = (role: UserRole, tab: SettingsTab): boolean => {
    switch (role) {
        case 'superadmin':
            return true; // Full access
        case 'admin':
            return !RESTRICTED_TABS_ADMIN.includes(tab);
        case 'user':
            return !RESTRICTED_TABS_USER.includes(tab);
        default:
            return false;
    }
};

// ==================== ROLE LABELS ====================

export const ROLE_LABELS: Record<UserRole, string> = {
    superadmin: 'Super Admin',
    admin: 'Admin',
    user: 'User',
};

export const ROLE_COLORS: Record<UserRole, string> = {
    superadmin: 'text-amber-400',
    admin: 'text-blue-400',
    user: 'text-emerald-400',
};

// ==================== PIN HASHING ====================

/**
 * Hash a PIN using SHA-256 (browser-native crypto)
 */
export const hashPin = async (pin: string): Promise<string> => {
    const encoder = new TextEncoder();
    const data = encoder.encode(pin);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

// ==================== DEFAULT ACCOUNTS ====================

/**
 * Pre-hashed PIN for "732911" using SHA-256
 * Computed once to avoid async init issues
 */
export const DEFAULT_SUPERADMIN_PIN_HASH = '21ed82c6b4b99e7cc87887827495474963e28742fd212bebf3c01d49b0e2f12a';

export const DEFAULT_USERS: UserAccount[] = [
    {
        id: 'sa-default',
        username: 'admin',
        pinHash: DEFAULT_SUPERADMIN_PIN_HASH,
        role: 'superadmin',
        createdAt: new Date().toISOString(),
    },
];
