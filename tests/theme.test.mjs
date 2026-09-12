import test from 'node:test';
import assert from 'node:assert/strict';
import {parseThemePreference, resolveTheme} from '../src/lib/telegram/themeModel.ts';
test('manual themes override Telegram and OS', () => {
    for (const scheme of ['light', 'dark', undefined]) for (const osDark of [false, true]) {
        assert.equal(resolveTheme('light', scheme, osDark), 'light');
        assert.equal(resolveTheme('dark', scheme, osDark), 'dark');
    }
});
test('auto follows Telegram before OS', () => {
    assert.equal(resolveTheme('auto', 'light', true), 'light');
    assert.equal(resolveTheme('auto', 'dark', false), 'dark');
    assert.equal(resolveTheme('auto', undefined, true), 'dark');
    assert.equal(resolveTheme('auto', 'invalid', false), 'light');
});
test('invalid or unavailable preference defaults to auto', () => {
    for (const value of [null, undefined, '', 'system', '{}']) assert.equal(parseThemePreference(value), 'auto');
    assert.equal(parseThemePreference('dark'), 'dark');
    assert.equal(parseThemePreference('light'), 'light');
});
