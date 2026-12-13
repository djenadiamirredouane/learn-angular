/**
 * Runtime of the exercise sandbox (public/runner/index.html).
 * Bundled with esbuild (npm run build:runner) into public/runner/runtime.js.
 *
 * It receives user code (TypeScript) + tests through postMessage, transpiles the code
 * with the TypeScript compiler (loaded as a global `ts`), runs it against a real Angular
 * runtime in JIT mode, executes the tests and posts the results back.
 */
import '@angular/compiler';
import * as core from '@angular/core';
import * as common from '@angular/common';
import * as commonTesting from '@angular/common/testing';
import * as http from '@angular/common/http';
import * as httpTesting from '@angular/common/http/testing';
import * as forms from '@angular/forms';
import * as platformBrowser from '@angular/platform-browser';
import * as router from '@angular/router';
import * as interop from '@angular/core/rxjs-interop';
import * as rxjs from 'rxjs';
import * as operators from 'rxjs/operators';

declare const ts: any;

const modules: Record<string, unknown> = {
  '@angular/core': core,
  '@angular/common': common,
  '@angular/common/testing': commonTesting,
  '@angular/common/http': http,
  '@angular/common/http/testing': httpTesting,
  '@angular/forms': forms,
  '@angular/platform-browser': platformBrowser,
  '@angular/router': router,
  '@angular/core/rxjs-interop': interop,
  rxjs,
  'rxjs/operators': operators,
};

const lib = {
  core,
  common,
  commonTesting,
  http,
  httpTesting,
  forms,
  platformBrowser,
  router,
  interop,
  rxjs,
  operators,
};

/* ------------------------------------------------------------------------------------------ */
/* TypeScript -> JS, with the decorators the Angular CLI adds for signal-based APIs in JIT     */
/* ------------------------------------------------------------------------------------------ */

const SIGNAL_INPUT = new Set(['input']);
const SIGNAL_MODEL = new Set(['model']);
const SIGNAL_OUTPUT = new Set(['output', 'outputFromObservable']);
const SIGNAL_QUERIES: Record<string, string> = {
  viewChild: 'ViewChild',
  viewChildren: 'ViewChildren',
  contentChild: 'ContentChild',
  contentChildren: 'ContentChildren',
};

