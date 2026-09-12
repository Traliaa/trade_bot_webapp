<script lang="ts">
    export let padded = true;
    export let variant: 'default' | 'muted' | 'error' | 'success' = 'default';
    export let className = '';
</script>

<div class={`card ${variant} ${padded ? 'padded' : ''} ${className}`}>
    <slot />
</div>

<style>
    .card {
        background: var(--bg-card);
        border-radius: 16px;
        padding: 14px;
        border: 1px solid var(--border);

        color: var(--text-main);
    }
    .padded {
        padding: 14px;
    }

    .muted {
        background: var(--card-soft);
    }

    .error {
        background: var(--danger-soft);
        border-color: var(--danger-soft);
    }

    .success {
        background: var(--success-soft);
        border-color: var(--success-soft);
    }
</style>