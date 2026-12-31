// Theme choice. Saved on this device.
export type ThemeName = 'dark' | 'light' | 'gradient' | 'custom';

const KEY = 'friendora_theme';
const ALL: ThemeName[] = ['dark', 'light', 'gradient', 'custom'];

// Which CSS classes each theme needs on the page
const CLASSES: Record<ThemeName, string[]> = {
  dark: ['fz-dark'],
  light: [],
  gradient: ['fz-gradient'],
  custom: ['fz-dark', 'fz-custom'],
};

export const getTheme = (): ThemeName => {
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
  return ALL.includes(saved as ThemeName) ? (saved as ThemeName) : 'dark';
};

export const applyTheme = (theme: ThemeName): void => {
  const root = document.documentElement;
  ALL.forEach((t) => CLASSES[t].forEach((c) => root.classList.remove(c)));
  CLASSES[theme].forEach((c) => root.classList.add(c));
};

export const setTheme = (theme: ThemeName): void => {
  localStorage.setItem(KEY, theme);
  applyTheme(theme);
};
