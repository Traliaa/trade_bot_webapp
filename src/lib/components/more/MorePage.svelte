<script lang="ts">
    import { onMount } from 'svelte';
    import { resolve } from '$app/paths';
    import { adminAccess } from '$lib/auth/admin';
    import { settingsStore } from '$lib/stores/settings';
    import BotControlsCard from './BotControlsCard.svelte';
    import AppearanceCard from './AppearanceCard.svelte';
    import Card from '$lib/components/ui/Card.svelte';
    onMount(() => { void settingsStore.load(); });
</script>
<svelte:head><title>Ещё · trade</title></svelte:head>
<div class="stack">
    <h1>Ещё</h1>
    <Card>
        <nav aria-label="Управление и диагностика">
            <a href={resolve('/more/status')}><span>Состояние бота<small>Подготовка, рыночные данные и журнал</small></span><span aria-hidden="true">→</span></a>
            <a href={resolve('/more/connection')}><span>Подключение OKX<small>Управление API-ключами</small></span><span aria-hidden="true">→</span></a>
            {#if $adminAccess}<a href={resolve('/admin')}><span>Администрирование<small>Тюн и причины отказов стратегии</small></span><span aria-hidden="true">→</span></a>{/if}
        </nav>
    </Card>
    <AppearanceCard />
    <BotControlsCard user={$settingsStore.data} onReload={() => settingsStore.load()} />
    {#if $settingsStore.error}<p class="error" role="alert">{$settingsStore.error}</p>{/if}
</div>
<style>
    .stack {display:grid;gap:16px;} h1 {font-size:22px;margin:0;}
    a {display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:64px;padding:12px 0;border-bottom:1px solid var(--border);color:var(--text-main);text-decoration:none;font-size:16px;}
    a:last-child {border:0;} small {display:block;margin-top:4px;color:var(--text-muted);font-size:13px;} .error {color:var(--danger);font-size:14px;}
</style>
