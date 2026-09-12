<script lang="ts">
    import ConnectionPage from '$lib/components/more/ConnectionPage.svelte';
    import { resolve } from '$app/paths';
</script>
<svelte:head><title>Подключение OKX · trade</title></svelte:head>
<a class="back" href={resolve('/more')}>← Ещё</a>
<ConnectionPage />
<style>.back {display:inline-block;min-height:44px;padding:8px 0;color:var(--accent);text-decoration:none;}</style>
