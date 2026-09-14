<script lang="ts">
    import BottomNav from '$lib/components/app/BottomNav.svelte';
    import ThemeSelector from './ThemeSelector.svelte';
</script>

<div class="app-shell">
    <main class="app-content">
        <header class="app-toolbar"><span class="brand">trade<span> / кабинет</span></span><ThemeSelector /></header>
        <slot />
    </main>

    <BottomNav />
</div>

<style>
    .app-toolbar {display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;min-height:44px;}
    .brand {font-size:17px;font-weight:700;white-space:nowrap;}
    .brand span {font-size:11px;font-weight:400;color:var(--text-muted);}
    @media(max-width:359px) {.brand span {display:none;}}
    .app-shell {
        min-height: 100dvh;
        background: var(--app-bg);
        color: var(--text-main);
    }

    .app-content {
        padding: 16px 16px calc(100px + env(safe-area-inset-bottom));
        max-width: 960px;
        margin: 0 auto;
    }
</style>
