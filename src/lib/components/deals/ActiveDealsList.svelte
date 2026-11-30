<script lang="ts">
    import { onMount } from 'svelte';
    import TradeCard from './TradeCard.svelte';
    import ExchangePositionCard from './ExchangePositionCard.svelte';
    import { historyStore } from '$lib/stores/history';
    import { startVisibilityPoller } from '$lib/utils/visibilityPoller';
    import { hapticLight } from '$lib/telegram/haptics';

    import Card from '$lib/components/ui/Card.svelte';
    import Button from '$lib/components/ui/Button.svelte';
    import SectionHeader from '$lib/components/ui/SectionHeader.svelte';

    onMount(() => {
        historyStore.loadAll(20);

        const poller = startVisibilityPoller(
            () => historyStore.loadAll(20),
            5000
        );

        return () => {
            poller.stop();
        };
    });

    async function refresh() {
        hapticLight();
        await historyStore.loadAll(20);
    }

    $: state = $historyStore;
    $: uiTrades = state.openTrades ?? [];
    $: snapshot = state.exchangePositions;
    $: exchangePositions = snapshot?.untracked ?? [];
    $: positionsCount = uiTrades.length + exchangePositions.length;
    $: statusLoading = state.loadState.status === 'idle' || state.loadState.status === 'loading';
    $: waitingForExchange = snapshot?.at === null;
    $: positionsSubtitle = state.errors.status ? 'Количество недоступно'
        : waitingForExchange ? 'Ожидаем данные OKX'
        : snapshot?.stale ? `По последней сверке: ${positionsCount}`
        : statusLoading && positionsCount === 0 ? 'Загрузка…'
        : `Сейчас открыто ${positionsCount}`;
</script>

<div class="stack">
    <Card variant="muted">
        <div class="info-head">
            <div class="icon">⇄</div>
            <div>
                <div class="title">Активные сделки</div>
                <div class="sub">Открытые позиции с быстрым обзором</div>
            </div>
        </div>
    </Card>

    <Card>
        <SectionHeader
                title="Открытые позиции"
                subtitle={positionsSubtitle}
        >
            <svelte:fragment slot="actions">
                <Button variant="ghost" on:click={refresh} disabled={$historyStore.loading}>
                    {$historyStore.loading ? '...' : 'Обновить'}
                </Button>
            </svelte:fragment>
        </SectionHeader>

        {#if state.errors.status}
            <div class="inner-block">
                <Card variant="error">
                    <div class="error-text">{state.errors.status}</div>
                </Card>
            </div>
        {:else if positionsCount === 0 && (waitingForExchange || statusLoading)}
            <div class="inner-block">
                <Card>
                    <div class="empty">Загружаем позиции...</div>
                </Card>
            </div>
        {:else if positionsCount === 0 && !snapshot?.stale}
            <div class="inner-block">
                <Card>
                    <div class="empty">Нет открытых позиций</div>
                </Card>
            </div>
        {:else}
            {#if snapshot?.stale}
                <p class="empty">Данные OKX устарели.</p>
            {/if}
            <div class="list">
                {#each exchangePositions as position, index (`${position.symbol}:${position.side}:${position.margin_mode}:${index}`)}
                    <ExchangePositionCard {position} />
                {/each}
                {#each uiTrades as trade (trade.id)}
                    <TradeCard {trade} />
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

    .info-head {
        display: flex;
        gap: 12px;
        align-items: flex-start;
    }

    .icon {
        width: 32px;
        height: 32px;
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: var(--accent-soft);
        color: var(--accent);
        flex-shrink: 0;
    }

    .title {
        font-size: 14px;
        font-weight: 600;
        color: var(--text-main);
    }

    .sub {
        margin-top: 2px;
        font-size: 12px;
        color: var(--text-muted);
    }

    .list {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-top: 12px;
    }

    .inner-block {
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
