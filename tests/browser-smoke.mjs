// Run against tests/mock-api.mjs and Vite on 5191; never use a production URL.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp, readFile, writeFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';

const artifacts = await mkdtemp('/private/tmp/trade-ui-browser-');
const chrome = spawn(process.env.CHROME_BIN ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
    '--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--remote-debugging-port=0', `--user-data-dir=${artifacts}/profile`, 'about:blank'
], {stdio: 'ignore'});
let socket;
try {
    let port;
    for (let i = 0; i < 60; i++) {
        try {port = (await readFile(`${artifacts}/profile/DevToolsActivePort`, 'utf8')).split('\n')[0]; break;} catch {await delay(200);}
    }
    assert.ok(port, 'isolated Chrome failed to start');
    const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const page = pages.find(p => p.type === 'page');
    socket = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {socket.onopen = resolve; socket.onerror = reject;});
    let nextID = 0;
    const pending = new Map();
    const exceptions = [];
    let dismissDialogs = false;
    let dialogCount = 0;
    socket.onmessage = ({data}) => {
        const message = JSON.parse(data);
        if (message.method === 'Page.javascriptDialogOpening' && dismissDialogs) {
            dialogCount++;
            void command('Page.handleJavaScriptDialog', {accept: false});
        }
        if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params.exceptionDetails.text);
        if (message.id) {
            const item = pending.get(message.id);
            if (item) {pending.delete(message.id); message.error ? item.reject(Error(message.error.message)) : item.resolve(message.result);}
        }
    };
    function command(method, params = {}) {
        const id = ++nextID;
        return new Promise((resolve, reject) => {pending.set(id, {resolve, reject}); socket.send(JSON.stringify({id, method, params}));});
    }
    async function evaluate(expression) {
        const result = await command('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true, userGesture: true});
        if (result.exceptionDetails) throw Error(JSON.stringify(result.exceptionDetails));
        return result.result.value;
    }
    async function until(expression) {
        for (let i = 0; i < 100; i++) {if (await evaluate(`document.body && (${expression})`)) return; await delay(150);}
        throw Error(`UI condition timed out: ${expression}\n${await evaluate('document.body.innerText')}`);
    }
    async function navigate(path) {
        await command('Page.navigate', {url: `http://127.0.0.1:5191${path}`});
    }
    const clickButton = text => evaluate(`Array.from(document.querySelectorAll('button')).find(e => e.textContent.trim() === ${JSON.stringify(text)})?.click()`);
    async function screenshot(name) {
        await delay(200); // Let short button color transitions settle after a theme switch.
        const {data} = await command('Page.captureScreenshot', {format: 'png', captureBeyondViewport: false});
        await writeFile(`${artifacts}/${name}.png`, Buffer.from(data, 'base64'));
    }
    async function noOverflow() {
        assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, 'horizontal overflow');
    }
    await command('Runtime.enable');
    await command('Page.enable');
    await command('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 1, mobile: true});
    await fetch('http://127.0.0.1:5190/__test/stats?value=ready', {method:'POST'});
    await fetch('http://127.0.0.1:5190/__test/state?value=ready', {method:'POST'});
    await navigate('/more');
    await until("document.body.innerText.includes('Оформление')");
    await clickButton('Светлая');
    await until("document.documentElement.dataset.theme === 'light'");
    await noOverflow();
    await screenshot('more-light');
    await clickButton('Тёмная');
    await until("document.documentElement.dataset.theme === 'dark'");
    await screenshot('more-dark');
    await navigate('/more');
    await until("document.body.innerText.includes('Оформление')");
    assert.equal(await evaluate('document.documentElement.dataset.theme'), 'dark', 'manual theme did not persist');
    await clickButton('Авто');
    await command('Emulation.setEmulatedMedia', {features: [{name: 'prefers-color-scheme', value: 'light'}]});
    await until("document.documentElement.dataset.theme === 'light'");
    await command('Emulation.setEmulatedMedia', {features: [{name: 'prefers-color-scheme', value: 'dark'}]});
    await until("document.documentElement.dataset.theme === 'dark'");
    console.log('PASS: both themes, saved preference, live OS auto changes');

    await navigate('/');
    await until("document.querySelector('.account-metrics')?.innerText.includes('-51,93')");
    assert.ok(await evaluate("document.querySelector('.account-metrics').innerText.includes('1 205')"), 'overview uses complete closed count');
    assert.equal(await evaluate("document.body.innerText.includes('База данных')"), false, 'technical diagnostics still on overview');
    assert.ok(await evaluate("document.querySelector('select[aria-label=\"Цветовая тема\"]')?.getBoundingClientRect().bottom < 120"), 'theme control hidden below fold');
    await evaluate("{ const theme = document.querySelector('select[aria-label=\"Цветовая тема\"]'); theme.value='light'; theme.dispatchEvent(new Event('change',{bubbles:true})); }");
    await until("document.documentElement.dataset.theme === 'light'");
    await screenshot('overview-light');
    await evaluate("{ const theme = document.querySelector('select[aria-label=\"Цветовая тема\"]'); theme.value='dark'; theme.dispatchEvent(new Event('change',{bubbles:true})); }");
    await until("document.documentElement.dataset.theme === 'dark'");
    await screenshot('overview-dark');
    for (const width of [320, 390]) {
        await command('Emulation.setDeviceMetricsOverride', {width,height:640,deviceScaleFactor:1,mobile:true});
        await noOverflow();
        assert.ok(await evaluate("Array.from(document.querySelectorAll('.pnl')).every(e => getComputedStyle(e).whiteSpace === 'nowrap' && e.scrollWidth <= e.clientWidth)"), 'PnL clipped or split');
        await screenshot(`overview-${width}`);
    }
    await fetch('http://127.0.0.1:5190/__test/stats?value=error', {method:'POST'});
    await clickButton('Обновить');
    await until("document.querySelector('.account-metrics').innerText.includes('Нет данных')");
    assert.equal(await evaluate("document.querySelector('.account-metrics').innerText.includes('-51,93')"), false, 'stale PnL still shown as current');
    assert.equal(await evaluate("document.body.innerText.includes('Сейчас открыто 0')"), true, 'stats failure hides successfully loaded positions');
    await navigate('/deals');
    await until("document.body.innerText.includes('Количество недоступно')");
    assert.equal(await evaluate("document.body.innerText.includes('Сейчас открыто 0')"), false, 'deals page claims zero during failed refresh');
    await fetch('http://127.0.0.1:5190/__test/stats?value=ready', {method:'POST'});
    await navigate('/');
    await until("document.querySelector('.account-metrics')?.innerText.includes('-51,93')");
    console.log('PASS: overview totals, visible theme, narrow metrics, stats failure and recovery');
    await command('Emulation.setDeviceMetricsOverride', {width:390,height:844,deviceScaleFactor:1,mobile:true});

    await navigate('/strategy');
    await until("document.body.innerText.includes('Вход в сделку')");
    await until("document.body.innerText.includes('Что действует на сервере') && document.body.innerText.includes('0.2%')");
    await noOverflow();
    const fields = await evaluate("Array.from(document.querySelectorAll('input[type=number]')).map(e => {const r=e.getBoundingClientRect();return {x:r.x,y:r.y,height:r.height,width:r.width}})");
    assert.equal(fields.length, 5);
    assert.equal(fields[0].y, fields[1].y, 'strategy fields are not in two columns');
    assert.ok(fields.every(f => f.height >= 44));
    await screenshot('strategy-dark');
    for (const width of [320, 768, 1280]) {
        await command('Emulation.setDeviceMetricsOverride', {width, height: 844, deviceScaleFactor: 1, mobile: width < 768});
        await delay(100);
        await noOverflow();
    }
    console.log('PASS: compact strategy and widths 320/390/768/1280');

    await evaluate("const input = document.querySelector('input[type=number]'); input.value = '1.25'; input.dispatchEvent(new Event('input', {bubbles:true}));");
    await until("document.body.innerText.includes('Есть несохранённые изменения')");
    dismissDialogs = true;
    await evaluate("document.querySelector('nav.bottom-nav a[href=\"/more\"]').click()");
    for (let i = 0; i < 30 && !dialogCount; i++) await delay(100);
    assert.equal(dialogCount, 1, 'missing unsaved changes confirmation');
    assert.equal(await evaluate('location.pathname'), '/strategy', 'draft was discarded despite cancel');
    await clickButton('Отменить');
    await until("!document.body.innerText.includes('Есть несохранённые изменения')");
    dismissDialogs = false;
    console.log('PASS: unsaved draft blocks navigation until explicitly discarded');

    await command('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 1, mobile: true});
    await navigate('/more/status');
    await until("document.body.innerText.includes('Сервис доступен')");
    assert.ok(await evaluate("document.body.innerText.includes('Анализируемые монеты')"));
    await evaluate("Array.from(document.querySelectorAll('summary')).find(e => e.textContent.includes('Показать список монет')).click()");
    await until("document.body.innerText.includes('BTC-USDT-SWAP')");
    await screenshot('status-ready-dark');
    await evaluate('window.originalDateNow = Date.now; Date.now = () => window.originalDateNow() + 61000;');
    await until("document.body.innerText.includes('Данные состояния устарели')");
    assert.equal(await evaluate("Array.from(document.querySelectorAll('h2')).some(e => e.classList.contains('healthy'))"), false, 'stale cached response still green');
    await evaluate('Date.now = window.originalDateNow;');
    await fetch('http://127.0.0.1:5190/__test/state?value=degraded', {method:'POST'});
    await clickButton('Обновить');
    await until("document.body.innerText.includes('Есть проблемы') && document.body.innerText.includes('Нет свежих данных')");
    await screenshot('status-degraded-dark');
    await fetch('http://127.0.0.1:5190/__test/state?value=ready', {method:'POST'});
    await command('Network.enable');
    await command('Network.emulateNetworkConditions', {offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0});
    await clickButton('Обновить');
    await until("document.body.innerText.includes('Сервис недоступен или нет связи')");
    assert.equal(await evaluate("Array.from(document.querySelectorAll('h2')).some(e => e.classList.contains('healthy'))"), false, 'offline UI still green');
    await screenshot('status-offline-dark');
    await command('Network.emulateNetworkConditions', {offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1});
    await clickButton('Обновить');
    await until("document.body.innerText.includes('Сервис доступен')");
    assert.deepEqual(exceptions, [], 'uncaught browser exceptions');
    console.log('PASS: fresh data, stale market, network failure and recovery');
    await navigate('/more/connection');
    await until("document.body.innerText.includes('Ключи сохранены')");
    assert.equal(await evaluate("document.querySelectorAll('input[type=password]').length"), 3);
    assert.ok(await evaluate("Array.from(document.querySelectorAll('input')).every(e => e.value === '')"), 'saved secrets appeared in form');
    assert.ok(await evaluate("Array.from(document.querySelectorAll('button')).find(e => e.textContent.includes('Сохранить новые ключи')).disabled"));
    await evaluate("document.querySelectorAll('input').forEach((e,i) => { e.value = 'test-only-credential-' + i; e.dispatchEvent(new Event('input', {bubbles:true})); })");
    await clickButton('Сохранить новые ключи');
    await until("document.body.innerText.includes('Не удалось подтвердить сохранение ключей')");
    assert.ok(await evaluate("!JSON.stringify(localStorage).includes('test-only-credential')"), 'credential persisted to local storage');
    await clickButton('Очистить ввод');
    assert.ok(await evaluate("Array.from(document.querySelectorAll('input')).every(e => e.value === '')"));
    await noOverflow();
    await screenshot('connection-dark');
    assert.deepEqual(exceptions, [], 'uncaught browser exceptions');
    console.log('PASS: server caps, analyzed coin list, blank write-only keys and safe save failure');
    await navigate('/admin');
    await until("document.querySelector('details.diagnostics summary')");
    await evaluate("document.querySelector('details.diagnostics summary').click()");
    await until("document.body.innerText.includes('База данных') && document.body.innerText.includes('Журнал подготовки')");
    await evaluate("document.querySelector('details.diagnostics summary').click()");
    await until("document.body.innerText.includes('От сигнала до сделки') && document.body.innerText.includes('Позиций открыто')");
    await noOverflow();
    await screenshot('admin-funnel-dark');
    assert.deepEqual(exceptions, [], 'uncaught browser exceptions');
    console.log('PASS: execution funnel in admin');
    console.log(`Screenshots: ${artifacts}`);
} finally {
    socket?.close();
    chrome.kill('SIGTERM');
}
