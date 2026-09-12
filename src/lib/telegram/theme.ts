import { writable } from 'svelte/store';
import { parseThemePreference, resolveTheme, THEME_STORAGE_KEY, type ThemePreference } from './themeModel';

export const themePreference = writable<ThemePreference>('auto');

export function setThemePreference(value: ThemePreference) {
    const preference = parseThemePreference(value);
    themePreference.set(preference);
    try { localStorage.setItem(THEME_STORAGE_KEY, preference); } catch { /* Storage can be disabled in WebViews. */ }
}

export function applyTelegramTheme(): () => void {
    if (typeof window === 'undefined') return () => {};
    const tg = window.Telegram?.WebApp;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    let preference: ThemePreference = 'auto';
    try { preference = parseThemePreference(localStorage.getItem(THEME_STORAGE_KEY)); } catch { /* Use auto. */ }
    themePreference.set(preference);

    const apply = () => {
        // The SDK also creates WebApp in ordinary browsers, with a default light theme.
        const scheme = resolveTheme(preference, tg?.initData ? tg.colorScheme : undefined, media.matches);
        document.documentElement.dataset.theme = scheme;
        const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg-main').trim();
        try { tg?.setHeaderColor?.(bg); } catch { /* Older Telegram versions. */ }
        try { tg?.setBackgroundColor?.(bg); } catch { /* Older Telegram versions. */ }
    };
    const unsubscribe = themePreference.subscribe(value => { preference = value; apply(); });
    const onStorage = (event: StorageEvent) => {
        if (event.key === THEME_STORAGE_KEY || event.key === null) themePreference.set(parseThemePreference(event.newValue));
    };
    media.addEventListener('change', apply);
    tg?.onEvent?.('themeChanged', apply);
    window.addEventListener('storage', onStorage);
    tg?.ready?.();
    tg?.expand?.();
    tg?.disableVerticalSwipes?.();
    return () => {
        unsubscribe();
        media.removeEventListener('change', apply);
        tg?.offEvent?.('themeChanged', apply);
        window.removeEventListener('storage', onStorage);
    };
}
