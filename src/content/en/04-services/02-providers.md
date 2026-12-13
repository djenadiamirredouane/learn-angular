# Providers and InjectionToken

`providedIn: 'root'` covers most cases. But Angular's DI can do more: provide a **configuration value**, **swap** an implementation, or create an instance **per component**.

### InjectionToken: injecting something other than a class

A TypeScript interface doesn't exist at runtime, so it can't be used as an injection key. You create a **token**:

```ts
import { InjectionToken, inject } from '@angular/core';

export interface AppConfig { apiUrl: string; pageSize: number }

export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG');

// Provided at startup (app.config.ts)
providers: [{ provide: APP_CONFIG, useValue: { apiUrl: '/api', pageSize: 20 } }]

// Used anywhere
const config = inject(APP_CONFIG);
```

A token can also have a **default value**:

```ts
export const PAGE_SIZE = new InjectionToken<number>('PAGE_SIZE', { factory: () => 10 });
```

### Provider recipes

```ts
{ provide: Logger, useClass: ConsoleLogger }           // another class
{ provide: APP_CONFIG, useValue: { … } }               // a value
{ provide: Storage, useFactory: () => window.localStorage }   // a function (may call inject())
{ provide: OldLogger, useExisting: Logger }            // an alias to another provider
```

`useClass` is very handy for tests or environments: you swap `PaymentService` for `FakePaymentService` without touching the components' code.

### Component-level providers

```ts
@Component({
  selector: 'app-editor',
  providers: [EditorState],        // ← one instance PER <app-editor>
  template: `…`,
})
export class Editor {
  private readonly state = inject(EditorState);
}
```

Each `<app-editor>` gets **its own** `EditorState` instance, shared with its children and destroyed with it. It's a hierarchy: Angular looks for the closest provider by walking up the component tree, all the way to the root.

```
root injector        → CartService (singleton)
 └─ <app-editor>     → EditorState #1
     └─ <app-toolbar>  inject(EditorState) → #1
 └─ <app-editor>     → EditorState #2
```

=== quiz ===

? Why do you need an `InjectionToken` to inject an `AppConfig` configuration (an interface)?
- [ ] Because interfaces are too heavy
- [x] Because interfaces disappear at compile time and can't be used as a key at runtime
- [ ] Because you can only inject services
> You need a key that exists at runtime: a class or an `InjectionToken`.

? Two `<app-editor>` declare `providers: [EditorState]`. How many `EditorState` instances exist?
- [ ] 1
- [x] 2, one per component
- [ ] 0, it needs `providedIn: 'root'`
> A component provider creates one instance per instance of that component.

? Which recipe replaces a class with another implementation?
- [ ] `useValue`
- [x] `useClass`
- [ ] `useExisting`
- [ ] `useToken`
> `{ provide: Logger, useClass: ConsoleLogger }`: whoever injects `Logger` gets a `ConsoleLogger`.

? A child component injects `EditorState`, provided both by its parent `<app-editor>` and in `root`. Which one does it get?
- [x] The parent `<app-editor>`'s, the closest one
- [ ] The `root` one
- [ ] An error: ambiguous provider
> Resolution walks up the tree and stops at the first injector that provides the token.

=== exercise: Independent, configured counters ===

1. Create an `InjectionToken<number>` named `STEP` with a **default value** of `1` (`factory`).
2. Create a `CounterState` service (**without** `providedIn`) with a `value` signal (0) and an `increment()` method that adds `inject(STEP)` to the value.
3. `Counter` must have **its own** `CounterState` instance (component provider). It displays `<span class="value">` and an `.inc` button.
4. `Board` displays:
   - two **independent** `<app-counter>`s inside `<div class="default">`
   - a third one inside a `FastZone` component, which provides `STEP` with the value `10` and displays `<app-counter />` in `<div class="fast">`

=== starter ===

```ts
import { Component, Injectable, InjectionToken, inject, signal } from '@angular/core';

export class CounterState {
}

@Component({
  selector: 'app-counter',
  template: `<span class="value">0</span> <button class="inc">+</button>`,
})
export class Counter {}

@Component({
  selector: 'app-fast-zone',
  template: ``,
})
export class FastZone {}

@Component({
  selector: 'app-board',
  template: ``,
})
export class Board {}
```

=== solution ===

```ts
import { Component, Injectable, InjectionToken, inject, signal } from '@angular/core';

export const STEP = new InjectionToken<number>('STEP', { factory: () => 1 });

@Injectable()
export class CounterState {
  private readonly step = inject(STEP);
  readonly value = signal(0);

  increment() {
    this.value.update((v) => v + this.step);
  }
}

@Component({
  selector: 'app-counter',
  providers: [CounterState],
  template: `<span class="value">{{ state.value() }}</span> <button class="inc" (click)="state.increment()">+</button>`,
})
export class Counter {
  protected readonly state = inject(CounterState);
}

@Component({
  selector: 'app-fast-zone',
  imports: [Counter],
  providers: [{ provide: STEP, useValue: 10 }],
  template: `<div class="fast"><app-counter /></div>`,
})
export class FastZone {}

@Component({
  selector: 'app-board',
  imports: [Counter, FastZone],
  template: `
    <div class="default"><app-counter /><app-counter /></div>
    <app-fast-zone />
  `,
})
export class Board {}
```

=== tests ===

```js
async ({ test, expect, mount, mod, lib }) => {
  test('STEP is an InjectionToken defaulting to 1', async () => {
    expect(mod.STEP).toBeInstanceOf(lib.core.InjectionToken);
    const h = await mount(mod.Counter);
    expect(h.get(mod.STEP)).toBe(1);
  });
  test('Counter has its own CounterState instance', async () => {
    const h = await mount(mod.Counter);
    const state = h.get(mod.CounterState);
    expect(state).toBeInstanceOf(mod.CounterState);
    await h.click('.inc');
    expect(state.value()).toBe(1);
    expect(h.text('.value')).toBe('1');
  });
  test('The two Board counters are independent', async () => {
    const h = await mount(mod.Board);
    const [first] = h.qa('.default app-counter');
    first.querySelector('.inc').click();
    first.querySelector('.inc').click();
    await h.stable();
    expect(h.texts('.default .value')).toEqual(['2', '0']);
  });
  test('Inside FastZone, the step is 10', async () => {
    const h = await mount(mod.Board);
    h.q('.fast .inc').click();
    await h.stable();
    h.q('.fast .inc').click();
    await h.stable();
    expect(h.text('.fast .value')).toBe('20');
    expect(h.texts('.default .value')).toEqual(['0', '0']);
  });
  test('CounterState is not a root singleton', async () => {
    const h = await mount(mod.Board);
    let threw = false;
    try {
      h.app.injector.get(mod.CounterState);
    } catch {
      threw = true;
    }
    expect(threw).toBe(true);
  });
}
```

=== preview: Board ===

=== hints ===
- `new InjectionToken<number>('STEP', { factory: () => 1 })`
- `@Injectable()` without `providedIn`, then `providers: [CounterState]` in `Counter`.
- In `FastZone`: `providers: [{ provide: STEP, useValue: 10 }]`.
