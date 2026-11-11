export interface Theme {
    id: string;
    name: string;
    color: string;
    isCustom?: boolean; // Flag to identify user-created themes

    // CSS Variables for dynamic injection
    bgPrimary: string;
    bgSecondary: string;
    accent: string;
    accentHover: string;
    panelBg: string;
    accentContent: string;
    textPrimary: string;
    textSecondary: string;
    border: string;
    accentShadow: string;
}

// Default system palette (fallback)
export const DEFAULT_PALETTE = {
    textPrimary: 'rgba(255, 255, 255, 0.87)',
    textSecondary: '#9ca3af',
    border: 'rgba(255, 255, 255, 0.1)',
    accentShadow: 'rgba(59, 130, 246, 0.4)'
};

export const DEFAULT_THEMES: Theme[] = [
    {
        id: 'default',
        name: 'Default',
        color: '#3b82f6',
        bgPrimary: '#0f0f0f',
        bgSecondary: '#1a1a1a',
        accent: '#3b82f6',
        accentHover: '#2563eb',
        panelBg: 'rgba(15, 23, 42, 0.6)',
        accentContent: '#ffffff',
        textPrimary: DEFAULT_PALETTE.textPrimary,
        textSecondary: DEFAULT_PALETTE.textSecondary,
        border: DEFAULT_PALETTE.border,
        accentShadow: DEFAULT_PALETTE.accentShadow
    },
    {
        id: 'emerald',
        name: 'Emerald',
        color: '#10b981',
        bgPrimary: '#022c22',
        bgSecondary: '#064e3b',
        accent: '#10b981',
        accentHover: '#059669',
        panelBg: 'rgba(6, 78, 59, 0.6)',
        accentContent: '#ffffff',
        textPrimary: DEFAULT_PALETTE.textPrimary,
        textSecondary: DEFAULT_PALETTE.textSecondary,
        border: DEFAULT_PALETTE.border,
        accentShadow: 'rgba(16, 185, 129, 0.4)'
    },
    {
        id: 'midnight',
        name: 'Midnight',
        color: '#8b5cf6', // Fixed from #12108aff to match accent
        bgPrimary: '#1e1b4b',
        bgSecondary: '#312e81',
        accent: '#8b5cf6',
        accentHover: '#7c3aed',
        panelBg: 'rgba(49, 46, 129, 0.6)',
        accentContent: '#ffffff',
        textPrimary: DEFAULT_PALETTE.textPrimary,
        textSecondary: DEFAULT_PALETTE.textSecondary,
        border: DEFAULT_PALETTE.border,
        accentShadow: 'rgba(139, 92, 246, 0.4)'
    },
    {
        id: 'sunset',
        name: 'Sunset',
        color: '#f43f5e',
        bgPrimary: '#450a0a',
        bgSecondary: '#7f1d1d',
        accent: '#f43f5e',
        accentHover: '#e11d48',
        panelBg: 'rgba(127, 29, 29, 0.6)',
        accentContent: '#ffffff',
        textPrimary: DEFAULT_PALETTE.textPrimary,
        textSecondary: DEFAULT_PALETTE.textSecondary,
        border: DEFAULT_PALETTE.border,
        accentShadow: 'rgba(244, 63, 94, 0.4)'
    },
    {
        id: 'ocean',
        name: 'Ocean',
        color: '#06b6d4',
        bgPrimary: '#083344',
        bgSecondary: '#164e63',
        accent: '#06b6d4',
        accentHover: '#0891b2',
        panelBg: 'rgba(22, 78, 99, 0.6)',
        accentContent: '#ffffff',
        textPrimary: DEFAULT_PALETTE.textPrimary,
        textSecondary: DEFAULT_PALETTE.textSecondary,
        border: DEFAULT_PALETTE.border,
        accentShadow: 'rgba(6, 182, 212, 0.4)'
    },
    {
        id: 'earth',
        name: 'Earth',
        color: '#d97706',
        bgPrimary: '#271c19',
        bgSecondary: '#451a03',
        accent: '#d97706',
        accentHover: '#b45309',
        panelBg: 'rgba(69, 26, 3, 0.6)',
        accentContent: '#ffffff',
        textPrimary: DEFAULT_PALETTE.textPrimary,
        textSecondary: DEFAULT_PALETTE.textSecondary,
        border: DEFAULT_PALETTE.border,
        accentShadow: 'rgba(217, 119, 6, 0.4)'
    },
    {
        id: 'luxury',
        name: 'Luxury',
        color: '#eab308',
        bgPrimary: '#000000',
        bgSecondary: '#1c1917',
        accent: '#eab308',
        accentHover: '#ca8a04',
        panelBg: 'rgba(28, 25, 23, 0.8)',
        accentContent: '#1c1917',
        textPrimary: DEFAULT_PALETTE.textPrimary,
        textSecondary: DEFAULT_PALETTE.textSecondary,
        border: 'rgba(234, 179, 8, 0.2)',
        accentShadow: 'rgba(0, 0, 0, 0.3)'
    },
    {
        id: 'minimal',
        name: 'Minimal',
        color: '#ffffff',
        bgPrimary: '#18181b', // Zinc 900
        bgSecondary: '#27272a',
        accent: '#ffffff',
        accentHover: '#e4e4e7',
        panelBg: 'rgba(39, 39, 42, 0.6)',
        accentContent: '#18181b',
        textPrimary: '#ffffff',
        textSecondary: DEFAULT_PALETTE.textSecondary,
        border: 'rgba(255, 255, 255, 0.2)',
        accentShadow: 'rgba(0, 0, 0, 0.25)'
    },
    {
        id: 'royal-gold',
        name: 'Royal Gold',
        color: '#facc15',
        bgPrimary: '#0c0a09', // Darkest stone
        bgSecondary: '#1c1917',
        accent: '#facc15', // Vibrant Gold
        accentHover: '#eab308',
        panelBg: 'rgba(28, 25, 23, 0.85)',
        accentContent: '#0c0a09',
        textPrimary: '#fef3c7',
        textSecondary: '#fbbf24',
        border: 'rgba(250, 204, 21, 0.3)',
        accentShadow: 'rgba(250, 204, 21, 0.4)'
    },
    {
        id: 'deep-ocean',
        name: 'Deep Ocean',
        color: '#0ea5e9',
        bgPrimary: '#020617', // Darkest Blue
        bgSecondary: '#0f172a',
        accent: '#38bdf8', // Light Cyan Blue accent
        accentHover: '#0ea5e9',
        panelBg: 'rgba(15, 23, 42, 0.85)',
        accentContent: '#ffffff',
        textPrimary: '#f0f9ff',
        textSecondary: '#7dd3fc',
        border: 'rgba(56, 189, 248, 0.25)',
        accentShadow: 'rgba(56, 189, 248, 0.35)'
    },
    {
        id: 'obsidian-emerald',
        name: 'Obsidian Emerald',
        color: '#10b981',
        bgPrimary: '#050505', // True Black depth
        bgSecondary: '#0a0a0a',
        accent: '#00ff9d', // Neon Emerald accent for contrast
        accentHover: '#10b981',
        panelBg: 'rgba(10, 10, 10, 0.9)',
        accentContent: '#000000',
        textPrimary: '#ecfdf5',
        textSecondary: '#34d399',
        border: 'rgba(0, 255, 157, 0.2)',
        accentShadow: 'rgba(0, 255, 157, 0.3)'
    },
    {
        id: 'purple-rain',
        name: 'Purple Rain',
        color: '#a855f7',
        bgPrimary: '#0f0720', // Deep Night Purple
        bgSecondary: '#1e0c3a',
        accent: '#d8b4fe', // Soft Lavender highlight
        accentHover: '#c084fc',
        panelBg: 'rgba(30, 12, 58, 0.85)',
        accentContent: '#0f0720',
        textPrimary: '#f5f3ff',
        textSecondary: '#c084fc',
        border: 'rgba(216, 180, 254, 0.25)',
        accentShadow: 'rgba(216, 180, 254, 0.35)'
    },
    {
        id: 'aurora-night',
        name: 'Aurora Night',
        color: '#22d3ee',
        bgPrimary: '#020617', // Slate 950
        bgSecondary: '#0f172a',
        accent: '#22d3ee', // Cyan 400
        accentHover: '#0891b2',
        panelBg: 'rgba(15, 23, 42, 0.7)',
        accentContent: '#020617',
        textPrimary: '#f8fafc',
        textSecondary: '#94a3b8',
        border: 'rgba(34, 211, 238, 0.2)',
        accentShadow: 'rgba(34, 211, 238, 0.3)'
    },
    {
        id: 'islamic-marble',
        name: 'Islamic Marble',
        color: '#fbbf24',
        bgPrimary: '#06201b', // Extremely dark emerald
        bgSecondary: '#052e16',
        accent: '#fbbf24', // Amber 400
        accentHover: '#f59e0b',
        panelBg: 'rgba(5, 46, 22, 0.75)',
        accentContent: '#06201b',
        textPrimary: '#fef3c7',
        textSecondary: '#fcd34d',
        border: 'rgba(251, 191, 36, 0.25)',
        accentShadow: 'rgba(251, 191, 36, 0.4)'
    },
    {
        id: 'midnight-forest',
        name: 'Midnight Forest',
        color: '#10b981',
        bgPrimary: '#01120a',
        bgSecondary: '#022c22',
        accent: '#10b981', // Emerald 500
        accentHover: '#059669',
        panelBg: 'rgba(2, 44, 34, 0.7)',
        accentContent: '#ffffff',
        textPrimary: '#ecfdf5',
        textSecondary: '#6ee7b7',
        border: 'rgba(16, 185, 129, 0.2)',
        accentShadow: 'rgba(16, 185, 129, 0.3)'
    },
    {
        id: 'royal-desert',
        name: 'Royal Desert',
        color: '#d97706',
        bgPrimary: '#1c1917', // Stone 900
        bgSecondary: '#292524',
        accent: '#fbbf24', // Amber 400
        accentHover: '#f59e0b',
        panelBg: 'rgba(41, 37, 36, 0.75)',
        accentContent: '#1c1917',
        textPrimary: '#fafaf9',
        textSecondary: '#d6d3d1',
        border: 'rgba(251, 191, 36, 0.2)',
        accentShadow: 'rgba(217, 119, 6, 0.3)'
    },
    {
        id: 'cyber-silk',
        name: 'Cyber Silk',
        color: '#f472b6',
        bgPrimary: '#030712', // Gray 950
        bgSecondary: '#111827',
        accent: '#f472b6', // Pink 400
        accentHover: '#ec4899',
        panelBg: 'rgba(17, 24, 39, 0.7)',
        accentContent: '#ffffff',
        textPrimary: '#f9fafb',
        textSecondary: '#d1d5db',
        border: 'rgba(244, 114, 182, 0.2)',
        accentShadow: 'rgba(244, 114, 182, 0.3)'
    }
];
