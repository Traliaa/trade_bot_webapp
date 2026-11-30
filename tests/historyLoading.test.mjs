import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTs, deferred, flush } from './helpers/loadTs.mjs';

function setup() {
    const calls = { status: [], trades: [], stats: [] };
    const request = key => { const item = deferred(); calls[key].push(item); return item.promise; };
    const { historyStore: store } = loadTs('src/lib/stores/history.ts', { modules: {
        '$lib/api/tradeApi': { trade: { status: () => request('status'), getRecentTrades: () => request('trades'), tradeStats: () => request('stats') } }
    } });
    let state; store.subscribe(value => state = value);
    return { store, calls, state: () => state };
}
const status = { bot_running: true, last_signal: null, account: { TotalEquity: 63.5, AvailableBalance: 60, FrozenBalance: 0, UnrealizedPnL: 3.5, RealizedPnL: 0, UpdatedAt: '2026-09-27T12:00:00Z' }, open_trades: [] };
const stats = { stats: { total_pnl: 1.25, open_pnl: 3.5, open_trades: 1, closed_trades: 9, total_trades: 10 } };
function finish(calls, index = 0) {
    calls.status[index].resolve(status); calls.trades[index].resolve({ trades: [] }); calls.stats[index].resolve(stats);
}

test('balance appears before slow statistics finish', async () => {
    const x = setup(); const loading = x.store.loadAll(); await flush();
    x.calls.status[0].resolve(status); await flush();
    assert.equal(x.state().account?.totalEquity, 63.5);
    assert.equal(x.state().loadState.status, 'ready');
    assert.equal(x.state().loadState.stats, 'loading');
    finish(x.calls); await loading;
});
test('overlapping polls do not discard the first response or duplicate requests', async () => {
    const x = setup(); const first = x.store.loadAll(10); const second = x.store.loadAll(10); await flush();
    assert.equal(x.calls.status.length, 1);
    finish(x.calls); await Promise.all([first, second]);
    assert.equal(x.state().account.totalEquity, 63.5);
    assert.equal(x.state().loading, false);
});
test('failed statistics do not hide the account and a later retry clears the error', async () => {
    const x = setup(); const first = x.store.loadAll(); await flush();
    x.calls.status[0].resolve(status); x.calls.trades[0].resolve({ trades: [] }); x.calls.stats[0].reject(new Error('stats unavailable'));
    await first;
    assert.equal(x.state().account.totalEquity, 63.5);
    assert.equal(x.state().loadState.stats, 'error');
    assert.match(x.state().errors.stats, /stats unavailable/);
    const second = x.store.loadAll(); await flush(); finish(x.calls, 1); await second;
    assert.equal(x.state().error, null);
    assert.equal(x.state().stats.totalPnL, 1.25);
});
test('reset prevents a previous account response from repopulating the screen', async () => {
    const x = setup(); const first = x.store.loadAll(); await flush(); x.store.reset();
    const second = x.store.loadAll(); await flush(); finish(x.calls); await first;
    assert.equal(x.state().account, null);
    finish(x.calls, 1); await second; assert.equal(x.state().account.totalEquity, 63.5);
});
test('post-mutation refresh fetches new status even while an older batch is pending', async () => {
    const x = setup(); const first = x.store.loadAll(); await flush();
    x.calls.status[0].resolve(status); await flush();
    const fresh = x.store.loadAll(20, { fresh: true }); await flush();
    assert.equal(x.calls.status.length, 2);
    finish(x.calls, 1); await fresh;
    x.calls.trades[0].resolve({ trades: [] });
    x.calls.stats[0].resolve({ stats: { ...stats.stats, total_pnl: -999 } }); await first;
    assert.equal(x.state().stats.totalPnL, 1.25);
    assert.equal(x.state().loading, false);
});

test('exchange-only positions appear in the active snapshot and clear on the next snapshot', async () => {
    const x = setup();
    const at = '2026-11-30T08:00:00Z';
    const position = { symbol: 'SOL-USDT-SWAP', side: 'short', size: 0.16, entry_price: 85.28 };
    const pending = x.store.loadAll();
    await flush();
    x.calls.status[0].resolve({ ...status, exchange_positions: { at, stale: true, untracked: [position] } });
    x.calls.trades[0].resolve({ trades: [] });
    x.calls.stats[0].resolve(stats);
    await pending;
    assert.equal(x.state().exchangePositions.untracked[0].symbol, position.symbol);
    assert.equal(x.state().exchangePositions.stale, true);
    assert.equal(x.state().openTrades.length, 0);

    const refreshed = x.store.loadAll();
    await flush();
    finish(x.calls, 1);
    await refreshed;
    assert.equal(x.state().exchangePositions, null);
});