function signalApiTransformer(context: any) {
  const f = ts.factory;

  const ngRef = (name: string) => f.createPropertyAccessExpression(f.createIdentifier('__ng'), name);

  const readAlias = (obj: any): any => {
    if (!obj || !ts.isObjectLiteralExpression(obj)) return undefined;
    for (const p of obj.properties) {
      if (ts.isPropertyAssignment(p) && ts.isIdentifier(p.name) && p.name.text === 'alias' && ts.isStringLiteral(p.initializer)) {
        return p.initializer.text;
      }
    }
    return undefined;
  };

  const decoratorsFor = (prop: any): any[] => {
    const init = prop.initializer;
    if (!init || !ts.isCallExpression(init) || !ts.isIdentifier(prop.name)) return [];
    let fn: string | undefined;
    let required = false;
    const callee = init.expression;
    if (ts.isIdentifier(callee)) fn = callee.text;
    else if (
      ts.isPropertyAccessExpression(callee) &&
      ts.isIdentifier(callee.expression) &&
      callee.name.text === 'required'
    ) {
      fn = callee.expression.text;
      required = true;
    }
    if (!fn) return [];
    const field = prop.name.text;
    const args = init.arguments;

    if (SIGNAL_INPUT.has(fn) || SIGNAL_MODEL.has(fn)) {
      const opts = required ? args[0] : args[1];
      const alias = readAlias(opts) ?? field;
      const inputDec = f.createDecorator(
        f.createCallExpression(ngRef('Input'), undefined, [
          f.createObjectLiteralExpression([
            f.createPropertyAssignment('isSignal', f.createTrue()),
            f.createPropertyAssignment('alias', f.createStringLiteral(alias)),
            f.createPropertyAssignment('required', required ? f.createTrue() : f.createFalse()),
            f.createPropertyAssignment('transform', f.createIdentifier('undefined')),
          ]),
        ]),
      );
      if (SIGNAL_MODEL.has(fn)) {
        const outDec = f.createDecorator(
          f.createCallExpression(ngRef('Output'), undefined, [f.createStringLiteral(alias + 'Change')]),
        );
        return [inputDec, outDec];
      }
      return [inputDec];
    }
    if (SIGNAL_OUTPUT.has(fn)) {
      const opts = fn === 'output' ? args[0] : args[1];
      const alias = readAlias(opts) ?? field;
      return [f.createDecorator(f.createCallExpression(ngRef('Output'), undefined, [f.createStringLiteral(alias)]))];
    }
    if (SIGNAL_QUERIES[fn]) {
      const locator = args[0];
      const opts = args[1];
      const props: any[] = [];
      if (opts && ts.isObjectLiteralExpression(opts)) props.push(f.createSpreadAssignment(opts));
      props.push(f.createPropertyAssignment('isSignal', f.createTrue()));
      return [
        f.createDecorator(
          f.createCallExpression(ngRef(SIGNAL_QUERIES[fn]), undefined, [
            locator,
            f.createObjectLiteralExpression(props),
          ]),
        ),
      ];
    }
    return [];
  };

  const visit = (node: any): any => {
    if (ts.isPropertyDeclaration(node)) {
      const extra = decoratorsFor(node);
      if (extra.length) {
        return f.updatePropertyDeclaration(
          node,
          [...extra, ...(node.modifiers ?? [])],
          node.name,
          node.questionToken ?? node.exclamationToken,
          node.type,
          node.initializer,
        );
      }
      return node;
    }
    return ts.visitEachChild(node, visit, context);
  };
  return (sf: any) => ts.visitNode(sf, visit);
}

function transpile(code: string): string {
  const out = ts.transpileModule(code, {
    fileName: 'exercise.ts',
    reportDiagnostics: true,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      experimentalDecorators: true,
      useDefineForClassFields: false,
      esModuleInterop: true,
      sourceMap: false,
    },
    transformers: { before: [signalApiTransformer] },
  });
  const errors = (out.diagnostics ?? []).filter((d: any) => d.category === ts.DiagnosticCategory.Error);
  if (errors.length) {
    const msg = errors
      .map((d: any) => {
        const text = ts.flattenDiagnosticMessageText(d.messageText, '\n');
        if (d.file && d.start != null) {
          const { line, character } = d.file.getLineAndCharacterOfPosition(d.start);
          return `Ligne ${line + 1}:${character + 1} — ${text}`;
        }
        return text;
      })
      .join('\n');
    throw new SyntaxError(msg);
  }
  return out.outputText;
}

function evaluate(js: string): Record<string, any> {
  const module = { exports: {} as Record<string, any> };
  const require = (name: string) => {
    if (name in modules) return modules[name];
    throw new Error(`Module introuvable dans le bac à sable : "${name}"`);
  };
  // eslint-disable-next-line no-new-func
  const fn = new Function('require', 'exports', 'module', '__ng', js);
  fn(require, module.exports, module, core);
  return module.exports;
}

/* ------------------------------------------------------------------------------------------ */
/* Test harness                                                                                */
/* ------------------------------------------------------------------------------------------ */

class AssertionError extends Error {}

function fmt(v: unknown): string {
  if (typeof v === 'string') return JSON.stringify(v);
  if (typeof v === 'function') return `[Function ${(v as any).name || 'anonyme'}]`;
  try {
    const s = JSON.stringify(v);
    return s === undefined ? String(v) : s;
  } catch {
    return String(v);
  }
}

function deepEqual(a: any, b: any): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => deepEqual(a[k], b[k]));
}

