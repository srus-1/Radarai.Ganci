'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';

const THEME_STORAGE_KEY = 'radarai_theme';
const THEME_EVENT = 'radarai-theme-change';

function subscribeTheme(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => onStoreChange();
  const storageHandler = (event: StorageEvent) => {
    if (event.key === null || event.key === THEME_STORAGE_KEY) {
      onStoreChange();
    }
  };
  window.addEventListener(THEME_EVENT, handler);
  window.addEventListener('storage', storageHandler);
  return () => {
    window.removeEventListener(THEME_EVENT, handler);
    window.removeEventListener('storage', storageHandler);
  };
}

function getThemeSnapshot(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
  } catch {
    return document.documentElement.classList.contains('dark');
  }
}

function getServerThemeSnapshot(): boolean {
  return false;
}

export interface WorkspaceToolsContextType {
  isDark: boolean;
  toggleDark: () => void;
  setDark: (next: boolean) => void;
  isCalculatorOpen: boolean;
  openCalculator: () => void;
  closeCalculator: () => void;
  toggleCalculator: () => void;
}

const WorkspaceToolsContext = createContext<WorkspaceToolsContextType | undefined>(undefined);

export function WorkspaceToolsProvider({ children }: { children: React.ReactNode }) {
  const isDark = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );
  const [isCalculatorOpen, setIsCalculatorOpen] = useState<boolean>(false);

  // Keep DOM root class synchronized even when another tab updates localStorage
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', isDark);
    }
  }, [isDark]);

  const setDark = useCallback((next: boolean) => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', next);
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(THEME_EVENT));
    }
  }, []);

  const toggleDark = useCallback(() => {
    setDark(!getThemeSnapshot());
  }, [setDark]);

  const openCalculator = useCallback(() => setIsCalculatorOpen(true), []);
  const closeCalculator = useCallback(() => setIsCalculatorOpen(false), []);
  const toggleCalculator = useCallback(() => setIsCalculatorOpen((prev) => !prev), []);

  const value = useMemo<WorkspaceToolsContextType>(
    () => ({
      isDark,
      toggleDark,
      setDark,
      isCalculatorOpen,
      openCalculator,
      closeCalculator,
      toggleCalculator,
    }),
    [isDark, toggleDark, setDark, isCalculatorOpen, openCalculator, closeCalculator, toggleCalculator]
  );

  return (
    <WorkspaceToolsContext.Provider value={value}>
      {children}
    </WorkspaceToolsContext.Provider>
  );
}

export function useWorkspaceTools(): WorkspaceToolsContextType {
  const ctx = useContext(WorkspaceToolsContext);
  if (!ctx) {
    throw new Error('useWorkspaceTools must be used within a WorkspaceToolsProvider');
  }
  return ctx;
}
