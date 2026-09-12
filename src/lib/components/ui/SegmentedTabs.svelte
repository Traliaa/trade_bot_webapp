<script lang="ts">
    import type { SegmentedTabItem } from '$lib/types/ui';

    export let value = '';
    export let items: SegmentedTabItem[] = [];
    export let columns = 0;
    export let size: 'sm' | 'md' = 'md';

    $: gridColumns = columns > 0 ? columns : items.length;
</script>

<div
        class={`tabs ${size}`}
        style={`grid-template-columns: repeat(${gridColumns}, minmax(0, 1fr));`}
>
    {#each items as item}
        <button
                type="button"
                class:active={value === item.key}
                aria-pressed={value === item.key}
                on:click={() => (value = item.key)}
        >
            {item.label}
        </button>
    {/each}
</div>

<style>
    .tabs {
        display: grid;
        gap: 8px;
        padding: 4px;
        border-radius: 16px;
        background: var(--bg-soft);
        border: 1px solid var(--border);
    }

    .tabs.sm {
        gap: 6px;
    }

    .tabs button {
        min-width: 0;
        overflow-wrap: anywhere;
        min-height: 44px;
        border: 0;
        border-radius: 12px;
        background: transparent;
        color: var(--text-muted);
        transition: 0.15s ease;
        font-weight: 500;
    }

    .tabs.md button {
        padding: 10px 12px;
        font-size: 14px;
    }

    .tabs.sm button {
        padding: 10px 6px;
        font-size: 12px;
    }

    .tabs button.active {
        background: var(--accent);
        color: var(--accent-text);
    }
</style>