function expect(actual: any) {
  const make = (negate: boolean) => {
    const check = (pass: boolean, msg: string) => {
      if (pass === negate) throw new AssertionError(negate ? `Attendu le contraire : ${msg}` : msg);
    };
    return {
      toBe: (exp: any) => check(Object.is(actual, exp), `attendu ${fmt(exp)}, reçu ${fmt(actual)}`),
      toEqual: (exp: any) => check(deepEqual(actual, exp), `attendu ${fmt(exp)}, reçu ${fmt(actual)}`),
      toBeTruthy: () => check(!!actual, `attendu une valeur vraie, reçu ${fmt(actual)}`),
      toBeFalsy: () => check(!actual, `attendu une valeur fausse, reçu ${fmt(actual)}`),
      toBeDefined: () => check(actual !== undefined, `attendu une valeur définie`),
      toBeNull: () => check(actual === null, `attendu null, reçu ${fmt(actual)}`),
      toContain: (item: any) =>
        check(
          actual != null && (typeof actual === 'string' ? actual.includes(item) : Array.from(actual).includes(item)),
          `attendu que ${fmt(actual)} contienne ${fmt(item)}`,
        ),
      toHaveLength: (n: number) =>
        check(actual?.length === n, `attendu une longueur de ${n}, reçu ${fmt(actual?.length)}`),
      toBeGreaterThan: (n: number) => check(actual > n, `attendu > ${n}, reçu ${fmt(actual)}`),
      toBeLessThan: (n: number) => check(actual < n, `attendu < ${n}, reçu ${fmt(actual)}`),
      toBeInstanceOf: (c: any) => check(actual instanceof c, `attendu une instance de ${c?.name}`),
      toMatch: (re: RegExp) => check(re.test(String(actual)), `attendu que ${fmt(actual)} corresponde à ${re}`),
      toThrow: () => {
        let threw = false;
        try {
          actual();
        } catch {
          threw = true;
        }
        check(threw, `attendu une exception`);
      },
    };
  };
  return { ...make(false), not: make(true) };
}

const sleep = (ms = 0) => new Promise((r) => setTimeout(r, ms));

const liveApps: core.ApplicationRef[] = [];

const sandbox = () => document.getElementById('sandbox')!;
const preview = () => document.getElementById('preview')!;

interface MountOptions {
  inputs?: Record<string, unknown>;
  providers?: unknown[];
  target?: HTMLElement;
}

async function mount(component: core.Type<unknown>, opts: MountOptions = {}) {
  if (typeof component !== 'function') {
    throw new AssertionError(`Composant introuvable : vérifie qu'il est bien exporté (export class ...)`);
  }
  const app = await platformBrowser.createApplication({
    providers: [core.provideZonelessChangeDetection(), ...((opts.providers as any[]) ?? [])],
  });
  liveApps.push(app);
  const host = document.createElement('div');
  (opts.target ?? sandbox()).appendChild(host);
  const ref = core.createComponent(component, { environmentInjector: app.injector, hostElement: host });
  for (const [k, v] of Object.entries(opts.inputs ?? {})) ref.setInput(k, v);
  app.attachView(ref.hostView);

  const stable = async () => {
    app.tick();
    await app.whenStable();
    await sleep();
  };
  await stable();

  const q = (sel: string) => host.querySelector(sel) as HTMLElement | null;
  const must = (sel: string) => {
    const el = q(sel);
    if (!el) throw new AssertionError(`Élément introuvable dans le template : "${sel}"`);
    return el;
  };
  const norm = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

  return {
    el: host,
    ref,
    app,
    instance: ref.instance as any,
    injector: ref.injector,
    stable,
    q,
    qa: (sel: string) => Array.from(host.querySelectorAll(sel)) as HTMLElement[],
    text: (sel?: string) => norm(sel ? must(sel).textContent : host.textContent),
    texts: (sel: string) => Array.from(host.querySelectorAll(sel)).map((e) => norm(e.textContent)),
    get: <T>(token: core.ProviderToken<T>) => ref.injector.get(token),
    click: async (sel: string) => {
      must(sel).click();
      await stable();
    },
    type: async (sel: string, value: string) => {
      const el = must(sel) as HTMLInputElement;
      el.value = value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      await stable();
    },
    blur: async (sel: string) => {
      must(sel).dispatchEvent(new Event('blur'));
      await stable();
    },
    setInput: async (name: string, value: unknown) => {
      ref.setInput(name, value);
      await stable();
    },
    destroy: () => app.destroy(),
  };
}

