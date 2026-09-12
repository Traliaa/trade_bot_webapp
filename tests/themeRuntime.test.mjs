import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { writable } from 'svelte/store';
import * as model from '../src/lib/telegram/themeModel.ts';

function environment({preference, osDark = false, telegram = {initData: '', colorScheme: 'light'}} = {}) {
    const listeners = new Map();
    const media = {matches: osDark, addEventListener: (_, fn) => listeners.set('media', fn), removeEventListener: () => listeners.delete('media')};
    const values = new Map(preference ? [['trade.theme', preference]] : []);
    const root = {dataset: {}};
    const localStorage = {getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value)};
    telegram.onEvent = (_, fn) => listeners.set('telegram', fn);
    telegram.offEvent = () => listeners.delete('telegram');
    const window = {Telegram: {WebApp: telegram}, matchMedia: () => media, addEventListener: (_, fn) => listeners.set('storage', fn), removeEventListener: () => listeners.delete('storage')};
    const context = vm.createContext({window, localStorage, document: {documentElement: root}, matchMedia: window.matchMedia, getComputedStyle: () => ({getPropertyValue: () => '#123456'}), exports: {}, require: name => name === 'svelte/store' ? {writable} : model});
    return {context, root, media, listeners, values, telegram};
}

const source = readFileSync(new URL('../src/lib/telegram/theme.ts', import.meta.url), 'utf8');
const runtime = ts.transpileModule(source, {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}}).outputText;
const head = readFileSync(new URL('../src/app.html', import.meta.url), 'utf8').match(/<script>\s*([\s\S]*?)<\/script>/)[1];

test('first paint and runtime agree outside Telegram, including default SDK light theme', () => {
    for (const preference of [undefined, 'auto', 'light', 'dark', 'invalid']) for (const osDark of [true, false]) {
        const e = environment({preference, osDark});
        vm.runInContext(head, e.context);
        const firstPaint = e.root.dataset.theme;
        vm.runInContext(runtime, e.context);
        const cleanup = e.context.exports.applyTelegramTheme();
        assert.equal(e.root.dataset.theme, firstPaint);
        assert.equal(firstPaint, model.resolveTheme(model.parseThemePreference(preference), undefined, osDark));
        cleanup();
        assert.equal(e.listeners.size, 0);
    }
});

test('theme switches, persists, follows events in auto, and cleans up subscriptions', () => {
    const e = environment({telegram: {initData: 'test-only', colorScheme: 'dark'}});
    vm.runInContext(runtime, e.context);
    const cleanup = e.context.exports.applyTelegramTheme();
    assert.equal(e.root.dataset.theme, 'dark');
    e.context.exports.setThemePreference('light');
    assert.equal(e.root.dataset.theme, 'light');
    assert.equal(e.values.get('trade.theme'), 'light');
    e.listeners.get('telegram')();
    assert.equal(e.root.dataset.theme, 'light');
    e.context.exports.setThemePreference('auto');
    assert.equal(e.root.dataset.theme, 'dark');
    e.telegram.colorScheme = 'light';
    e.listeners.get('telegram')();
    assert.equal(e.root.dataset.theme, 'light');
    e.telegram.initData = '';
    e.media.matches = true;
    e.listeners.get('media')();
    assert.equal(e.root.dataset.theme, 'dark');
    e.listeners.get('storage')({key: 'trade.theme', newValue: 'light'});
    assert.equal(e.root.dataset.theme, 'light');
    cleanup();
    assert.equal(e.listeners.size, 0);
});

test('disabled storage does not prevent initialization or manual switching', () => {
    const e = environment({osDark: true});
    e.context.localStorage = {getItem() {throw Error('disabled');}, setItem() {throw Error('disabled');}};
    vm.runInContext(head, e.context);
    vm.runInContext(runtime, e.context);
    const cleanup = e.context.exports.applyTelegramTheme();
    e.context.exports.setThemePreference('light');
    assert.equal(e.root.dataset.theme, 'light');
    cleanup();
});
