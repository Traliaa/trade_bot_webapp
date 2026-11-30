<script lang="ts">
    import { onMount } from 'svelte';
    import { goto } from '$app/navigation';
    import { resolve } from '$app/paths';

    import { settingsStore } from '$lib/stores/settings';
    import { historyStore } from '$lib/stores/history';
    import PnlTrendCard from '$lib/components/overview/PnlTrendCard.svelte';
    import { startVisibilityPoller } from '$lib/utils/visibilityPoller';
    import { hapticLight } from '$lib/telegram/haptics';

    import Card from '$lib/components/ui/Card.svelte';
    import Button from '$lib/components/ui/Button.svelte';
    import InfoRow from '$lib/components/ui/InfoRow.svelte';
    import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
    import SectionHeader from '$lib/components/ui/SectionHeader.svelte';
    import CompactTradeCard from '$lib/components/deals/CompactTradeCard.svelte';
    import ExchangePositionCard from '$lib/components/deals/ExchangePositionCard.svelte';
    import ServiceStatusCard from './ServiceStatusCard.svelte';
    import OverviewMetrics from './OverviewMetrics.svelte';
    let refreshInFlight: Promise<void> | null = null;
    function loadOverview() {
        if (refreshInFlight) return refreshInFlight;
        refreshInFlight = Promise.all([
            settingsStore.load(),
            historyStore.loadAll(10)
        ]).then(() => undefined).finally(() => { refreshInFlight = null; });
        return refreshInFlight;
    }

    onMount(() => {
        void loadOverview();

        const poller = startVisibilityPoller(loadOverview, 7000);

        return () => {
            poller.stop();
        };
    });

    async function refresh() {
        hapticLight();
        await loadOverview();
    }

    function formatNum(v?: number | null, digits = 2): string {
        if (typeof v !== 'number' || Number.isNaN(v)) return '—';
        return v.toLocaleString('ru-RU', {
            minimumFractionDigits: 0,
            maximumFractionDigits: digits
        });
    }

    function formatPct(v?: number | null): string {
        if (typeof v !== 'number' || Number.isNaN(v)) return '—';
        return `${v.toFixed(1)}%`;
    }

    function formatPnl(v?: number | null): string {
        if (typeof v !== 'number' || Number.isNaN(v)) return '—';
        const sign = v > 0 ? '+' : '';
        return `${sign}${formatNum(v)}`;
    }

    function formatTradeTime(value?: string | null): string {
        if (!value) return '';

        const d = new Date(value);
        if (Number.isNaN(d.getTime())) return '';

        return d.toLocaleString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    $: signal = $historyStore.lastSignal;
    $: signalText = signal
        ? `${signal.symbol} · ${signal.side.toUpperCase()} · ${formatTradeTime(signal.created_at)}`
        : $historyStore.errors.status ? 'Не удалось загрузить сигнал' : accountLoading ? 'Загружаем…' : 'С запуска сервиса сигналов нет';

    $: account = $historyStore.account ?? null;
    $: statsData = $historyStore.stats ?? null;
    $: openTrades = $historyStore.openTrades ?? [];
    $: exchangeSnapshot = $historyStore.exchangePositions;
    $: exchangePositions = exchangeSnapshot?.untracked ?? [];
    $: positionsCount = openTrades.length + exchangePositions.length;
    $: waitingForExchange = exchangeSnapshot?.at === null;
    $: positionsSubtitle = $historyStore.errors.status ? 'Количество недоступно'
        : waitingForExchange ? 'Ожидаем данные OKX'
        : exchangeSnapshot?.stale ? `По последней сверке: ${positionsCount}`
        : accountLoading && positionsCount === 0 ? 'Загрузка…'
        : `Сейчас открыто ${positionsCount}`;
    $: balanceValue = account?.totalEquity;

    $: totalTrades =
        typeof statsData?.totalTrades === 'number'
            ? `${statsData.totalTrades}`
            : '—';

    $: openTradesCount = $historyStore.errors.status ? 'Нет данных'
        : waitingForExchange || (accountLoading && positionsCount === 0) ? 'Загрузка…'
        : `${positionsCount}`;

    $: closedTradesCount =
        typeof statsData?.closedTrades === 'number'
            ? `${statsData.closedTrades}`
            : statsLoading ? 'Загрузка…' : 'Нет данных';

    $: winrate =
        typeof statsData?.winRate === 'number'
            ? formatPct(statsData.winRate)
            : '—';



    $: avgPnl =
        typeof statsData?.avgPnL === 'number'
            ? formatPnl(statsData.avgPnL)
            : '—';

    $: wins =
        typeof statsData?.wins === 'number'
            ? `${statsData.wins}`
            : '—';

    $: losses =
        typeof statsData?.losses === 'number'
            ? `${statsData.losses}`
            : '—';

    $: serviceError =
        $historyStore.errors.status ||
        $settingsStore.error;

    $: accountLoading = ['idle', 'loading'].includes($historyStore.loadState.status);
    $: statsLoading = ['idle', 'loading'].includes($historyStore.loadState.stats);

    $: isLoading =
        $historyStore.loading ||
        $settingsStore.loading;



</script>

<div class="stack">
    <ServiceStatusCard compact onRefresh={refresh} refreshing={isLoading} />
    <OverviewMetrics balance={balanceValue} stats={statsData} balanceLoading={accountLoading} {statsLoading} />
    {#if $historyStore.error}<p class="data-warning" role="alert">Не все данные удалось обновить: {$historyStore.error}</p>{/if}

    <Card>
        <SectionHeader
                title="Торговля аккаунта"
                subtitle="Настройка аккаунта и последний сигнал"
        >
            <svelte:fragment slot="actions">
                <div class="header-actions">
                    <StatusBadge tone={serviceError ? 'danger' : $historyStore.botRunning ? 'success' : 'muted'}>
                        {serviceError ? 'Ошибка' : accountLoading ? 'Проверяем…' : $historyStore.botRunning ? 'Запущен' : 'Остановлен'}
                    </StatusBadge>

                    <Button variant="ghost" on:click={refresh} disabled={isLoading}>
                        {isLoading ? '...' : 'Обновить'}
                    </Button>
                </div>
            </svelte:fragment>
        </SectionHeader>

        <div class="rows">
            <InfoRow
                    label="Последний сигнал"
                    value={signalText}
                    valueTone={signal ? 'default' : 'muted'}
            />
            <InfoRow
                    label="Автоматические входы"
                    value={serviceError ? 'Не удалось проверить' : accountLoading ? 'Проверяем…' : $historyStore.botRunning ? 'Включены' : 'Выключены'}
                    valueTone={serviceError ? 'danger' : $historyStore.botRunning ? 'success' : 'muted'}
            />
            <InfoRow label="Биржа" value="OKX" />
        </div>
    </Card>

    <Card>
        <SectionHeader
                title="Общая статистика"
                subtitle="Показатели по всем сделкам"
        />

        <div class="stats-grid">
            <Card className="mini-card" padded={true}>
                <div class="stat-label">Винрейт</div>
                <div class="mini-value">{winrate}</div>
            </Card>

            <Card className="mini-card" padded={true}>
                <div class="stat-label">Средний P&amp;L</div>
                <div
                        class="mini-value"
                        class:profit={typeof statsData?.avgPnL === 'number' && statsData.avgPnL > 0}
                        class:loss={typeof statsData?.avgPnL === 'number' && statsData.avgPnL < 0}
                >
                    {avgPnl}
                </div>
            </Card>

            <Card className="mini-card" padded={true}>
                <div class="stat-label">Сделок</div>
                <div class="mini-value">{totalTrades}</div>
            </Card>
        </div>

        <div class="rows stats-rows">
            <InfoRow label="Открытых" value={openTradesCount} />
            <InfoRow label="Закрытых" value={closedTradesCount} />
            <InfoRow label="Побед" value={wins} valueTone="success" />
            <InfoRow label="Убытков" value={losses} valueTone="danger" />
        </div>
    </Card>

    <PnlTrendCard trades={$historyStore.trades ?? []} />
    <Card>
        <SectionHeader
                title="Активные сделки"
                subtitle={positionsSubtitle}
        >
            <svelte:fragment slot="actions">
                <Button variant="ghost" on:click={() => goto(resolve('/deals'))}>
                    Все
                </Button>
            </svelte:fragment>
        </SectionHeader>

        {#if positionsCount === 0 && (accountLoading || waitingForExchange) && !$historyStore.errors.status}
            <Card className="inner-card">
                <div class="empty">Загружаем сделки...</div>
            </Card>
        {:else if $historyStore.errors.status}
            <Card className="inner-card error-card">
                <div class="error-text">{$historyStore.errors.status}</div>
            </Card>
        {:else if positionsCount === 0 && !exchangeSnapshot?.stale}
            <Card className="inner-card">
                <div class="empty">Нет открытых позиций</div>
            </Card>
        {:else}
            {#if exchangeSnapshot?.stale}
                <p class="empty">Данные OKX устарели.</p>
            {/if}
            <div class="trade-list">
                {#each exchangePositions.slice(0, 3) as position, index (`${position.symbol}:${position.side}:${position.margin_mode}:${index}`)}
                    <ExchangePositionCard {position} />
                {/each}
                {#each openTrades.slice(0, Math.max(3 - exchangePositions.length, 0)) as trade (trade.id)}
                    <CompactTradeCard {trade} />
                {/each}
            </div>
        {/if}
    </Card>
</div>

<style>
    .stack {
        display: flex;
        flex-direction: column;
        gap: 12px;
    }

    .data-warning {margin:0;font-size:13px;color:var(--warning);line-height:1.4;}

    .header-actions {
        display: flex;
        align-items: center;
        gap: 8px;
    }

    .rows {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 12px;
    }

    .stats-rows {
        margin-top: 10px;
    }

    .stat-label {
        font-size: 11px;
        color: var(--text-muted);
    }


    .mini-value {
        margin-top: 6px;
        font-size: 18px;
        font-weight: 600;
        color: var(--text-main);
        line-height: 1.2;
        white-space: nowrap;
        overflow-x: auto;
    }

    .stats-grid {
        margin-top: 12px;
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
    }


    .profit {
        color: var(--success);
    }

    .loss {
        color: var(--danger);
    }

    /*.bars {*/
    /*    display: flex;*/
    /*    align-items: end;*/
    /*    gap: 8px;*/
    /*    height: 110px;*/
    /*    margin-top: 12px;*/
    /*    padding: 12px;*/
    /*    border-radius: 14px;*/
    /*    background: var(--bg-soft);*/
    /*}*/

    /*.bar-col {*/
    /*    flex: 1;*/
    /*    display: flex;*/
    /*    flex-direction: column;*/
    /*    align-items: center;*/
    /*    gap: 8px;*/
    /*}*/

    /*.bar-track {*/
    /*    width: 100%;*/
    /*    height: 88px;*/
    /*    display: flex;*/
    /*    align-items: end;*/
    /*    border-radius: 10px;*/
    /*    background: var(--bg-soft);*/
    /*    overflow: hidden;*/
    /*}*/

    /*.bar-fill {*/
    /*    width: 100%;*/
    /*    border-radius: 10px;*/
    /*}*/

    /*.bar-positive {*/
    /*    background: var(--success-soft);*/
    /*}*/

    /*.bar-negative {*/
    /*    background: var(--danger-soft);*/
    /*}*/

    /*.bar-label {*/
    /*    font-size: 10px;*/
    /*    color: var(--text-muted);*/
    /*}*/


    .trade-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 12px;
    }



    .empty {
        font-size: 13px;
        color: var(--text-muted);
    }



    .error-text {
        font-size: 13px;
        color: var(--danger);
    }

</style>
