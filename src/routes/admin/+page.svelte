<script lang="ts">
    import AdminStrategyPage from '$lib/components/admin/AdminStrategyPage.svelte';
    import { adminAccess } from '$lib/auth/admin';
    import ServiceStatusCard from '$lib/components/overview/ServiceStatusCard.svelte';
</script>

{#if $adminAccess}
    <details class="diagnostics"><summary>Состояние и диагностика</summary><ServiceStatusCard detailed /></details>
    <AdminStrategyPage />
{:else}
    <p>Этот раздел доступен только администратору.</p>
{/if}

<style>
    .diagnostics {margin-bottom:16px;}
    summary {min-height:48px;padding:14px;border:1px solid var(--border);border-radius:12px;background:var(--bg-card);font-size:15px;font-weight:600;cursor:pointer;margin-bottom:8px;}
</style>
