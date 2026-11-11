import { createContext, useContext, useState, ReactNode, useEffect, useCallback, useMemo, useRef } from 'react';
import { DEFAULT_THEMES, Theme } from '../themes';
import { loadSettings, saveSettings } from '../utils/storage';

const STORAGE_KEY = 'theme';
const CUSTOM_THEMES_KEY = 'custom-themes';
const AUTO_THEME_KEY = 'auto-theme';
const SCHEDULE_KEY = 'daily-theme-schedule';
const SCHEDULE_DATE_KEY = 'daily-theme-date';

interface ThemeContextType {
    currentTheme: string;
    isAutoTheme: boolean;
    setCurrentTheme: (themeId: string) => void;
    setIsAutoTheme: (enabled: boolean) => void;
    setRandomTheme: () => void;
    availableThemes: Theme[];
    customThemes: Theme[];
    saveCustomTheme: (theme: Theme) => void;
    deleteCustomTheme: (themeId: string) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
    const [currentTheme, setCurrentThemeState] = useState('default');
    const [isAutoTheme, setIsAutoThemeState] = useState(false);
    const [customThemes, setCustomThemesState] = useState<Theme[]>([]);
    const [dailySchedule, setDailySchedule] = useState<string[]>([]);
    const [isLoaded, setIsLoaded] = useState(false);

    // Load from storage on mount
    useEffect(() => {
        Promise.all([
            loadSettings<string>(STORAGE_KEY, 'default'),
            loadSettings<boolean>(AUTO_THEME_KEY, false),
            loadSettings<Theme[]>(CUSTOM_THEMES_KEY, []),
            loadSettings<string[]>(SCHEDULE_KEY, []),
            loadSettings<string>(SCHEDULE_DATE_KEY, '')
        ]).then(([savedTheme, savedAuto, savedCustomThemes, savedSchedule, savedDate]) => {
            setCurrentThemeState(savedTheme);
            setIsAutoThemeState(savedAuto);
            setCustomThemesState(savedCustomThemes || []);
            
            const todayStr = new Date().toDateString();
            if (savedDate === todayStr && savedSchedule.length === 24) {
                setDailySchedule(savedSchedule);
            } else {
                // Generate new schedule for today
                const newSchedule = generateDailySchedule();
                setDailySchedule(newSchedule);
                saveSettings(SCHEDULE_KEY, newSchedule);
                saveSettings(SCHEDULE_DATE_KEY, todayStr);
            }
            
            setIsLoaded(true);
        });
    }, []);

    // Utility: Generate a random 24-hour schedule from 17 themes
    const generateDailySchedule = () => {
        const themeIds = DEFAULT_THEMES.map(t => t.id);
        const shuffled = [...themeIds].sort(() => Math.random() - 0.5);
        
        // Fill up to 24 slots
        let schedule = [...shuffled];
        const remaining = 24 - themeIds.length;
        
        for (let i = 0; i < remaining; i++) {
            let last = schedule[schedule.length - 1];
            let candidates = themeIds.filter(id => id !== last);
            let next = candidates[Math.floor(Math.random() * candidates.length)];
            schedule.push(next);
        }
        
        // Final shuffle 24 items but ensure no adjacent same themes
        // (Simplified: just use the sequential-random approach)
        return schedule;
    };

    // Memoize the combined list of themes
    const availableThemes = useMemo(() => {
        // Create a map to allow custom themes to override defaults if they have the same ID
        // (Though usually they will have unique IDs)
        const themeMap = new Map<string, Theme>();

        DEFAULT_THEMES.forEach(t => themeMap.set(t.id, t));
        customThemes.forEach(t => themeMap.set(t.id, t));

        return Array.from(themeMap.values());
    }, [customThemes]);

