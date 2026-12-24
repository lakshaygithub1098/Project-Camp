import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { STORAGE_KEYS } from '@/lib/constants';
export const ThemeContext = createContext(null);
const DARK_QUERY = '(prefers-color-scheme: dark)';
function readStoredPreference() {
    try {
        const stored = localStorage.getItem(STORAGE_KEYS.theme);
        if (stored === 'light' || stored === 'dark' || stored === 'system')
            return stored;
    }
    catch {
        /* ignore */
    }
    return 'system';
}
function systemTheme() {
    return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';
}
export function ThemeProvider({ children }) {
    const [preference, setPreferenceState] = useState(readStoredPreference);
    const [systemValue, setSystemValue] = useState(systemTheme);
    const resolved = preference === 'system' ? systemValue : preference;
    // Track OS-level changes so "system" stays live.
    useEffect(() => {
        const media = window.matchMedia(DARK_QUERY);
        const onChange = (event) => {
            setSystemValue(event.matches ? 'dark' : 'light');
        };
        media.addEventListener('change', onChange);
        return () => media.removeEventListener('change', onChange);
    }, []);
    useEffect(() => {
        document.documentElement.classList.toggle('dark', resolved === 'dark');
        document.documentElement.style.colorScheme = resolved;
    }, [resolved]);
    const setPreference = useCallback((next) => {
        setPreferenceState(next);
        try {
            localStorage.setItem(STORAGE_KEYS.theme, next);
        }
        catch {
            /* ignore */
        }
    }, []);
    const toggle = useCallback(() => {
        setPreference(resolved === 'dark' ? 'light' : 'dark');
    }, [resolved, setPreference]);
    const value = useMemo(() => ({ preference, resolved, setPreference, toggle }), [preference, resolved, setPreference, toggle]);
    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
