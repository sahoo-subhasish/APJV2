import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance } from 'react-native';
import { STORAGE_KEYS } from '../config/constants';
import { DARK_PALETTE, LIGHT_PALETTE, type ThemePalette } from '../theme/tokens';
import type { ThemeMode } from '../types/models';

type Listener = () => void;

class ThemeStore {
  private mode: ThemeMode = 'system';
  private systemScheme: 'light' | 'dark' =
    Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';
  private listeners = new Set<Listener>();
  private initialized = false;

  constructor() {
    Appearance.addChangeListener(({ colorScheme }) => {
      const next = colorScheme === 'dark' ? 'dark' : 'light';
      if (next !== this.systemScheme) {
        this.systemScheme = next;
        this.emit();
      }
    });
  }

  async hydrate(): Promise<ThemeMode> {
    if (this.initialized) return this.mode;
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.THEME_MODE);
      if (stored === 'light' || stored === 'dark' || stored === 'system') {
        this.mode = stored;
      }
    } catch {
      // Fallback safely to system theme if storage read fails.
    } finally {
      this.initialized = true;
      this.emit();
    }
    return this.mode;
  }

  getMode(): ThemeMode {
    return this.mode;
  }

  getResolvedScheme(): 'light' | 'dark' {
    return this.mode === 'system' ? this.systemScheme : this.mode;
  }

  getPalette(): ThemePalette {
    return this.getResolvedScheme() === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
  }

  async setMode(nextMode: ThemeMode): Promise<void> {
    this.mode = nextMode;
    this.emit();
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.THEME_MODE, nextMode);
    } catch {
      // Keep updated in memory even if disk write fails.
    }
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    this.listeners.forEach((listener) => listener());
  }
}

export const themeStore = new ThemeStore();
