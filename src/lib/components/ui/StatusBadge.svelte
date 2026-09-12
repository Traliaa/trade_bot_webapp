<script lang="ts">
  export let tone: 'success' | 'danger' | 'neutral' | 'muted' = 'neutral';
</script>

<span class={`badge ${tone}`}>
  <slot />
</span>

<style>
    .badge {
        display: inline-flex;
        align-items: center;
        border-radius: 999px;
        padding: 5px 10px;
        font-size: 11px;
        border: 1px solid transparent;
    }

    .success {
        color: var(--success);
        background: var(--success-soft);
        border-color: var(--success-soft);
    }

    .danger {
        color: var(--danger);
        background: var(--danger-soft);
        border-color: var(--danger-soft);
    }

    .neutral,
    .muted {
        color: var(--text-soft);
        background: var(--bg-soft);
        border-color: var(--border);
    }
</style>
