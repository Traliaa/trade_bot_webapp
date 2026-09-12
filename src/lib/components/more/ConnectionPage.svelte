<script lang="ts">
    import { onMount } from 'svelte';
    import { beforeNavigate } from '$app/navigation';
    import { settingsStore } from '$lib/stores/settings';
    import { trade } from '$lib/api/tradeApi';
    import Card from '$lib/components/ui/Card.svelte';
    import Button from '$lib/components/ui/Button.svelte';
    import SectionHeader from '$lib/components/ui/SectionHeader.svelte';

    let apiKey = '';
    let apiSecret = '';
    let passphrase = '';
    let saving = false;
    let error: string | null = null;
    let saved = false;
    $: dirty = Boolean(apiKey || apiSecret || passphrase);
    $: complete = Boolean(apiKey.trim() && apiSecret.trim() && passphrase.trim());
    onMount(() => { void settingsStore.load(); });
    beforeNavigate(({cancel}) => {
        if (dirty && !window.confirm('Новые ключи не сохранены. Выйти без сохранения?')) cancel();
    });
    function beforeUnload(event: BeforeUnloadEvent) {
        if (dirty) {event.preventDefault(); event.returnValue = '';}
    }
    function clear() {apiKey = ''; apiSecret = ''; passphrase = '';}
    async function save() {
        if (!complete || saving) return;
        saving = true; error = null; saved = false;
        try {
            await trade.saveOKXKeys({api_key: apiKey, api_secret: apiSecret, passphrase});
            clear();
            saved = true;
            await settingsStore.load();
        } catch {error = 'Не удалось подтвердить сохранение ключей. Проверьте соединение и статус подключения.';}
        finally {saving = false;}
    }
</script>

<svelte:window on:beforeunload={beforeUnload} />
<Card>
    <SectionHeader title="Подключение OKX" subtitle="Ключи вводятся только для замены и не возвращаются с сервера" />
    <p class="status">{$settingsStore.loading ? 'Проверяем настройки…' : $settingsStore.error ? 'Статус сохранённых ключей неизвестен' : $settingsStore.data?.okx_configured ? 'Ключи сохранены' : 'Ключи ещё не настроены'}</p>
    <p class="hint">Это статус сохранения, а не проверка связи с биржей. Для замены укажите все три значения. Пустые поля не удаляют действующие ключи.</p>
    {#if $settingsStore.error}<p class="error" role="alert">Не удалось загрузить статус подключения.</p><Button on:click={() => settingsStore.load()}>Повторить</Button>{/if}
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    {#if saved}<p class="success" role="status">Новый комплект ключей сохранён. Поля очищены.</p>{/if}
    <form on:submit|preventDefault={save} autocomplete="off">
        <fieldset disabled={saving}>
            <label>API key<input type="password" bind:value={apiKey} autocomplete="new-password" spellcheck="false" required /></label>
            <label>API secret<input type="password" bind:value={apiSecret} autocomplete="new-password" spellcheck="false" required /></label>
            <label>Passphrase<input type="password" bind:value={passphrase} autocomplete="new-password" spellcheck="false" required /></label>
        </fieldset>
        <div class="actions"><Button type="submit" variant="primary" disabled={!complete || saving}>{saving ? 'Сохраняем…' : 'Сохранить новые ключи'}</Button><Button on:click={clear} disabled={!dirty || saving}>Очистить ввод</Button></div>
    </form>
</Card>

<style>
    fieldset {border:0;padding:0;margin:16px 0;display:grid;gap:16px;min-width:0;}
    label {display:grid;gap:6px;font-size:14px;}
    input {min-height:44px;width:100%;border:1px solid var(--border);border-radius:10px;padding:10px 12px;background:var(--bg-input);color:var(--text-main);font-size:16px;}
    .actions {display:flex;gap:8px;flex-wrap:wrap;}
    .hint {font-size:13px;color:var(--text-muted);line-height:1.5;}
    .status {font-size:15px;font-weight:600;}
    .error {color:var(--danger);font-size:14px;}
    .success {color:var(--success);font-size:14px;}
</style>
