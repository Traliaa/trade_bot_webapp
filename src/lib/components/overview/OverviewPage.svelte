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
    import ServiceStatusCard from './ServiceStatusCard.svelte';
    async function loadInitial() {
        await Promise.all([
            settingsStore.load(),
            historyStore.loadAll(10)
        ]);
    }

    async function loadPolling() {
        await Promise.all([
            historyStore.loadAll(10),
            settingsStore.load()
        ]);
    }

    onMount(() => {
        loadInitial();

        const poller = startVisibilityPoller(loadPolling, 7000);

        return () => {
            poller.stop();
        };
    });

    async function refresh() {
        hapticLight();
        await loadInitial();
    }

    function formatMoney(v?: number | null, digits = 2): string {
        if (typeof v !== 'number' || Number.isNaN(v)) return '—';
        return `${v.toLocaleString('ru-RU', {
            minimumFractionDigits: 0,
            maximumFractionDigits: digits
        })} USDT`;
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
        : $historyStore.loading ? 'Загружаем…' : 'С запуска сервиса сигналов нет';

    $: account = $historyStore.account ?? null;
    $: statsData = $historyStore.stats ?? null;
    $: openTrades = $historyStore.openTrades ?? [];
    $: closedTrades = ($historyStore.trades ?? []).filter((t) => t.isClosed);

    $: balanceValue = account?.totalEquity;
    $: balance = formatMoney(balanceValue);
    let pnlMode: 'realized' | 'unrealized' = 'realized';

    $: unrealizedPnL =
        typeof account?.unrealizedPnL === 'number'
            ? formatPnl(account?.unrealizedPnL)
            : '—';

    $: realizedPnL =
        typeof account?.realizedPnL === 'number'
            ? formatPnl(account?.realizedPnL)
            : '—';

    $: pnlValue = pnlMode === 'realized' ? realizedPnL : unrealizedPnL;

    $: pnlNumber =
        pnlMode === 'realized'
            ? account?.realizedPnL
            : account?.unrealizedPnL;

    $: totalTrades =
        typeof statsData?.totalTrades === 'number'
            ? `${statsData.totalTrades}`
            : '—';

    $: openTradesCount =
        typeof statsData?.openTrades === 'number'
            ? `${statsData.openTrades}`
            : `${openTrades.length}`;

    $: closedTradesCount =
        typeof statsData?.closedTrades === 'number'
            ? `${statsData.closedTrades}`
            : `${closedTrades.length}`;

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
        $historyStore.error ||
        $settingsStore.error;


    $: isLoading =
        $historyStore.loading ||
        $settingsStore.loading;



</script>

<div class="stack">
    <ServiceStatusCard />
    <div class="grid2">
        <Card>
            <div class="stat-label">Баланс</div>
            <div class="stat-value">{balance}</div>
            <div class="stat-sub">
                {#if balanceValue != null}
                    Баланс по аккаунту
                {:else if $historyStore.loading}
                    Загружаем баланс...
                {:else}
                    Баланс недоступен
                {/if}
            </div>
        </Card>

        <Card>
            <div class="stat-label">P&amp;L</div>

            <div class="pnl-switch">
                <button
                        class:selected={pnlMode === 'realized'}
                        on:click={() => (pnlMode = 'realized')}
                >
                    Закрытые
                </button>

                <button
                        class:selected={pnlMode === 'unrealized'}
                        on:click={() => (pnlMode = 'unrealized')}
                >
                    Открытые
                </button>
            </div>

            <div
                    class="stat-value"
                    class:profit={typeof pnlNumber === 'number' && pnlNumber > 0}
                    class:loss={typeof pnlNumber === 'number' && pnlNumber < 0}
            >
                {pnlValue}
            </div>

            <div class="stat-sub">
                {pnlMode === 'realized'
                    ? 'По закрытым сделкам'
                    : 'По открытым позициям'}
            </div>
        </Card>
    </div>

    <Card>
        <SectionHeader
                title="Торговля аккаунта"
                subtitle="Настройка аккаунта и последний сигнал"
        >
            <svelte:fragment slot="actions">
                <div class="header-actions">
                    <StatusBadge tone={serviceError ? 'danger' : $historyStore.botRunning ? 'success' : 'muted'}>
                        {serviceError ? 'Ошибка' : $historyStore.botRunning ? 'Запущен' : 'Остановлен'}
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
                    value={serviceError ? 'Не удалось проверить' : $historyStore.botRunning ? 'Включены' : 'Выключены'}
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
                subtitle={`Сейчас открыто ${openTrades.length}`}
        >
            <svelte:fragment slot="actions">
                <Button variant="ghost" on:click={() => goto(resolve('/deals'))}>
                    Все
                </Button>
            </svelte:fragment>
        </SectionHeader>

        {#if $historyStore.loading && openTrades.length === 0}
            <Card className="inner-card">
                <div class="empty">Загружаем сделки...</div>
            </Card>
        {:else if $historyStore.error}
            <Card className="inner-card error-card">
                <div class="error-text">{$historyStore.error}</div>
            </Card>
        {:else if openTrades.length === 0}
            <Card className="inner-card">
                <div class="empty">Нет открытых позиций</div>
            </Card>
        {:else}
            <div class="trade-list">
                {#each openTrades.slice(0, 3) as trade (trade.id)}
<!--                    <CompactTradeCard trade={trade} mode="open" compact />-->
                    <CompactTradeCard trade={trade}/>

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

    .grid2 {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
    }

    .grid2 :global(.ui-card) {
        padding: 12px;
        min-width: 0;
    }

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

    .stat-value {
        margin-top: 4px;
        font-size: 20px;
        font-weight: 600;
        color: var(--text-main);
        line-height: 1.2;
    }

    .stat-sub {
        margin-top: 4px;
        font-size: 12px;
        color: var(--text-muted);
    }

    .mini-value {
        margin-top: 6px;
        font-size: 18px;
        font-weight: 600;
        color: var(--text-main);
        line-height: 1.2;
    }

    .stats-grid {
        margin-top: 12px;
        display: grid;
        grid-template-columns: repeat(3, 1fr);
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

    .pnl-switch {
        margin-top: 8px;
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 4px;
    }

    .pnl-switch button {
        font-size: 10px;
        line-height: 1;
        padding: 7px 2px;
        border-radius: 8px;
        border: 1px solid var(--border);
        background: var(--bg-soft);
        color: var(--text-muted);
        cursor: pointer;
    }

    .pnl-switch button.selected {
        background: var(--accent-soft);
        border-color: var(--accent-soft);
        color: var(--accent);
    }
</style>
