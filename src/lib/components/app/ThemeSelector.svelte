<script lang="ts">
    import { themePreference, setThemePreference } from '$lib/telegram/theme';
    import type { ThemePreference } from '$lib/telegram/themeModel';
</script>

<label class="theme-selector">
    <span>Тема</span>
    <select aria-label="Цветовая тема" value={$themePreference} on:change={(event) => setThemePreference(event.currentTarget.value as ThemePreference)}>
        <option value="auto">Авто</option>
        <option value="light">Светлая</option>
        <option value="dark">Тёмная</option>
    </select>
</label>

<style>
    .theme-selector {display:flex;align-items:center;gap:8px;font-size:12px;color:var(--text-muted);}
    select {min-height:44px;min-width:108px;padding:8px 10px;border-radius:12px;border:1px solid var(--border);background:var(--bg-card);color:var(--text-main);font:inherit;font-size:14px;cursor:pointer;}
</style>
