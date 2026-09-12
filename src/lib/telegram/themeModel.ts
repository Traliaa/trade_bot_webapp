export type ThemePreference = 'auto' | 'light' | 'dark';
export type ColorScheme = 'light' | 'dark';
export const THEME_STORAGE_KEY = 'trade.theme';

export function parseThemePreference(value: unknown): ThemePreference {
    return value === 'light' || value === 'dark' ? value : 'auto';
}

export function resolveTheme(preference: ThemePreference, telegramScheme: unknown, osDark: boolean): ColorScheme {
    if (preference !== 'auto') return preference;
    if (telegramScheme === 'light' || telegramScheme === 'dark') return telegramScheme;
    return osDark ? 'dark' : 'light';
}
