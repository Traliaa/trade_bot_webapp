import test from 'node:test';
import assert from 'node:assert/strict';
import { writable } from 'svelte/store';
import { loadTs, flush } from './helpers/loadTs.mjs';

function client(fetch) {
    const timers = new Map(); let next = 0;
    const { api } = loadTs('src/lib/api/client.ts', { modules: {
        '$lib/stores/auth': { token: writable('test-token') }, '$lib/env/public': { API_BASE: 'https://api.example.test' }
    }, globals: { fetch, setTimeout: fn => { timers.set(++next, fn); return next; }, clearTimeout: id => timers.delete(id) } });
    return { api, timers };
}
test('a hanging GET times out and aborts its transport', async () => {
    let signal;
    const x = client((_url, opts) => { signal = opts.signal; return new Promise((_yes, no) => signal?.addEventListener('abort', () => no(signal.reason), { once: true })); });
    const result = x.api('/api/status'); const rejected = assert.rejects(result, /Время ожидания/);
    assert.equal(x.timers.size, 1);
    for (const fire of x.timers.values()) fire();
    await rejected; assert.equal(signal.aborted, true); assert.equal(x.timers.size, 0);
});
test('timeout covers a stalled response body, not just headers', async () => {
    const x = client(async (_url, { signal }) => ({ ok: true, text: () => new Promise((_yes, no) => signal?.addEventListener('abort', () => no(signal.reason), { once: true })) }));
    const result = x.api('/api/stats'); const rejected = assert.rejects(result, /Время ожидания/);
    await flush(); assert.equal(x.timers.size, 1); for (const fire of x.timers.values()) fire(); await rejected;
});
test('a successful GET clears its deadline and preserves authentication', async () => {
    const x = client(async (_url, opts) => {
        assert.equal(opts.headers.Authorization, 'Bearer test-token');
        return { ok: true, text: async () => '{"value":42}' };
    });
    assert.equal((await x.api('/api/status')).value, 42); assert.equal(x.timers.size, 0);
});
test('caller cancellation is forwarded and is not reported as a timeout', async () => {
    let signal;
    const x = client((_url, opts) => { signal = opts.signal; return new Promise((_yes, no) => signal.addEventListener('abort', () => no(signal.reason), { once: true })); });
    const controller = new AbortController(); const result = x.api('/api/status', { signal: controller.signal });
    const rejected = assert.rejects(result, /user canceled/); controller.abort(new Error('user canceled'));
    await rejected; assert.equal(signal.aborted, true); assert.equal(x.timers.size, 0);
});
test('mutating requests are not retried or given a read timeout', async () => {
    let count = 0;
    const x = client(async () => { count++; throw new Error('network failure'); });
    await assert.rejects(x.api('/api/trades/id/close', { method: 'POST' }), /network failure/);
    assert.equal(count, 1); assert.equal(x.timers.size, 0);
});
