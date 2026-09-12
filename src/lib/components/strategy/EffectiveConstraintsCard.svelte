<script lang="ts">
    import {onMount} from 'svelte';
    import {getServiceStatus, type ServiceStatus} from '$lib/api/serviceStatus';
    import {effectiveCap} from '$lib/api/constraintModel';
    import Card from '$lib/components/ui/Card.svelte';
    export let risk: number | undefined = undefined;
    export let positions: number | undefined = undefined;
    let status: ServiceStatus | null = null;
    let failed = false;
    onMount(() => {void getServiceStatus().then(value => status = value).catch(() => failed = true);});
    $: limits = status?.constraints;
    $: effectiveRisk = limits ? effectiveCap(risk, limits.max_risk_pct) : undefined;
    $: effectivePositions = limits ? effectiveCap(positions, limits.max_open_positions) : undefined;
</script>

<Card>
    <h2>Что действует на сервере</h2>
    {#if limits?.strategy === 'donchian_v3_smart'}
        <div class="limits">
            <div><span>Риск на сделку</span><strong>{effectiveRisk ?? '—'}%</strong></div>
            <div><span>Открытых позиций</span><strong>{effectivePositions === 0 ? 'Без лимита' : effectivePositions ?? '—'}</strong></div>
            <div><span>Шорты</span><strong>{limits.allow_shorts ? 'Разрешены' : 'Выключены'}</strong></div>
            <div><span>Таймфреймы</span><strong>{limits.ltf} / {limits.htf}</strong></div>
        </div>
        <p>По сохранённым настройкам и профилю V3. Лимиты сервера имеют приоритет; несохранённый черновик ещё не применяется. Фактический размер сделки также ограничен маржой и шагом контракта.</p>
    {:else}<p>{failed ? 'Ограничения сервера недоступны. Значения не подменены нулями.' : status ? 'Для этой стратегии профиль ограничений не опубликован.' : 'Проверяем ограничения…'}</p>{/if}
    {#if status?.universe}<p>Выбрано монет: <strong>{status.universe.selected_count}</strong>. Свежие потоки по всем ТФ: <strong>{status.universe.fresh_count}</strong>.</p>{/if}
</Card>

<style>
    h2 {font-size:14px;margin:0 0 12px;font-weight:600;}
    .limits {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;}
    .limits div {display:grid;gap:4px;font-size:14px;}
    span,p {color:var(--text-muted);font-size:12px;}
    p {line-height:1.5;margin:12px 0 0;}
    strong {color:var(--text-main);}
</style>
