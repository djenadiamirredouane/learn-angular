# signal() and computed()

A **signal** is a box that holds a value and **notifies Angular when it changes**. Angular then knows exactly which parts of the screen to update. It's the heart of modern Angular reactivity.

```ts
import { signal, computed } from '@angular/core';

const count = signal(0);      // WritableSignal<number>

count();                       // read: you CALL the signal → 0
count.set(5);                  // replace the value
count.update((c) => c + 1);    // compute from the previous value → 6
```

### computed: derived values

```ts
const price = signal(20);
const qty = signal(3);
const total = computed(() => price() * qty());   // read-only Signal<number>

total();        // 60
qty.set(4);
total();        // 80, recomputed automatically
```

A `computed`:
- **automatically tracks** the signals read during its computation (here `price` and `qty`);
- is **lazy and memoized**: it only recomputes if a dependency changed *and* someone reads it;
- is **read-only**: no `set` allowed.

### In a component

```ts
@Component({
  template: `
    <p>{{ count() }} × 2 = {{ double() }}</p>
    <button (click)="increment()">+1</button>
  `,
})
export class Counter {
  protected readonly count = signal(0);
  protected readonly double = computed(() => this.count() * 2);

  increment() {
    this.count.update((c) => c + 1);
  }
}
```

In the template too, you **call** the signal: `count()`.

### Objects and arrays: stay immutable

A signal compares the old and new value with `Object.is`. If you modify an array **in place** (`push`), the reference doesn't change and nothing updates. Always create a new value:

```ts
items = signal<string[]>([]);

add(item: string) {
  this.items.update((list) => [...list, item]);          // ✅ new array
}
rename(id: number, name: string) {
  this.users.update((list) => list.map((u) => (u.id === id ? { ...u, name } : u)));
}
```

> 💡 Mark your signals `readonly`: you never reassign the signal itself, only its value through `set`/`update`.

=== quiz ===

? How do you read the value of a `count` signal in a template?
- [ ] `{{ count }}`
- [x] `{{ count() }}`
- [ ] `{{ count.value }}`
- [ ] `{{ count.get() }}`
> A signal is a function (a "getter"): you call it to read its value, in the class and in the template.

? `items = signal([1, 2])`, then `items().push(3)`. What happens?
- [ ] The view shows 1, 2, 3
- [x] The array is modified but Angular isn't notified: the view doesn't update
- [ ] An error is thrown because the signal is read-only
> The array reference stays the same. You need a new array: `items.update(l => [...l, 3])`.

? When does a `computed` run its computation?
- [ ] On every change detection cycle
- [ ] Every 16 ms
- [x] When it's read and one of its dependencies changed since the last computation
- [ ] Immediately on every `set` of a dependency
> A `computed` is lazy and memoized: as long as its dependencies don't change, it returns the cached value.

? Which method should you use to increment a signal based on its current value?
- [ ] `count.set(count + 1)`
- [x] `count.update(c => c + 1)`
- [ ] `count.mutate(c => c++)`
- [ ] `count(count() + 1)`
> `update` receives the old value and returns the new one. `count.set(count() + 1)` also works, but `update` is clearer.

=== exercise: Shopping cart ===

Build a small cart with signals.

1. `items` is a signal holding an array of `{ name: string; price: number; qty: number }` (empty at start).
2. `add(name, price)`: if the item already exists (same `name`), its quantity increases by 1. Otherwise it's added with `qty: 1`. **No mutation**: produce a new array.
3. `remove(name)`: removes the item.
4. `count`: a `computed` with the total number of items (sum of `qty`).
5. `total`: a `computed` with the total price (sum of `price × qty`).
6. The template displays `<p class="summary">3 items – $12</p>` (with the right values) and one `<li>` per item: `Apple × 2`.

The catalog buttons are already wired to `add()`.

=== starter ===