    // Apply CSS Variables whenever the current theme changes
    useEffect(() => {
        if (!isLoaded) return;

        const activeThemeObj = availableThemes.find(t => t.id === currentTheme) || DEFAULT_THEMES[0];
        const root = document.documentElement;

        root.style.setProperty('--color-bg-primary', activeThemeObj.bgPrimary);
        root.style.setProperty('--color-bg-secondary', activeThemeObj.bgSecondary);
        root.style.setProperty('--color-accent', activeThemeObj.accent);
        root.style.setProperty('--color-accent-hover', activeThemeObj.accentHover);
        root.style.setProperty('--color-panel-bg', activeThemeObj.panelBg);
        root.style.setProperty('--color-accent-content', activeThemeObj.accentContent);
        root.style.setProperty('--color-text-primary', activeThemeObj.textPrimary);
        root.style.setProperty('--color-text-secondary', activeThemeObj.textSecondary);
        root.style.setProperty('--color-border', activeThemeObj.border);
        root.style.setProperty('--color-accent-shadow', activeThemeObj.accentShadow);

    }, [currentTheme, availableThemes, isLoaded]);

    // Save to storage when theme changes
    const setCurrentTheme = useCallback((themeId: string) => {
        setCurrentThemeState(themeId);
        saveSettings(STORAGE_KEY, themeId);
    }, []);

    const setIsAutoTheme = useCallback((enabled: boolean) => {
        setIsAutoThemeState(enabled);
        saveSettings(AUTO_THEME_KEY, enabled);
    }, []);

    const setRandomTheme = useCallback(() => {
        setCurrentThemeState(prev => {
            const otherThemes = availableThemes.filter(t => t.id !== prev);
            if (otherThemes.length === 0) return prev;
            const randomTheme = otherThemes[Math.floor(Math.random() * otherThemes.length)];
            saveSettings(STORAGE_KEY, randomTheme.id);
            return randomTheme.id;
        });
    }, [availableThemes]);

    const saveCustomTheme = useCallback((theme: Theme) => {
        setCustomThemesState(prev => {
            // Update existing or add new
            const exists = prev.some(t => t.id === theme.id);
            const newThemes = exists
                ? prev.map(t => t.id === theme.id ? theme : t)
                : [...prev, { ...theme, isCustom: true }];

            saveSettings(CUSTOM_THEMES_KEY, newThemes);
            return newThemes;
        });

        // If they just saved the currently active theme (e.g. editing it), 
        // the availableThemes useMemo and the useEffect will automatically re-apply the CSS vars.
        // If it's a new theme and we want to activate it, we can call setCurrentTheme manually after this.
    }, []);

    const deleteCustomTheme = useCallback((themeId: string) => {
        setCustomThemesState(prev => {
            const newThemes = prev.filter(t => t.id !== themeId);
            saveSettings(CUSTOM_THEMES_KEY, newThemes);
            return newThemes;
        });

        // Fallback to default if we deleted the active theme
        if (currentTheme === themeId) {
            setCurrentTheme('default');
        }
    }, [currentTheme, setCurrentTheme]);

    const checkInProgress = useRef(false);

    // Logic for Auto Theme Rotation every 1 hour
    // IMPORTANT: This useEffect MUST be before any conditional return (Rules of Hooks)
    useEffect(() => {
        if (!isLoaded || !isAutoTheme || dailySchedule.length !== 24) return;

        const checkRotation = async () => {
            if (checkInProgress.current) return;
            checkInProgress.current = true;

            try {
                const now = new Date();
                const currentHour = now.getHours();
                const todayStr = now.toDateString();

                const savedDate = await loadSettings<string>(SCHEDULE_DATE_KEY, '');
                
                if (savedDate !== todayStr) {
                    const newSchedule = generateDailySchedule();
                    setDailySchedule(newSchedule);
                    await saveSettings(SCHEDULE_KEY, newSchedule);
                    await saveSettings(SCHEDULE_DATE_KEY, todayStr);
                } else {
                    setCurrentThemeState(prev => {
                        const target = dailySchedule[currentHour];
                        if (target && target !== prev) {
                            return target;
                        }
                        return prev;
                    });
                }
            } finally {
                checkInProgress.current = false;
            }
        };

        checkRotation();
        const interval = setInterval(checkRotation, 60000);
        return () => clearInterval(interval);
    }, [isAutoTheme, isLoaded]);

    // Don't render children until settings are loaded
    if (!isLoaded) return null;

    return (
        <ThemeContext.Provider value={{
            currentTheme,
            isAutoTheme,
            setCurrentTheme,
            setIsAutoTheme,
            setRandomTheme,
            availableThemes,
            customThemes,
            saveCustomTheme,
            deleteCustomTheme
        }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
};
