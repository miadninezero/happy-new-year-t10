export type ThemeId = 'sodium' | 'mint' | 'lavender' | 'butter' | 'sky';

export interface ThemeMeta {
  id: ThemeId;
  label: string;
  surface: string;
  accent: string;
}

export const THEME_OPTIONS: readonly ThemeMeta[] = [
  { id: 'sodium', label: 'Sodium', surface: '#F3ACF0', accent: '#2370E8' },
  { id: 'mint', label: 'Mint', surface: '#22C98A', accent: '#2370E8' },
  { id: 'lavender', label: 'Lavender', surface: '#A98BF7', accent: '#FF5A5A' },
  { id: 'butter', label: 'Butter', surface: '#FFE17D', accent: '#2370E8' },
  { id: 'sky', label: 'Sky', surface: '#7CC7FF', accent: '#FF5A5A' },
] as const;

export const THEME_BY_ID: Record<ThemeId, ThemeMeta> = {
  sodium: THEME_OPTIONS[0],
  mint: THEME_OPTIONS[1],
  lavender: THEME_OPTIONS[2],
  butter: THEME_OPTIONS[3],
  sky: THEME_OPTIONS[4],
};

export const DEFAULT_THEME_ID: ThemeId = 'sodium';

export function sanitizeThemeId(raw: unknown): ThemeId {
  const key = String(raw ?? DEFAULT_THEME_ID);
  return key in THEME_BY_ID ? (key as ThemeId) : DEFAULT_THEME_ID;
}
