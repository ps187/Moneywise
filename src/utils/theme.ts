import { STORAGE_KEYS, type StorageLike } from './storage';

export type ThemeMode = 'light' | 'dark';

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function getSystemPrefersDark(): boolean {
  try {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
  } catch {
    return false;
  }
  return false;
}

export function getStoredTheme(storage: StorageLike | null = getDefaultStorage()): ThemeMode | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEYS.theme);
    if (raw === 'light' || raw === 'dark') {
      return raw;
    }
  } catch {
    return null;
  }
  return null;
}

export function resolveInitialTheme(
  storage: StorageLike | null = getDefaultStorage(),
  prefersDark: boolean = getSystemPrefersDark(),
): ThemeMode {
  const stored = getStoredTheme(storage);
  if (stored !== null) return stored;
  return prefersDark ? 'dark' : 'light';
}

export function saveTheme(
  theme: ThemeMode,
  storage: StorageLike | null = getDefaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEYS.theme, theme);
  } catch {
    // Ignore storage write errors
  }
}

export function applyThemeToDocument(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.style.colorScheme = theme;
}
