import test from 'node:test';
import assert from 'node:assert/strict';
import { mapTradeRecordToUiTrade } from '../src/lib/mappers/trades.ts';

function record(currentStop, status = 'open') {
    return { guid: 'test-trade', inst_id: 'TEST-USDT-SWAP', status,
        payload: { pos_side: 'long', side: 'buy', entry_price: 100, entry_size: 2,
            current_size: 1, stop_loss: 90, current_stop_loss: currentStop,
            take_profit: 130, risk_dist: 10, moved_to_be: true, took_partial: true } };
}

test('open trade shows the latest persisted stop without changing entry, risk or TP', () => {
    const original = record(105);
    const mapped = mapTradeRecordToUiTrade(original);
    assert.equal(mapped.stopLoss, 105);
    assert.equal(mapped.entryPrice, 100);
    assert.equal(mapped.riskDist, 10);
    assert.equal(mapped.takeProfit, 130);
    assert.equal(mapped.tookPartial, true);
    assert.equal(original.payload.stop_loss, 90);
});

test('short trade shows its improved stop', () => {
    const source = record(95);
    Object.assign(source.payload, {pos_side:'short', side:'sell', stop_loss:110, take_profit:70});
    assert.equal(mapTradeRecordToUiTrade(source).stopLoss, 95);
});

test('legacy or invalid current stop falls back to the original stop', () => {
    for (const value of [undefined, null, 0, -1, NaN, Infinity]) {
        assert.equal(mapTradeRecordToUiTrade(record(value)).stopLoss, 90);
    }
});

test('closed history keeps original stop and initial risk', () => {
    const mapped = mapTradeRecordToUiTrade(record(105, 'closed'));
    assert.equal(mapped.stopLoss, 90);
    assert.equal(mapped.riskDist, 10);
});
