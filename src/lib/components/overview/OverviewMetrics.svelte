<script lang="ts">
    import type { UiTradeStats } from '$lib/types/tradeStats';
    export let balance: number | null | undefined = null;
    export let stats: UiTradeStats | null = null;
    export let balanceLoading = false;
    export let statsLoading = false;

    function number(value: number | null | undefined, signed = false, loading = false): string {
        if (typeof value !== 'number' || !Number.isFinite(value)) return loading ? 'Загрузка…' : 'Нет данных';
        return `${signed && value > 0 ? '+' : ''}${value.toLocaleString('ru-RU', {maximumFractionDigits: 2})}`;
    }
    $: results = [
        {label:'Закрытые', pnl:stats?.totalPnL, count:stats?.closedTrades, detail:'Результат за всё время'},
        {label:'Открытые', pnl:stats?.openPnL, count:stats?.openTrades, detail:'Текущий результат'}
    ];
</script>

<section class="account-metrics" aria-label="Баланс и результат сделок">
    <div class="balance-card" aria-busy={balanceLoading}>
        <span class="label">Баланс аккаунта</span>
        <div class="balance-value">{number(balance, false, balanceLoading)} <span class="unit">USDT</span></div>
        <span class="hint">Средства на OKX</span>
    </div>
    <div class="results">
        {#each results as result}
            <div class="result-card" aria-label={result.label} aria-busy={statsLoading}>
                <div class="result-heading"><span>{result.label}</span><span class="count" aria-label="Количество сделок">{number(result.count, false, statsLoading)}</span></div>
                <div class="pnl" class:profit={result.pnl != null && result.pnl > 0} class:loss={result.pnl != null && result.pnl < 0}>{number(result.pnl, true, statsLoading)}</div>
                <span class="unit">P&amp;L · USDT</span>
                <span class="hint">{result.detail}</span>
            </div>
        {/each}
    </div>
    <p class="scope">Результат и количество — только по сделкам бота.</p>
</section>

<style>
    .account-metrics {display:grid;gap:10px;min-width:0;}
    .balance-card,.result-card {background:var(--bg-card);border:1px solid var(--border);border-radius:18px;min-width:0;}
    .balance-card {padding:18px;display:grid;gap:5px;}
    .label {font-size:13px;color:var(--text-soft);}
    .balance-value {font-size:28px;font-weight:700;line-height:1.3;font-variant-numeric:tabular-nums;overflow-x:auto;white-space:nowrap;}
    .results {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}
    .result-card {padding:14px 12px;display:flex;flex-direction:column;gap:5px;}
    .result-heading {display:flex;align-items:center;flex-wrap:wrap;gap:6px;font-size:13px;}
    .count {font-size:12px;color:var(--text-soft);background:var(--bg-soft);border-radius:7px;padding:3px 6px;white-space:nowrap;}
    .pnl {font-size:21px;font-weight:700;line-height:1.4;white-space:nowrap;overflow-x:auto;font-variant-numeric:tabular-nums;}
    .unit {font-size:12px;font-weight:400;color:var(--text-muted);}
    .hint,.scope {font-size:11px;line-height:1.4;color:var(--text-muted);}
    .scope {margin:0 2px;}
    .profit {color:var(--success);} .loss {color:var(--danger);}
    @media(max-width:359px) {.pnl {font-size:18px;}.result-card {padding:12px 10px;}}
</style>
