import { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
};

// Detect system preference
const getSystemTheme = () => {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
    }
    return 'light';
};

export const ThemeProvider = ({ children }) => {
    const [theme, setTheme] = useState(() => {
        // Priority: localStorage > system preference > default (light)
        const savedTheme = localStorage.getItem('doclink-theme');

        if (savedTheme) {
            return savedTheme;
        }

        // Check if user has visited before
        const hasVisited = localStorage.getItem('doclink-has-visited');

        if (!hasVisited) {
            // First visit - use system preference
            localStorage.setItem('doclink-has-visited', 'true');
            return getSystemTheme();
        }

        // Default to light
        return 'light';
    });

    useEffect(() => {
        const root = document.documentElement;
        const body = document.body;

        // Remove existing theme classes
        root.classList.remove('light', 'dark');

        // Add current theme class
        root.classList.add(theme);

        // Persist
        localStorage.setItem('doclink-theme', theme);

        // Backup styling (direct)
        if (body) {
            body.style.backgroundColor = theme === 'dark' ? '#0f172a' : '#ffffff';
            body.style.color = theme === 'dark' ? '#f1f5f9' : '#111827';
        }

        // Update mobile meta theme color
        try {
            const metaThemeColor = document.querySelector('meta[name="theme-color"]');
            if (metaThemeColor) {
                metaThemeColor.setAttribute('content', theme === 'dark' ? '#0f172a' : '#ffffff');
            }
        } catch (e) {
            console.error('Meta tag update failed', e);
        }

        console.log(`[Theme State] ${theme}. DOM: <html class="${root.className}">`);
    }, [theme]);

    // Listen for system theme changes
    useEffect(() => {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

        const handleChange = (e) => {
            // Only auto-update if user hasn't manually set a preference
            const savedTheme = localStorage.getItem('doclink-theme');
            if (!savedTheme) {
                setTheme(e.matches ? 'dark' : 'light');
            }
        };

        mediaQuery.addEventListener('change', handleChange);
        return () => mediaQuery.removeEventListener('change', handleChange);
    }, []);

    const toggleTheme = () => {
        setTheme(prev => prev === 'light' ? 'dark' : 'light');
    };

    const resetToSystem = () => {
        const systemTheme = getSystemTheme();
        setTheme(systemTheme);
        localStorage.removeItem('doclink-theme');
    };

    const value = {
        theme,
        setTheme,
        toggleTheme,
        resetToSystem,
        isDark: theme === 'dark',
        isLight: theme === 'light'
    };

    return (
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
};

export default ThemeContext;
