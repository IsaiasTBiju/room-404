import { create } from 'zustand';
import { safeStorage } from './save';

const KEY = 'room404.settings';

export interface Settings {
  sound: boolean;
  /** 'system' follows the OS preference. */
  motion: 'system' | 'reduce' | 'full';
  largeText: boolean;
  /** Show the weights helper by default in binary challenges. */
  showHelpers: boolean;
}

const DEFAULTS: Settings = { sound: false, motion: 'system', largeText: false, showHelpers: true };

function load(): Settings {
  try {
    const raw = safeStorage()?.getItem(KEY);
    if (!raw) return DEFAULTS;
    const x = JSON.parse(raw) as Partial<Settings>;
    return {
      sound: x.sound === true,
      motion: x.motion === 'reduce' || x.motion === 'full' ? x.motion : 'system',
      largeText: x.largeText === true,
      showHelpers: x.showHelpers !== false,
    };
  } catch {
    return DEFAULTS;
  }
}

interface SettingsState extends Settings {
  set: (patch: Partial<Settings>) => void;
}

export const useSettings = create<SettingsState>((set, get) => ({
  ...load(),
  set: (patch) => {
    set(patch);
    const { sound, motion, largeText, showHelpers } = get();
    try {
      safeStorage()?.setItem(KEY, JSON.stringify({ sound, motion, largeText, showHelpers }));
    } catch {
      /* ignore */
    }
  },
}));

export function prefersReducedMotion(): boolean {
  const { motion } = useSettings.getState();
  if (motion === 'reduce') return true;
  if (motion === 'full') return false;
  return (
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  );
}