```ts
import { Component, signal, computed } from '@angular/core';

type Line = { name: string; price: number; qty: number };

@Component({
  selector: 'app-cart',
  template: `
    <button class="add-apple" (click)="add('Apple', 2)">+ Apple ($2)</button>
    <button class="add-bread" (click)="add('Bread', 3)">+ Bread ($3)</button>

    <p class="summary">? items – $?</p>
    <ul>
      <!-- one <li> per item -->
    </ul>
  `,
})
export class Cart {
  readonly items = signal<Line[]>([]);

  add(name: string, price: number) {
  }

  remove(name: string) {
  }
}
```

=== solution ===

```ts
import { Component, signal, computed } from '@angular/core';

type Line = { name: string; price: number; qty: number };

@Component({
  selector: 'app-cart',
  template: `
    <button class="add-apple" (click)="add('Apple', 2)">+ Apple ($2)</button>
    <button class="add-bread" (click)="add('Bread', 3)">+ Bread ($3)</button>

    <p class="summary">{{ count() }} items – \${{ total() }}</p>
    <ul>
      @for (line of items(); track line.name) {
        <li>{{ line.name }} × {{ line.qty }} <button (click)="remove(line.name)">✕</button></li>
      }
    </ul>
  `,
})
export class Cart {
  readonly items = signal<Line[]>([]);
  readonly count = computed(() => this.items().reduce((n, l) => n + l.qty, 0));
  readonly total = computed(() => this.items().reduce((sum, l) => sum + l.price * l.qty, 0));

  add(name: string, price: number) {
    this.items.update((list) =>
      list.some((l) => l.name === name)
        ? list.map((l) => (l.name === name ? { ...l, qty: l.qty + 1 } : l))
        : [...list, { name, price, qty: 1 }],
    );
  }

  remove(name: string) {
    this.items.update((list) => list.filter((l) => l.name !== name));
  }
}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  test('add() adds an item with qty 1', async () => {
    const h = await mount(mod.Cart);
    h.instance.add('Apple', 2);
    expect(h.instance.items()).toEqual([{ name: 'Apple', price: 2, qty: 1 }]);
  });
  test('add() increments the quantity of an existing item', async () => {
    const h = await mount(mod.Cart);
    h.instance.add('Apple', 2);
    h.instance.add('Apple', 2);
    expect(h.instance.items()).toEqual([{ name: 'Apple', price: 2, qty: 2 }]);
  });
  test('add() does not mutate the array (new reference)', async () => {
    const h = await mount(mod.Cart);
    h.instance.add('Apple', 2);
    const before = h.instance.items();
    h.instance.add('Apple', 2);
    expect(h.instance.items() !== before).toBe(true);
    expect(before[0].qty).toBe(1);
  });
  test('count and total are correct computeds', async () => {
    const h = await mount(mod.Cart);
    expect(typeof h.instance.count).toBe('function');
    h.instance.add('Apple', 2);
    h.instance.add('Apple', 2);
    h.instance.add('Bread', 3);
    expect(h.instance.count()).toBe(3);
    expect(h.instance.total()).toBe(7);
  });
  test('remove() removes the item', async () => {
    const h = await mount(mod.Cart);
    h.instance.add('Apple', 2);
    h.instance.add('Bread', 3);
    h.instance.remove('Apple');
    expect(h.instance.items().map((l) => l.name)).toEqual(['Bread']);
  });
  test('The template updates on click', async () => {
    const h = await mount(mod.Cart);
    await h.click('.add-apple');
    await h.click('.add-apple');
    await h.click('.add-bread');
    expect(h.text('.summary')).toBe('3 items – $7');
    expect(h.texts('li').map((t) => t.replace('✕', '').trim())).toEqual(['Apple × 2', 'Bread × 1']);
  });
}
```

=== preview: Cart ===

=== hints ===
- `list.some(l => l.name === name)` tells you whether the item already exists.
- To change one element without mutating: `list.map(l => l.name === name ? { ...l, qty: l.qty + 1 } : l)`.
- `reduce((sum, l) => sum + l.price * l.qty, 0)` for the total.
- Inside a template literal, write `\${{ total() }}` so the `$` isn't read as `${…}`.