function destroyAll() {
  while (liveApps.length) {
    try {
      liveApps.pop()!.destroy();
    } catch {
      /* ignore */
    }
  }
  sandbox().innerHTML = '';
  preview().innerHTML = '';
}

/* ------------------------------------------------------------------------------------------ */
/* Console capture                                                                             */
/* ------------------------------------------------------------------------------------------ */

type LogEntry = { level: 'log' | 'warn' | 'error'; text: string };
let logs: LogEntry[] = [];
for (const level of ['log', 'warn', 'error', 'info'] as const) {
  const orig = (console as any)[level].bind(console);
  (console as any)[level] = (...args: unknown[]) => {
    orig(...args);
    logs.push({
      level: level === 'info' ? 'log' : level,
      text: args
        .map((a) => (a instanceof Error ? `${a.name}: ${a.message}` : typeof a === 'string' ? a : fmt(a)))
        .join(' '),
    });
    if (logs.length > 200) logs.shift();
  };
}

/* ------------------------------------------------------------------------------------------ */
/* Messaging                                                                                   */
/* ------------------------------------------------------------------------------------------ */

interface RunRequest {
  type: 'run';
  id: number;
  code: string;
  tests: string;
  preview?: string;
  previewInputs?: Record<string, unknown>;
}

interface TestResult {
  name: string;
  ok: boolean;
  error?: string;
}

const withTimeout = <T>(p: Promise<T>, ms: number) =>
  Promise.race([
    p,
    new Promise<T>((_, rej) => setTimeout(() => rej(new Error(`Délai dépassé (${ms} ms)`)), ms)),
  ]);

async function run(req: RunRequest) {
  destroyAll();
  logs = [];
  const results: TestResult[] = [];
  let fatal: string | undefined;

  try {
    const js = transpile(req.code);
    const mod = evaluate(js);
    const tests: { name: string; fn: () => unknown }[] = [];
    const test = (name: string, fn: () => unknown) => tests.push({ name, fn });
    // eslint-disable-next-line no-eval
    const suite = (0, eval)(`(${req.tests})`);
    await suite({ test, expect, mount, mod, lib, sleep });

    for (const t of tests) {
      try {
        await withTimeout(Promise.resolve(t.fn()), 5000);
        results.push({ name: t.name, ok: true });
      } catch (e: any) {
        results.push({ name: t.name, ok: false, error: e?.message ?? String(e) });
      } finally {
        destroyAll();
      }
    }

    if (req.preview && mod[req.preview]) {
      try {
        await mount(mod[req.preview], { target: preview(), inputs: req.previewInputs });
      } catch (e: any) {
        logs.push({ level: 'error', text: `Aperçu : ${e?.message ?? e}` });
      }
    }
  } catch (e: any) {
    fatal = e instanceof SyntaxError ? `Erreur de syntaxe\n${e.message}` : `${e?.name ?? 'Erreur'} : ${e?.message ?? e}`;
  }

  parent.postMessage(
    {
      type: 'result',
      id: req.id,
      results,
      fatal,
      logs,
      hasPreview: preview().childElementCount > 0,
    },
    '*',
  );
}

window.addEventListener('message', (ev) => {
  const data = ev.data;
  if (data?.type === 'run') void run(data as RunRequest);
});

window.addEventListener('error', (e) => logs.push({ level: 'error', text: e.message }));
window.addEventListener('unhandledrejection', (e: PromiseRejectionEvent) =>
  logs.push({ level: 'error', text: String(e.reason?.message ?? e.reason) }),
);

parent.postMessage({ type: 'ready' }, '*');
