import test from 'node:test';
import assert from 'node:assert/strict';
import {effectiveCap} from '../src/lib/api/constraintModel.ts';
test('effective caps match server defaults, zero and stricter user settings', () => {
    assert.equal(effectiveCap(1, .2), .2);
    assert.equal(effectiveCap(.1, .2), .1);
    assert.equal(effectiveCap(0, .2), .2);
    assert.equal(effectiveCap(4, 3), 3);
    assert.equal(effectiveCap(2, 3), 2);
    assert.equal(effectiveCap(4, 0), 4);
    assert.equal(effectiveCap(undefined, 3), undefined);
});
