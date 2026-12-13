# Lifecycle and DestroyRef

A component is born, renders, updates, then is destroyed. Angular lets you hook into these moments.

### Day-to-day hooks

```ts
import { Component, OnInit, OnDestroy, input } from '@angular/core';

export class Chart implements OnInit, OnDestroy {
  readonly data = input.required<number[]>();

  constructor() {
    // ⚠️ inputs are NOT available yet here
  }

  ngOnInit() {
    // ✅ inputs available: a good place for initialization that depends on them
  }

  ngOnDestroy() {
    // cleanup: timers, manual subscriptions, global listeners
  }
}
```

| Hook | When |
|---|---|
| `constructor` | instance creation: injection, declaring signals and effects |
| `ngOnInit` | once, after inputs are first received |
| `ngOnChanges` | on every input change (rarely useful with signals: prefer `computed`) |
| `ngAfterViewInit` | the view (and `viewChild`s) is ready |
| `ngOnDestroy` | right before destruction |

### DestroyRef: cleanup without a hook

`DestroyRef` lets you register cleanup **where the resource is created**, which reads better than an `ngOnDestroy` far from the related code:

```ts
import { DestroyRef, inject } from '@angular/core';

export class Clock {
  readonly now = signal(new Date());

  constructor() {
    const id = setInterval(() => this.now.set(new Date()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(id));
  }
}
```

It also works in a **service** or a **utility function** called from an injection context. That's what `takeUntilDestroyed()` and `toSignal()` use internally.

### Rendering: afterNextRender / afterRenderEffect

For code that needs the **real DOM** (measuring an element, initializing a chart library):

```ts
constructor() {
  afterNextRender(() => {
    this.chart = new ChartLib(this.canvas().nativeElement);   // runs once, after the first render
  });
}
```

These functions only run **in the browser**, never during server-side rendering (SSR).

=== quiz ===

? Why not read an `input()` in the constructor?
- [ ] TypeScript forbids it
- [x] Inputs haven't been received from the parent yet at that point
- [ ] It causes an infinite loop
> The parent sets inputs after the instance is created. For an `input.required`, reading it too early throws.

? What's the benefit of `inject(DestroyRef).onDestroy(...)` over `ngOnDestroy`?
- [ ] It runs earlier
- [x] Cleanup is declared right next to the resource, and it works outside components too
- [ ] It prevents the component from being destroyed
> Creation and cleanup stay together, and the logic becomes reusable in functions.

? A `setInterval` started in a component without cleanup…
- [ ] … stops by itself on destroy
- [x] … keeps running after destruction (memory leak)
- [ ] … throws an error on destroy
> The browser doesn't know about components: an uncleaned timer runs forever.

=== exercise: Clean stopwatch ===

1. Write a **reusable function** `useInterval(ms, callback)` that starts a `setInterval` and stops it automatically through `DestroyRef` (it's called from an injection context). It returns a `stop()` function to stop it manually.
2. `Stopwatch`:
   - `elapsed` signal (0), incremented by 1 every **20 ms** via `useInterval`
   - `label` input (string, required)
   - a `startedLabel` property, filled in **`ngOnInit`** with `` `Start: ${label}` `` (the constructor wouldn't see the input)
   - displays an `<h3>` with `startedLabel` and a `<span class="elapsed">`
   - a `.stop` button that stops the counter

The tests check that the timer really stops when the component is destroyed.

=== starter ===

```ts
import { Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';

export function useInterval(ms: number, callback: () => void): () => void {
  setInterval(callback, ms);
  return () => {};
}

@Component({
  selector: 'app-stopwatch',
  template: `
    <h3></h3>
    <span class="elapsed">0</span>
    <button class="stop">Stop</button>
  `,
})
export class Stopwatch {
}
```

=== solution ===

```ts
import { Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';

export function useInterval(ms: number, callback: () => void): () => void {
  const id = setInterval(callback, ms);
  const stop = () => clearInterval(id);
  inject(DestroyRef).onDestroy(stop);
  return stop;
}

@Component({
  selector: 'app-stopwatch',
  template: `
    <h3>{{ startedLabel }}</h3>
    <span class="elapsed">{{ elapsed() }}</span>
    <button class="stop" (click)="stop()">Stop</button>
  `,
})
export class Stopwatch implements OnInit {
  readonly label = input.required<string>();
  readonly elapsed = signal(0);
  startedLabel = '';

  readonly stop = useInterval(20, () => this.elapsed.update((n) => n + 1));

  ngOnInit() {
    this.startedLabel = `Start: ${this.label()}`;
  }
}
```

=== tests ===

```js
async ({ test, expect, mount, mod, sleep }) => {
  test('ngOnInit builds the label from the input', async () => {
    const h = await mount(mod.Stopwatch, { inputs: { label: 'Race' } });
    expect(h.text('h3')).toBe('Start: Race');
  });
  test('The counter runs', async () => {
    const h = await mount(mod.Stopwatch, { inputs: { label: 'x' } });
    await sleep(130);
    await h.stable();
    expect(h.instance.elapsed()).toBeGreaterThan(2);
    expect(Number(h.text('.elapsed'))).toBeGreaterThan(2);
  });
  test('Stop stops the counter', async () => {
    const h = await mount(mod.Stopwatch, { inputs: { label: 'x' } });
    await sleep(60);
    await h.click('.stop');
    const v = h.instance.elapsed();
    await sleep(100);
    expect(h.instance.elapsed()).toBe(v);
  });
  test('Destroying the component stops the timer (DestroyRef)', async () => {
    const h = await mount(mod.Stopwatch, { inputs: { label: 'x' } });
    await sleep(60);
    h.destroy();
    const v = h.instance.elapsed();
    await sleep(100);
    expect(h.instance.elapsed()).toBe(v);
  });
  test('useInterval requires an injection context (uses inject)', () => {
    let threw = false;
    try {
      const stop = mod.useInterval(1000, () => {});
      stop();
    } catch {
      threw = true;
    }
    expect(threw).toBe(true);
  });
}
```

=== preview: Stopwatch {"label":"Demo"} ===

=== hints ===
- `const id = setInterval(callback, ms); inject(DestroyRef).onDestroy(() => clearInterval(id));`
- Initialize the field directly: `readonly stop = useInterval(20, () => …)`. Field initializers are an injection context.
- `implements OnInit` and `ngOnInit() { this.startedLabel = … }`.
