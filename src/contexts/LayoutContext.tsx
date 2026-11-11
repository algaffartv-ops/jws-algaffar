import { createContext, useContext, useState, ReactNode, useEffect, useCallback } from 'react';
import { LayoutPosition } from '../types/layout';
import { loadSettings, saveSettings } from '../utils/storage';

const STORAGE_KEY = 'layout';
const AUTO_LAYOUT_KEY = 'auto-layout';

interface LayoutContextType {
    currentLayout: LayoutPosition;
    isAutoLayout: boolean;
    setCurrentLayout: (layout: LayoutPosition) => void;
    setIsAutoLayout: (enabled: boolean) => void;
    setRandomLayout: () => void;
}

const LayoutContext = createContext<LayoutContextType | undefined>(undefined);

export const LayoutProvider = ({ children }: { children: ReactNode }) => {
    const [currentLayout, setCurrentLayoutState] = useState<LayoutPosition>('horizontal');
    const [isAutoLayout, setIsAutoLayoutState] = useState(false);
    const [isLoaded, setIsLoaded] = useState(false);

    // Load from storage on mount
    useEffect(() => {
        Promise.all([
            loadSettings<LayoutPosition>(STORAGE_KEY, 'horizontal'),
            loadSettings<boolean>(AUTO_LAYOUT_KEY, false)
        ]).then(([savedLayout, savedAuto]) => {
            setCurrentLayoutState(savedLayout);
            setIsAutoLayoutState(savedAuto);
            setIsLoaded(true);
        });
    }, []);

    // Save to storage when layout changes
    const setCurrentLayout = useCallback((layout: LayoutPosition) => {
        setCurrentLayoutState(layout);
        saveSettings(STORAGE_KEY, layout);
    }, []);

    const setIsAutoLayout = useCallback((enabled: boolean) => {
        setIsAutoLayoutState(enabled);
        saveSettings(AUTO_LAYOUT_KEY, enabled);
    }, []);

    const setRandomLayout = useCallback(() => {
        const layouts: LayoutPosition[] = ['horizontal', 'vertical-left', 'vertical-right'];
        const otherLayouts = layouts.filter(l => l !== currentLayout);
        const randomLayout = otherLayouts[Math.floor(Math.random() * otherLayouts.length)];
        setCurrentLayout(randomLayout);
    }, [currentLayout, setCurrentLayout]);

    // Don't render children until settings are loaded
    if (!isLoaded) return null;

    return (
        <LayoutContext.Provider value={{
            currentLayout,
            isAutoLayout,
            setCurrentLayout,
            setIsAutoLayout,
            setRandomLayout
        }}>
            {children}
        </LayoutContext.Provider>
    );
};

export const useLayout = () => {
    const context = useContext(LayoutContext);
    if (context === undefined) {
        throw new Error('useLayout must be used within a LayoutProvider');
    }
    return context;
};
