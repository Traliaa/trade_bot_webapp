<script lang="ts">
  export let label = '';
  export let value = '';
  export let compact = false;
  export let className = '';
  export let valueTone: 'default' | 'success' | 'danger' | 'muted' = 'default';
</script>

<div class={`row ${compact ? 'compact' : ''} ${className}`}>
  <span class="left"><slot name="label">{label}</slot></span>
  <span class={`right right--${valueTone}`}><slot name="value">{value}</slot></span>
</div>

<style>
  .row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    border-radius: 14px;
    padding: 12px;
    background: var(--bg-soft);
    border: 1px solid var(--border);
    font-size: 13px;
  }

  .compact {
    padding: 10px 12px;
  }

  .left {
    color: var(--text-soft);
    min-width: 0;
  }

  .right {
    text-align: right;
    color: var(--text);
    font-weight: 500;
    min-width: 0;
    word-break: break-word;
  }

  .right--default {
    color: var(--text);
  }

  .right--success {
    color: var(--success);
  }

  .right--danger {
    color: var(--danger);
  }

  .right--muted {
    color: var(--text-muted);
  }
</style>
