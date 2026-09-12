<script lang="ts">
    import Card from '$lib/components/ui/Card.svelte';
    import SectionHeader from '$lib/components/ui/SectionHeader.svelte';
    import { themePreference, setThemePreference } from '$lib/telegram/theme';
    import type { ThemePreference } from '$lib/telegram/themeModel';
    const choices: {value: ThemePreference; label: string}[] = [
        {value: 'auto', label: 'Авто'}, {value: 'light', label: 'Светлая'}, {value: 'dark', label: 'Тёмная'}
    ];
</script>

<Card>
    <SectionHeader title="Оформление" />
    <div class="choices" role="group" aria-label="Цветовая схема">
        {#each choices as choice}
            <button type="button" aria-pressed={$themePreference === choice.value} on:click={() => setThemePreference(choice.value)}>{choice.label}</button>
        {/each}
    </div>
    <p>Авто следует теме Telegram, а в браузере — теме устройства. Ручной выбор сохраняется на этом устройстве.</p>
</Card>

<style>
    .choices { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
    button { min-height: 44px; padding: 8px; border: 1px solid var(--border); border-radius: 10px; background: var(--bg-input); color: var(--text-soft); font-size: 14px; cursor: pointer; }
    button[aria-pressed='true'] { background: var(--accent); color: var(--accent-text); border-color: var(--accent); }
    p { margin: 12px 0 0; color: var(--text-muted); font-size: 13px; line-height: 1.5; }
</style>
