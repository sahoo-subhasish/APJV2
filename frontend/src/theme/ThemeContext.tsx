import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { StatusBar } from 'react-native';
import { Navigation } from 'react-native-navigation';
import { authStore } from '../store/authStore';
import { themeStore } from '../store/themeStore';
import type { ThemeMode, UserRole } from '../types/models';
import {
  ADMIN_DARK_PALETTE,
  ADMIN_LIGHT_PALETTE,
  DARK_PALETTE,
  LIGHT_PALETTE,
  type ThemePalette,
} from './tokens';

function resolvePalette(scheme: 'light' | 'dark', role: UserRole | null): ThemePalette {
  if (role === 'admin') {
    return scheme === 'dark' ? ADMIN_DARK_PALETTE : ADMIN_LIGHT_PALETTE;
  }
  return scheme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
}

interface ThemeContextValue {
  mode: ThemeMode;
  palette: ThemePalette;
  isDark: boolean;
  setMode: (nextMode: ThemeMode) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'system',
  palette: LIGHT_PALETTE,
  isDark: false,
  setMode: async () => undefined,
});

export function syncNavigationTheme(palette: ThemePalette): void {
  Navigation.setDefaultOptions({
    statusBar: {
      style: palette.mode === 'dark' ? 'light' : 'dark',
      backgroundColor: palette.background,
    },
    layout: {
      backgroundColor: palette.background,
      componentBackgroundColor: palette.background,
      orientation: ['portrait'],
    },
    topBar: {
      visible: false,
      height: 0,
      background: {
        color: palette.background,
      },
    },
    navigationBar: {
      backgroundColor: palette.tabBarBackground,
    },
    animations: {
      push: { waitForRender: true },
    },
  });
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(themeStore.getMode());
  const [scheme, setScheme] = useState<'light' | 'dark'>(themeStore.getResolvedScheme());
  const [role, setRole] = useState<UserRole | null>(authStore.getRole());

  useEffect(() => {
    const sync = () => {
      const nextMode = themeStore.getMode();
      const nextScheme = themeStore.getResolvedScheme();
      const nextRole = authStore.getRole();
      setModeState(nextMode);
      setScheme(nextScheme);
      setRole(nextRole);
      syncNavigationTheme(resolvePalette(nextScheme, nextRole));
    };
    const unsubTheme = themeStore.subscribe(sync);
    const unsubAuth = authStore.subscribe(sync);
    return () => {
      unsubTheme();
      unsubAuth();
    };
  }, []);

  const value = useMemo<ThemeContextValue>(() => {
    const palette = resolvePalette(scheme, role);
    return {
      mode,
      palette,
      isDark: scheme === 'dark',
      setMode: (nextMode: ThemeMode) => themeStore.setMode(nextMode),
    };
  }, [mode, scheme, role]);

  return (
    <ThemeContext.Provider value={value}>
      <StatusBar barStyle={value.palette.statusBarStyle} />
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
