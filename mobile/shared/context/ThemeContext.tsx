/**
 * ThemeContext
 * Provides isDark + toggleTheme to the whole app.
 * Synchronizes with system appearance and persists manual overrides in AsyncStorage.
 */

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const THEME_KEY = '@prepdha_user_theme';

interface ThemeContextType {
  isDark: boolean;
  toggleTheme: () => void;
}

export const ThemeContext = createContext<ThemeContextType>({
  isDark: false,
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemColorScheme = useColorScheme();
  const [userPreference, setUserPreference] = useState<'light' | 'dark' | null>(null);

  // Restore saved preference on mount
  useEffect(() => {
    const loadTheme = async () => {
      try {
        const val = await AsyncStorage.getItem(THEME_KEY);
        console.log('[ThemeContext] Stored preference:', val);
        if (val === 'dark' || val === 'light') {
          setUserPreference(val);
        }
      } catch (e) {
        console.error('[ThemeContext] Failed to load theme', e);
      }
    };
    loadTheme();
  }, []);

  const toggleTheme = useCallback(() => {
    setUserPreference((prev) => {
      // Determine the current state (either manual or system)
      const currentIsDark = prev ? prev === 'dark' : systemColorScheme === 'dark';
      const nextIsDark = !currentIsDark;
      const nextValue = nextIsDark ? 'dark' : 'light';

      // Logic: If the next value matches the system default, we can clear the manual override
      // Otherwise, we save the manual override.
      if (nextValue === systemColorScheme) {
        console.log('[ThemeContext] Returning to system default:', nextValue);
        AsyncStorage.removeItem(THEME_KEY);
        return null;
      } else {
        console.log('[ThemeContext] Manual override saved:', nextValue);
        AsyncStorage.setItem(THEME_KEY, nextValue);
        return nextValue;
      }
    });
  }, [systemColorScheme]);

  // Final decision: If manual choice exists, use it. Otherwise, follow system.
  const isDark = userPreference === 'dark' || (userPreference === null && systemColorScheme === 'dark');

  console.log('[ThemeContext] Theme Decision:', {
    system: systemColorScheme,
    user: userPreference,
    final: isDark ? 'DARK' : 'LIGHT'
  });

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

/** Convenience hook */
export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}