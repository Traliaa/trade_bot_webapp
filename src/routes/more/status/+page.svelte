<script lang="ts">
    import ServiceStatusCard from '$lib/components/overview/ServiceStatusCard.svelte';
    import { resolve } from '$app/paths';
</script>
<svelte:head><title>Состояние бота · trade</title></svelte:head>
<a class="back" href={resolve('/more')}>← Ещё</a>
<ServiceStatusCard detailed />
<style>.back { display:inline-block; min-height:44px; padding:8px 0; color:var(--accent); text-decoration:none; }</style>
