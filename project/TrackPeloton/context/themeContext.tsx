/**
 * Theme Context - Manages light/dark theme state across the application
 * 
 * Provides theme management with:
 * - Persistent theme storage using AsyncStorage
 * - System theme detection as fallback
 * - Theme toggle functionality
 * - Type-safe theme values
 * 
 * @module ThemeContext
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import { Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Theme type - either 'light' or 'dark'
 * @typedef {'light' | 'dark'} Theme
 */
type Theme = 'light' | 'dark';

/**
 * Type definition for the Theme Context value
 * 
 * @interface ThemeContextValue
 * @property {Theme} theme - Current active theme ('light' or 'dark')
 * @property {function} setTheme - Function to set a specific theme
 * @property {function} toggleTheme - Function to toggle between light and dark themes
 */
type ThemeContextValue = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

/**
 * ThemeProvider component - Provides theme context to child components
 * 
 * Features:
 * - Loads saved theme from AsyncStorage on mount
 * - Falls back to system theme if no saved preference
 * - Persists theme changes to AsyncStorage
 * - Provides theme toggle functionality
 * 
 * @component
 * @param {Object} props - Component props
 * @param {React.ReactNode} props.children - Child components to wrap with theme context
 * 
 * @example
 * ```tsx
 * import { ThemeProvider } from '@/context/themeContext';
 * 
 * function App() {
 *   return (
 *     <ThemeProvider>
 *       <MainScreen />
 *     </ThemeProvider>
 *   );
 * }
 * ```
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('light');

  useEffect(() => {
    (async () => {
      const stored = await AsyncStorage.getItem('theme');
      if (stored === 'light' || stored === 'dark') {
        setThemeState(stored);
      } else {
        const system = Appearance.getColorScheme();
        setThemeState(system === 'dark' ? 'dark' : 'light');
      }
    })();
  }, []);

  /**
   * Set a specific theme and persist to AsyncStorage
   * 
   * @param {Theme} next - The theme to set ('light' or 'dark')
   */
  const setTheme = (next: Theme) => {
    setThemeState(next);
    AsyncStorage.setItem('theme', next).catch(() => {});
  };

  /**
   * Toggle between light and dark themes
   * Automatically persists the change to AsyncStorage
   */
  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

/**
 * Custom hook to access the Theme Context
 * 
 * Must be used within a ThemeProvider component tree
 * 
 * @hook
 * @returns {ThemeContextValue} The theme context value with theme and toggle functions
 * @throws {Error} If used outside of ThemeProvider
 * 
 * @example
 * ```tsx
 * import { useTheme } from '@/context/themeContext';
 * 
 * function ThemedComponent() {
 *   const { theme, toggleTheme } = useTheme();
 *   
 *   return (
 *     <View style={{ backgroundColor: theme === 'dark' ? '#000' : '#fff' }}>
 *       <Button onPress={toggleTheme} title="Toggle Theme" />
 *     </View>
 *   );
 * }
 * ```
 */
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
