# Observables and RxJS operators

A signal represents a **value that changes**. An **Observable** represents a **stream of events over time**: keystrokes, HTTP responses, WebSocket messages, a timer. Angular uses RxJS for `HttpClient`, the router and forms (`valueChanges`).

```ts
import { Observable, of, from, interval } from 'rxjs';

const a$ = of(1, 2, 3);                  // emits 1, 2, 3 then completes
const b$ = from([10, 20]);               // from an array (or a Promise)
const c$ = interval(1000);               // 0, 1, 2… every second, forever

const sub = a$.subscribe({
  next: (v) => console.log(v),
  error: (e) => console.error(e),
  complete: () => console.log('done'),
});
sub.unsubscribe();                        // stop listening
```

An Observable is **lazy**: nothing happens until someone calls `subscribe`. By convention, its name ends with `$`.

### Operators: `pipe()`

You transform a stream by chaining **operators** in `pipe`:

```ts
import { map, filter, take, scan, distinctUntilChanged } from 'rxjs';

of(1, 2, 3, 4, 5).pipe(
  filter((n) => n % 2 === 1),      // 1, 3, 5
  map((n) => n * 10),              // 10, 30, 50
  scan((acc, n) => acc + n, 0),    // running total: 10, 40, 90
  take(2),                         // 10, 40 then complete
);
```

| Operator | Role |
|---|---|
| `map`, `filter` | like on arrays, but over time |
| `scan` | accumulator (a `reduce` that emits at each step) |
| `take(n)`, `first()` | keep only the first n values |
| `distinctUntilChanged()` | ignore consecutive repeats |
| `debounceTime(ms)` | wait for a pause (keystrokes) |
| `switchMap` | switch to another Observable, **cancelling** the previous one |
| `catchError` | intercept an error and return a fallback stream |

### Creating your own Observable

```ts
const clock$ = new Observable<number>((subscriber) => {
  const id = setInterval(() => subscriber.next(Date.now()), 1000);
  return () => clearInterval(id);      // cleanup on unsubscribe
});
```

### The trap: subscription leaks

A `subscribe` to an infinite stream (`interval`, `valueChanges`…) inside a component must be stopped when the component is destroyed. The simplest way:

```ts
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

constructor() {
  interval(1000).pipe(takeUntilDestroyed()).subscribe(…);
}
```

Even better: convert to a signal with `toSignal`, which handles it for you. You'll see it two sections from now.

=== quiz ===

? What happens if you create `http.get('/api')` without ever calling `subscribe`?
- [ ] The request is sent anyway
- [x] Nothing, the Observable is lazy: no request is sent
- [ ] An error is thrown
> "Cold" Observables only start on subscription.

? What does `of(1, 2, 3, 4).pipe(filter(n => n > 1), map(n => n * 2))` produce?
- [ ] 2, 4, 6, 8
- [x] 4, 6, 8
- [ ] 2, 3, 4
> `filter` lets 2, 3, 4 through; `map` doubles them.

? Which operator emits the running total at each new value?
- [ ] `reduce`
- [x] `scan`
- [ ] `map`
- [ ] `merge`
> `reduce` only emits at the end (so never for an infinite stream). `scan` emits at every step.

? Why must you unsubscribe from an `interval` in a component?
- [ ] It's not necessary, Angular always does it
- [x] Otherwise the stream keeps running after the component is destroyed (memory leak)
- [ ] Because `interval` throws on destroy
> `takeUntilDestroyed()` or `toSignal` solve the problem.

=== exercise: Data pipeline ===

Write functions that **return Observables** (no component here, the tests subscribe themselves):

1. `evenSquares(source$)`: keeps even numbers and squares them.
2. `runningTotal(source$)`: emits the running total at each step (`[1, 2, 3]` → `1, 3, 6`).
3. `firstLongWords(words$, n)`: keeps words **longer than 4 letters**, **upper-cased**, only the first `n`, without consecutive repeats.
4. `countdown(from)`: an `Observable<number>` created **by hand** (`new Observable`) that emits `from`, `from - 1`… down to `0` and then **completes**. It emits synchronously, no timer.

=== starter ===

```ts
import { Observable, map, filter, scan, take, distinctUntilChanged } from 'rxjs';

export function evenSquares(source$: Observable<number>): Observable<number> {
  return source$;
}

export function runningTotal(source$: Observable<number>): Observable<number> {
  return source$;
}

export function firstLongWords(words$: Observable<string>, n: number): Observable<string> {
  return words$;
}

export function countdown(from: number): Observable<number> {
  return new Observable<number>((subscriber) => {
  });
}
```

=== solution ===

```ts
import { Observable, map, filter, scan, take, distinctUntilChanged } from 'rxjs';

export function evenSquares(source$: Observable<number>): Observable<number> {
  return source$.pipe(
    filter((n) => n % 2 === 0),
    map((n) => n * n),
  );
}

export function runningTotal(source$: Observable<number>): Observable<number> {
  return source$.pipe(scan((acc, n) => acc + n, 0));
}

export function firstLongWords(words$: Observable<string>, n: number): Observable<string> {
  return words$.pipe(
    filter((w) => w.length > 4),
    map((w) => w.toUpperCase()),
    distinctUntilChanged(),
    take(n),
  );
}

export function countdown(from: number): Observable<number> {
  return new Observable<number>((subscriber) => {
    for (let i = from; i >= 0; i--) subscriber.next(i);
    subscriber.complete();
  });
}
```

=== tests ===

```js
async ({ test, expect, mod, lib }) => {
  const { of, from, toArray, firstValueFrom } = lib.rxjs;
  const all = (obs$) => firstValueFrom(obs$.pipe(toArray()));
  test('evenSquares', async () => {
    expect(await all(mod.evenSquares(of(1, 2, 3, 4, 5, 6)))).toEqual([4, 16, 36]);
  });
  test('runningTotal', async () => {
    expect(await all(mod.runningTotal(of(1, 2, 3, 4)))).toEqual([1, 3, 6, 10]);
  });
  test('firstLongWords: filter, upper case, first n', async () => {
    const words = from(['cat', 'horse', 'mouse', 'rat', 'elephant', 'lion']);
    expect(await all(mod.firstLongWords(words, 2))).toEqual(['HORSE', 'MOUSE']);
  });
  test('firstLongWords: no consecutive repeats', async () => {
    const words = from(['angular', 'Angular', 'signal', 'signal', 'rxjs', 'effect']);
    expect(await all(mod.firstLongWords(words, 10))).toEqual(['ANGULAR', 'SIGNAL', 'EFFECT']);
  });
  test('firstLongWords stops after n (infinite stream)', async () => {
    const { interval, map } = lib.rxjs;
    const infinite = interval(1).pipe(map((i) => 'word' + i + 'x'));
    expect(await all(mod.firstLongWords(infinite, 3))).toEqual(['WORD0X', 'WORD1X', 'WORD2X']);
  });
  test('countdown emits then completes', async () => {
    expect(await all(mod.countdown(3))).toEqual([3, 2, 1, 0]);
    let completed = false;
    mod.countdown(0).subscribe({ complete: () => (completed = true) });
    expect(completed).toBe(true);
  });
}
```

=== hints ===
- `source$.pipe(filter(...), map(...))`: operator order matters.
- `scan((acc, n) => acc + n, 0)`
- In `firstLongWords`, put `take(n)` last, after `distinctUntilChanged()`.
- `subscriber.next(i)` in a loop, then `subscriber.complete()`.
