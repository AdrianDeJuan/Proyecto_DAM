import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react';

const THEME_STORAGE_KEY = 'revendia-theme';
const AVAILABLE_THEMES = ['system', 'light', 'dark'];

export const ThemeContext = createContext(null);

function readThemePreference() {
  try {
    const savedPreference = window.localStorage.getItem(THEME_STORAGE_KEY);
    return AVAILABLE_THEMES.includes(savedPreference)
      ? savedPreference
      : 'system';
  } catch {
    return 'system';
  }
}

function getSystemTheme() {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export function ThemeProvider({ children }) {
  const [themePreference, setThemePreference] = useState(readThemePreference);
  const [systemTheme, setSystemTheme] = useState(getSystemTheme);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemThemeChange = (event) => {
      setSystemTheme(event.matches ? 'dark' : 'light');
    };

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleSystemThemeChange);
    } else {
      // Compatibilidad con navegadores antiguos.
      mediaQuery.addListener(handleSystemThemeChange);
    }

    return () => {
      if (mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener('change', handleSystemThemeChange);
      } else {
        mediaQuery.removeListener(handleSystemThemeChange);
      }
    };
  }, []);

  const activeTheme = themePreference === 'system'
    ? systemTheme
    : themePreference;

  useEffect(() => {
    document.documentElement.dataset.theme = activeTheme;
    document.documentElement.style.colorScheme = activeTheme;

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, themePreference);
    } catch {
      // La apariencia continúa funcionando aunque el navegador bloquee el almacenamiento.
    }
  }, [activeTheme, themePreference]);

  const changeTheme = useCallback((nextTheme) => {
    if (AVAILABLE_THEMES.includes(nextTheme)) {
      setThemePreference(nextTheme);
    }
  }, []);

  const value = useMemo(() => ({
    themePreference,
    activeTheme,
    changeTheme
  }), [themePreference, activeTheme, changeTheme]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useTheme debe utilizarse dentro de <ThemeProvider>.');
  }

  return context;
}
