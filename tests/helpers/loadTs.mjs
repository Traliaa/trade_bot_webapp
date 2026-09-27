import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve, dirname } from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';

// Execute real TS modules with Svelte aliases; replace only external boundaries.
const root = new URL('../../', import.meta.url).pathname;
const require = createRequire(new URL('../../package.json', import.meta.url));
export function loadTs(path, { modules = {}, globals = {} } = {}) {
    const cache = new Map();
    const context = vm.createContext({ console, URL, Error, AbortController, setTimeout, clearTimeout,
        fetch: globalThis.fetch, ...globals });
    function load(file) {
        if (!existsSync(file)) file += '.ts';
        if (cache.has(file)) return cache.get(file).exports;
        const module = { exports: {} };
        cache.set(file, module);
        const localRequire = name => {
            if (name in modules) return modules[name];
            if (name.startsWith('$lib/')) return load(resolve(root, 'src/lib', name.slice(5)));
            if (name.startsWith('.')) return load(resolve(dirname(file), name));
            return require(name);
        };
        const code = ts.transpileModule(readFileSync(file, 'utf8'), {
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
        }).outputText;
        vm.runInContext(`(function(require,module,exports){${code}\n})`, context, { filename: file })(localRequire, module, module.exports);
        return module.exports;
    }
    return load(resolve(root, path));
}

export function deferred() {
    let resolve, reject;
    const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
    return { promise, resolve, reject };
}
export const flush = () => new Promise(resolve => setImmediate(resolve));
