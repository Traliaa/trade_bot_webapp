<script lang="ts">
    import { onMount } from 'svelte';
    import { resolve } from '$app/paths';
    import { getServiceStatus, type ServiceStatus } from '$lib/api/serviceStatus';
    import { startVisibilityPoller } from '$lib/utils/visibilityPoller';
    import Card from '$lib/components/ui/Card.svelte';
    import Button from '$lib/components/ui/Button.svelte';
    import { adminAccess } from '$lib/auth/admin';
    export let detailed = false;
    export let compact = false;
    export let onRefresh: (() => Promise<void>) | undefined = undefined;
    export let refreshing = false;
    let manualRefresh = false;
    let data: ServiceStatus | null = null;
    let loading = false;
    let error: string | null = null;
    let receivedAt = 0;
    let now = Date.now();
    let disposed = false;
    const states: Record<string, string> = {restarting:'Сервис запускается',connecting:'Подключение к OKX',preparing:'Подготовка данных',ready:'Подготовка завершена',error:'Ошибка подготовки',paused:'Торговля приостановлена'};
    async function load() {
        if (loading) return;
        loading = true;
        try {
            const result = await getServiceStatus();
            if (disposed) return;
            data = result;
            receivedAt = Date.now();
            error = null;
        } catch {
            if (!disposed) error = 'Не удалось проверить сервис. Попробуйте обновить.';
        } finally { if (!disposed) loading = false; }
    }
    async function refresh() {
        if (manualRefresh || refreshing) return;
        manualRefresh = true;
        try { await Promise.all([load(), onRefresh?.()]); }
        finally { manualRefresh = false; }
    }
    onMount(() => {
        disposed = false;
        void load();
        const poller = startVisibilityPoller(load, 15000);
        const timer = setInterval(() => now = Date.now(), 1000);
        return () => { disposed = true; poller.stop(); clearInterval(timer); };
    });
    $: stale = Boolean(data && now - receivedAt > 45000);
    $: healthy = Boolean(data?.state === 'ready' && !stale && !error);
    $: title = error ? 'Сервис недоступен или нет связи' : stale ? 'Данные состояния устарели' : !data ? 'Проверяем состояние…' : data.state === 'ready' ? 'Сервис доступен' : data.state === 'preparing' ? 'Подготовка к работе' : 'Есть проблемы';
    function date(value?: string | null) {
        if (!value) return 'Ещё не поступали';
        const parsed = new Date(value);
        return Number.isFinite(parsed.getTime()) ? parsed.toLocaleString('ru-RU') : 'Нет данных';
    }
</script>

{#if compact}
    <div class="compact-status" class:healthy class:warning={!healthy} role="status">
        <span><span aria-hidden="true">●</span> {title}</span>
        <button type="button" on:click={refresh} disabled={loading || refreshing || manualRefresh} aria-label={onRefresh ? 'Обновить все данные' : 'Обновить состояние сервиса'}>↻</button>
    </div>
    {#if !healthy && data && !error && !stale}<p class="hint" role="alert">{data.state === 'preparing' ? `Подготовка: ${data.progress}%` : 'Проверяем соединение и свежесть данных. Статус торговли может быть неполным.'}</p>{/if}
{:else}
<Card>
    <div class="heading"><h2 class:healthy>{title}</h2><Button variant="ghost" on:click={load} disabled={loading}>{loading ? 'Проверка…' : 'Обновить'}</Button></div>
    {#if error}<p role="alert" class="error">{error}</p>{/if}
    {#if data}
        <p class="hint">Последняя проверка: {date(data.checked_at)}{stale || error ? ' · предыдущие данные' : ''}</p>
        <dl>
            <div><dt>Подготовка</dt><dd>{data.warmup_done ? 'Завершена' : `${data.progress}%`} · {data.instruments} инструментов</dd></div>
            <div><dt>Потоки данных OKX</dt><dd>{data.market_fresh ? 'Данные поступают' : 'Нет свежих данных'}</dd></div>
            <div><dt>База данных</dt><dd>{data.database_ok ? 'Доступна' : 'Ошибка соединения'}</dd></div>
        </dl>
        {#if !data.warmup_done}<progress max="100" value={data.progress} aria-label="Подготовка рыночных данных"></progress>{/if}
        {#if detailed}
            {#if data.universe}
                <h3>Анализируемые монеты</h3>
                <p class="hint">Выбрано: {data.universe.selected_count}. Свежие данные по всем ТФ: {data.universe.fresh_count}. {#if data.universe.total_limit}Общий лимит анализа: {data.universe.total_limit}.{:else}Сервер использует прежнюю схему объединения списков.{/if} Это не лимит открытых позиций.</p>
                {#if data.universe.refresh_error}<p class="hint" role="alert">{data.universe.refresh_error}</p>{/if}
                {#if data.universe.retained_streams}<p class="hint">Потоки сопровождения: {data.universe.retained_streams}. Исключение монеты из анализа не прекращает сопровождение открытой позиции.</p>{/if}
                <details><summary>Показать список монет</summary><p class="hint">{data.universe.symbols.join(', ') || 'Список ещё не выбран'}</p></details>
            {/if}
            <dl><div><dt>Данные по таймфреймам</dt><dd>{date(data.market_updated_at)}</dd></div><div><dt>Запуск сервиса</dt><dd>{date(data.started_at)}</dd></div><div><dt>Версия</dt><dd>{data.version === 'unknown' ? 'Не указана в сборке' : data.version.slice(0, 10)}</dd></div></dl>
            <h3>Журнал подготовки</h3>
            <p class="hint">{data.journal_persistent ? 'Последние 50 смен состояния, включая прошлые запуски.' : 'Постоянный журнал недоступен: показаны события текущего запуска.'} Отсутствие сигнала не означает остановку бота.</p>
            {#each [...data.events].reverse() as event}
                <div class="event"><span>{states[event.state] ?? event.state}</span><time datetime={event.at}>{date(event.at)}</time></div>
            {:else}<p class="hint">Событий пока нет.</p>{/each}
        {/if}
    {/if}
    {#if !detailed && $adminAccess}<a href={resolve('/admin')}>Состояние и диагностика →</a>{/if}
</Card>
{/if}

<style>
    .compact-status {display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;min-height:40px;}
    .compact-status > span {min-width:0;}
    .compact-status button {background:var(--bg-card);border:1px solid var(--border);border-radius:12px;color:var(--text-main);min-width:44px;min-height:44px;font-size:20px;cursor:pointer;}
    .compact-status button:disabled {opacity:0.5;cursor:wait;}
    .warning {color:var(--warning);}
    .heading { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; }
    h2 { font-size:16px; margin:0; font-weight:600; }
    h3 { font-size:15px; margin:20px 0 8px; }
    .healthy { color:var(--success); }
    .hint { font-size:13px; color:var(--text-muted); line-height:1.5; }
    dl { margin:12px 0; font-size:14px; }
    dl div, .event { display:flex; justify-content:space-between; gap:12px; padding:10px 0; border-bottom:1px solid var(--border); }
    dt { color:var(--text-muted); }
    dd { margin:0; text-align:right; overflow-wrap:anywhere; }
    .event { flex-wrap:wrap; font-size:14px; }
    time { color:var(--text-muted); font-size:12px; }
    a { display:block; padding:12px 0 0; min-height:44px; color:var(--accent); text-decoration:none; }
    .error { color:var(--danger); font-size:14px; }
    progress { width:100%; accent-color:var(--accent); }
</style>
