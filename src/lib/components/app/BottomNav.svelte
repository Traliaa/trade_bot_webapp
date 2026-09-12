<script lang="ts">
    import { page } from '$app/stores';
    import { resolve } from '$app/paths';

    const items = [
        { href: '/', label: 'Обзор' },
        { href: '/deals', label: 'Сделки' },
        { href: '/strategy', label: 'Стратегия' },
        { href: '/more', label: 'Ещё' }
    ] as const;

    $: pathname = $page.url.pathname;
</script>

<nav class="bottom-nav">
    {#each items as item}
        <a
                href={resolve(item.href)}
                class:active={pathname === item.href || item.href !== '/' && pathname.startsWith(item.href + '/') || item.href === '/more' && pathname.startsWith('/admin')}
        >
            {item.label}
        </a>
    {/each}
</nav>

<style>
    .bottom-nav {
        position: fixed;
        left: 0;
        right: 0;
        bottom: 0;
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 8px;
        padding: 10px 12px calc(10px + env(safe-area-inset-bottom));
        background: var(--bg-main);
        border-top: 1px solid var(--border);
        backdrop-filter: blur(12px);
        z-index: 20;
    }

    .bottom-nav a {
        min-height: 44px;
        display: grid;
        place-items: center;
        text-decoration: none;
        text-align: center;
        border-radius: 16px;
        padding: 10px 8px;
        font-size: 12px;
        color: var(--text-muted);
        background: var(--bg-soft);
    }

    .bottom-nav a.active {
        background: var(--accent);
        color: var(--accent-text);
    }
</style>
