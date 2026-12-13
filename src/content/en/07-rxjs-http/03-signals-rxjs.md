# Signals ↔ RxJS: toSignal and toObservable

Signals and Observables complement each other:
- **signals**: the displayed **state** (synchronous, always has a current value);
- **RxJS**: **asynchronous events** and orchestrating them over time (debounce, cancellation, retry…).

The `@angular/core/rxjs-interop` package bridges the two.

### toSignal: Observable → signal

```ts
import { toSignal } from '@angular/core/rxjs-interop';

export class UserList {
  private readonly api = inject(UserApi);
  readonly users = toSignal(this.api.list(), { initialValue: [] });   // Signal<User[]>
}
```

```html
@for (u of users(); track u.id) { <li>{{ u.name }}</li> }
```

- `toSignal` **subscribes immediately** and **unsubscribes automatically** when the component is destroyed.
- Without `initialValue`, the type includes `undefined` (no value yet).
- Call it in an injection context (field or constructor).

### toObservable: signal → Observable

Useful to apply time-based operators to state stored in a signal:

```ts
readonly query = signal('');

readonly results = toSignal(
  toObservable(this.query).pipe(
    debounceTime(300),                       // wait 300 ms without typing
    map((q) => q.trim()),
    distinctUntilChanged(),                  // ignore if identical
    switchMap((q) => (q ? this.api.search(q) : of([]))),   // cancels the previous search
  ),
  { initialValue: [] },
);
```

### Why `switchMap`?

The user types "ang", then "angular". Two requests go out. If the response for "ang" arrives **after** the one for "angular", a `mergeMap` would show stale results. `switchMap` **unsubscribes** from the previous request as soon as a new value arrives: only the latest search counts.

| Operator | New value while a request is in flight… |
|---|---|
| `switchMap` | cancels the previous one (search, autocomplete) |
| `concatMap` | waits for the previous one to finish (ordered saves) |
| `mergeMap` | runs in parallel |
| `exhaustMap` | ignores the new one ("Pay" button clicked twice) |

=== quiz ===

? What does `toSignal(obs$)` do when the component is destroyed?
- [ ] Nothing, you have to unsubscribe by hand
- [x] It unsubscribes automatically
- [ ] It throws an error
> `toSignal` is tied to the lifecycle of its injection context.

? A search sends a request on each keystroke. Which operator guarantees only the latest input's results are shown?
- [ ] `mergeMap`
- [x] `switchMap`
- [ ] `concatMap`
- [ ] `map`
> `switchMap` cancels the subscription to the previous request.

? What is the type of `toSignal(this.http.get<User[]>('/u'))` without `initialValue`?
- [ ] `Signal<User[]>`
- [x] `Signal<User[] | undefined>`
- [ ] `Observable<User[]>`
> Before the response there is no value yet: `undefined`.

? A "Pay" button must not trigger two payments on a double-click. Which operator?
- [ ] `switchMap`
- [ ] `mergeMap`
- [x] `exhaustMap`
> `exhaustMap` ignores new clicks while the current payment isn't finished.

=== exercise: Instant search ===

A `CitySearch` service (provided) simulates an API: `search(q)` returns an Observable that answers after **50 ms**.

Create `CityFinder`:

1. A `query` signal (`''`), bound to the `<input class="search">` (`input` event).
2. A `results` signal obtained with `toSignal(toObservable(query).pipe(...), { initialValue: [] })` that:
   - waits for a **200 ms** pause (`debounceTime`)
   - ignores surrounding spaces (`trim`) and consecutive identical values
   - if the query is **shorter than 2 characters**, returns `[]` without calling the API
   - otherwise calls `search(q)`, **cancelling** the previous search
3. Display one `<li>` per result.

The service counts its calls (`calls`), to check you don't call it too often.

=== starter ===

```ts
import { Component, Injectable, inject, signal } from '@angular/core';
import { toSignal, toObservable } from '@angular/core/rxjs-interop';
import { Observable, of, debounceTime, distinctUntilChanged, map, switchMap, delay } from 'rxjs';

/** Simulated API (do not modify) */
@Injectable({ providedIn: 'root' })
export class CitySearch {
  calls: string[] = [];
  private readonly cities = ['Paris', 'Lyon', 'Marseille', 'Lille', 'Limoges', 'Nantes', 'Nancy', 'Nice'];

  search(q: string): Observable<string[]> {
    this.calls.push(q);
    const lower = q.toLowerCase();
    return of(this.cities.filter((c) => c.toLowerCase().startsWith(lower))).pipe(delay(50));
  }
}

@Component({
  selector: 'app-city-finder',
  template: `
    <input class="search" placeholder="City…" />
    <ul></ul>
  `,
})
export class CityFinder {
}
```

