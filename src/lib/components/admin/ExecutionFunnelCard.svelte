<script lang="ts">
    import {onMount} from 'svelte';
    import {api} from '$lib/api/client';
    import Card from '$lib/components/ui/Card.svelte';
    import Button from '$lib/components/ui/Button.svelte';
    let counts: Record<string, number> | null = null;
    let loading = false;
    let error = '';
    const labels: Record<string, string> = {signals_received:'Получено сигналов', account_candidates:'Проверок аккаунтов', universe_or_stale_stream:'Монета исключена / нет свежих потоков', shorts_disabled:'Шорты отключены', position_limit:'Общий лимит позиций', position_exists:'Позиция уже открыта', long_limit:'Лимит LONG', short_limit:'Лимит SHORT', parameter_error:'Ошибка риска / размера / параметров', order_attempts:'Попыток открытия', order_error:'Ошибок открытия', opened:'Позиций открыто'};
    async function load() {
        if (loading) return;
        loading = true; error = '';
        try { counts = (await api<{counts: Record<string, number>}>('/api/strategy/execution', {signal: AbortSignal.timeout(6000)})).counts; }
        catch { counts = null; error = 'Диагностика исполнения недоступна. Проверьте подключение и версию сервера.'; }
        finally { loading = false; }
    }
    onMount(() => {void load();});
</script>
<Card>
    <div class="heading"><h2>От сигнала до сделки</h2><Button on:click={load} disabled={loading}>Обновить</Button></div>
    <p>Счётчики текущего запуска. Один сигнал может проверяться для нескольких аккаунтов. Повторные уведомления о лимитах сгруппированы, но все отказы учтены.</p>
    {#if error}<p role="alert">{error}</p>{:else if counts}<dl>{#each Object.entries(labels) as [key,label]}<div><dt>{label}</dt><dd>{counts[key] ?? 0}</dd></div>{/each}</dl>{:else}<p>Загружаем…</p>{/if}
</Card>
<style>
    .heading {display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;}
    h2 {font-size:16px;margin:0;} p {font-size:12px;line-height:1.5;color:var(--text-muted);}
    dl {display:grid;gap:8px;} dl div {display:flex;justify-content:space-between;gap:16px;font-size:13px;} dt {color:var(--text-muted);} dd {margin:0;font-variant-numeric:tabular-nums;}
</style>
