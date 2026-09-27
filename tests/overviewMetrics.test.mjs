import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { compile } from 'svelte/compiler';
import { render } from 'svelte/server';
import { mapTradeStatsToUi } from '../src/lib/mappers/tradeStats.ts';

test('missing and invalid trade totals are not displayed as zero', () => {
    for (const value of [undefined, null, NaN, Infinity, 'invalid']) {
        const stats = mapTradeStatsToUi({total_pnl:value, open_pnl:value, open_trades:value, closed_trades:value, total_trades:value});
        assert.equal(stats.totalPnL, null);
        assert.equal(stats.openPnL, null);
        assert.equal(stats.openTrades, null);
        assert.equal(stats.closedTrades, null);
        assert.equal(stats.totalTrades, null);
    }
});

test('a genuine zero total and no open trades remain zero', () => {
    const stats = mapTradeStatsToUi({total_pnl:0, open_pnl:0, open_trades:0, closed_trades:0, total_trades:0});
    assert.equal(stats.totalPnL, 0);
    assert.equal(stats.openPnL, 0);
    assert.equal(stats.openTrades, 0);
});

test('backend omits zero open PnL in an otherwise valid stats response', () => {
    for (const open_trades of [0, 2]) {
        const stats = mapTradeStatsToUi({total_pnl:-51.93, open_trades, closed_trades:1205, total_trades:1205+open_trades});
        assert.equal(stats.openPnL, 0);
    }
    assert.equal(mapTradeStatsToUi({}).openPnL, null);
    assert.equal(mapTradeStatsToUi({total_pnl:0, open_trades:0, closed_trades:0, total_trades:0, open_pnl:null}).openPnL, null);
});

async function metrics(props) {
    let source;
    try { source = await readFile(new URL('../src/lib/components/overview/OverviewMetrics.svelte', import.meta.url), 'utf8'); }
    catch { assert.fail('Overview must show separate open/closed results and counts'); }
    const compiled = compile(source, {generate:'server', filename:'OverviewMetrics.svelte'}).js.code
        .replace(/(['"])svelte\/internal\/server\1/g, JSON.stringify(import.meta.resolve('svelte/internal/server')));
    const { default: component } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
    return render(component, {props}).body;
}

test('overview uses trade-history PnL, not the zero realized field of account balance', async () => {
    const html = await metrics({balance:58.23, stats:mapTradeStatsToUi({total_pnl:-51.93, open_pnl:1.25, open_trades:2, closed_trades:1205, total_trades:1207})});
    assert.match(html, /-51,93/);
    assert.match(html, /\+1,25/);
    assert.match(html, /1[\s\u00a0\u202f]205/);
    assert.match(html, /Открытые/);
    assert.match(html, /Закрытые/);
    assert.match(html, /58,23/);
});

test('unavailable statistics display no data rather than invented zero results', async () => {
    const html = await metrics({balance:58.23, stats:null});
    assert.match(html, /Нет данных/);
    assert.doesNotMatch(html, />0</);
});

test('initial loading is distinct from missing data and does not hide a ready balance', async () => {
    const pending = await metrics({balance:null, stats:null, balanceLoading:true, statsLoading:true});
    assert.match(pending, /Загрузка/);
    assert.doesNotMatch(pending, /Нет данных/);
    const partial = await metrics({balance:63.5, stats:null, balanceLoading:false, statsLoading:true});
    assert.match(partial, /63,5/);
    assert.match(partial, /Загрузка/);
});
