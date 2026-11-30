<script lang="ts">
    import type { ExchangePosition } from '$lib/api/tradeApi';
    import Card from '$lib/components/ui/Card.svelte';
    import InfoRow from '$lib/components/ui/InfoRow.svelte';
    import StatusBadge from '$lib/components/ui/StatusBadge.svelte';

    export let position: ExchangePosition;

    const reasonLabels: Record<string, string> = {
        no_entry_intent: 'Нет записи об исходных параметрах входа',
        order_unconfirmed: 'Входной ордер пока не подтверждён',
        position_mismatch: 'Размер или исполнение позиции не совпадает с заявкой',
        protection_unconfirmed: 'Защитный стоп на весь объём не подтверждён',
        fills_unconfirmed: 'История исполнений пока не подтверждена',
        recovery_unavailable: 'Сверка для восстановления пока недоступна'
    };
    $: reason = position.recovery_reason ? reasonLabels[position.recovery_reason] : undefined;

    function format(value?: number): string {
        if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
        return value.toLocaleString('ru-RU', { maximumSignificantDigits: 10 });
    }
</script>

<Card>
    <div class="heading">
        <strong>{position.symbol}</strong>
        <StatusBadge tone={position.side === 'short' ? 'danger' : 'success'}>
            {position.side.toUpperCase()}
        </StatusBadge>
    </div>
    <div class="hint">OKX · без сопровождения</div>
    {#if reason}
        <div class="hint">{reason}</div>
    {/if}
    <InfoRow label="Размер, контрактов" value={format(position.size)} />
    <InfoRow label="Цена входа" value={format(position.entry_price)} />
    <InfoRow label="Цена OKX" value={format(position.current_price)} />
</Card>

<style>
    .heading {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
    }
    .hint {
        margin: 4px 0 8px;
        color: var(--text-muted);
        font-size: 12px;
    }
</style>