=== solution ===

```ts
import { Component, Injectable, inject, signal } from '@angular/core';
import { toSignal, toObservable } from '@angular/core/rxjs-interop';
import { Observable, of, debounceTime, distinctUntilChanged, map, switchMap, delay } from 'rxjs';

/** Simulated API (do not modify) */
@Injectable({ providedIn: 'root' })
export class CitySearch {
  calls: string[] = [];
  private readonly cities = ['Paris', 'Lyon', 'Marseille', 'Lille', 'Limoges', 'Nantes', 'Nancy', 'Nice'];

  search(q: string): Observable<string[]> {
    this.calls.push(q);
    const lower = q.toLowerCase();
    return of(this.cities.filter((c) => c.toLowerCase().startsWith(lower))).pipe(delay(50));
  }
}

@Component({
  selector: 'app-city-finder',
  template: `
    <input class="search" placeholder="City…" [value]="query()" (input)="onInput($event)" />
    <ul>
      @for (city of results(); track city) {
        <li>{{ city }}</li>
      }
    </ul>
  `,
})
export class CityFinder {
  private readonly api = inject(CitySearch);
  readonly query = signal('');

  readonly results = toSignal(
    toObservable(this.query).pipe(
      debounceTime(200),
      map((q) => q.trim()),
      distinctUntilChanged(),
      switchMap((q) => (q.length < 2 ? of([]) : this.api.search(q))),
    ),
    { initialValue: [] as string[] },
  );

  onInput(event: Event) {
    this.query.set((event.target as HTMLInputElement).value);
  }
}
```

=== tests ===

```js
async ({ test, expect, mount, mod, sleep }) => {
  test('Typing updates query', async () => {
    const h = await mount(mod.CityFinder);
    await h.type('.search', 'Li');
    expect(h.instance.query()).toBe('Li');
  });
  test('Shows results after the pause', async () => {
    const h = await mount(mod.CityFinder);
    await h.type('.search', 'li');
    await sleep(350);
    await h.stable();
    expect(h.texts('li')).toEqual(['Lille', 'Limoges']);
  });
  test('Debounce: fast typing = a single call', async () => {
    const h = await mount(mod.CityFinder);
    const api = h.get(mod.CitySearch);
    for (const v of ['n', 'na', 'nan', 'nant']) {
      await h.type('.search', v);
      await sleep(30);
    }
    await sleep(350);
    await h.stable();
    expect(api.calls).toEqual(['nant']);
    expect(h.texts('li')).toEqual(['Nantes']);
  });
  test('Fewer than 2 characters: no call, empty list', async () => {
    const h = await mount(mod.CityFinder);
    const api = h.get(mod.CitySearch);
    await h.type('.search', 'p');
    await sleep(300);
    await h.stable();
    expect(api.calls).toEqual([]);
    expect(h.qa('li')).toHaveLength(0);
  });
  test('trim + distinctUntilChanged: "ly" then " ly " = 1 call', async () => {
    const h = await mount(mod.CityFinder);
    const api = h.get(mod.CitySearch);
    await h.type('.search', 'ly');
    await sleep(300);
    await h.type('.search', ' ly ');
    await sleep(300);
    await h.stable();
    expect(api.calls).toEqual(['ly']);
    expect(h.texts('li')).toEqual(['Lyon']);
  });
  test('switchMap: an old response does not overwrite the new one', async () => {
    const h = await mount(mod.CityFinder);
    await h.type('.search', 'ma');
    await sleep(220); // the "ma" search starts (response in 50 ms)
    await h.type('.search', 'ni');
    await sleep(240);
    await sleep(100);
    await h.stable();
    expect(h.texts('li')).toEqual(['Nice']);
  });
}
```

=== preview: CityFinder ===

=== hints ===
- `toObservable(this.query).pipe(debounceTime(200), map(q => q.trim()), distinctUntilChanged(), switchMap(...))`
- `switchMap(q => q.length < 2 ? of([]) : this.api.search(q))`
- `toSignal(..., { initialValue: [] as string[] })`
