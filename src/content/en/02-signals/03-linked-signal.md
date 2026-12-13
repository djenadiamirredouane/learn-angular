# linkedSignal(): state that resets

A common case: a list of options and a **selection**. The user can change the selection (it's writable state), but when the list changes, the selection must go back to a default (it also depends on the list).

- `computed` doesn't fit: you can't `set` it.
- `signal` + an `effect` to reset it works, but that's the anti-pattern from the previous section.

`linkedSignal` covers this case: a **writable** signal that is **recomputed** when its source changes.

```ts
import { signal, linkedSignal } from '@angular/core';

const shippingOptions = signal(['Standard', 'Express']);

// short form: recomputed from the function when a dependency changes
const selected = linkedSignal(() => shippingOptions()[0]);

selected();               // 'Standard'
selected.set('Express');  // the user picks → 'Express'
shippingOptions.set(['Pickup', 'Delivery']);
selected();               // 'Pickup': reset because the source changed
```

### Long form: keep the selection when possible

The `{ source, computation }` form gives access to the **previous value**, so you can decide smartly:

```ts
const selected = linkedSignal<string[], string>({
  source: shippingOptions,
  computation: (options, previous) =>
    previous && options.includes(previous.value) ? previous.value : options[0],
});
```

`previous` contains `{ source, value }`: the old source and the old value of the linkedSignal. Here, if the chosen option still exists in the new list, we keep it.

### Primitives recap

| Need | Tool |
|---|---|
| independent writable state | `signal` |
| derived value, read-only | `computed` |
| writable state **and** derived from a source | `linkedSignal` |
| action towards the outside world | `effect` |

=== quiz ===

? What's the main difference between `computed` and `linkedSignal`?
- [ ] `linkedSignal` is faster
- [x] `linkedSignal` is writable with `set`/`update`, `computed` is read-only
- [ ] `computed` can only depend on a single signal
> Both are recomputed when their dependencies change, but only `linkedSignal` accepts manual writes.

? `sel = linkedSignal(() => opts()[0])`. You call `sel.set('B')`, then `opts.set([...])` with a new list. What is `sel()`?
- [ ] `'B'`, the manual value wins forever
- [x] The first item of the new list
- [ ] `undefined`
> A change of the source re-runs the computation and overrides the manually set value.

? In the `{ source, computation }` form, what does the 2nd parameter of `computation` contain?
- [ ] The new value of the source
- [x] The previous `{ source, value }`, or `undefined` on the first computation
- [ ] The signal itself
> It lets you keep a selection that's still valid after the source changes.

=== exercise: Size picker ===

A product page offers several **models** (`products`), each with its own available sizes.

1. `selectedProduct`: a signal holding the id of the chosen product (`'tee'` at start).
2. `sizes`: a `computed` returning the sizes of the selected product.
3. `size`: a **`linkedSignal`** that depends on `sizes`. When the list of sizes changes, it **keeps the current size if it still exists**, otherwise it takes the first one.
4. Template:
   - one `.product-<id>` button per product (`.product-tee`, `.product-hoodie`, `.product-socks`) that selects that product
   - one `.size` button per available size, which selects the size on click and has the class `selected` if it's the chosen size
   - `<p class="choice">Selected size: M</p>`

=== starter ===

```ts
import { Component, signal, computed, linkedSignal } from '@angular/core';

type Product = { id: string; name: string; sizes: string[] };

@Component({
  selector: 'app-size-picker',
  template: `
    <div>
      @for (p of products; track p.id) {
        <button [class]="'product-' + p.id">{{ p.name }}</button>
      }
    </div>
    <div>
      <!-- sizes -->
    </div>
    <p class="choice">Selected size: ?</p>
  `,
  styles: `.size.selected { background: #222; color: white; }`,
})
export class SizePicker {
  readonly products: Product[] = [
    { id: 'tee', name: 'T-shirt', sizes: ['S', 'M', 'L', 'XL'] },
    { id: 'hoodie', name: 'Hoodie', sizes: ['M', 'L'] },
    { id: 'socks', name: 'Socks', sizes: ['36-40', '41-45'] },
  ];
}
```

=== solution ===

```ts
import { Component, signal, computed, linkedSignal } from '@angular/core';

type Product = { id: string; name: string; sizes: string[] };

@Component({
  selector: 'app-size-picker',
  template: `
    <div>
      @for (p of products; track p.id) {
        <button [class]="'product-' + p.id" (click)="selectedProduct.set(p.id)">{{ p.name }}</button>
      }
    </div>
    <div>
      @for (s of sizes(); track s) {
        <button class="size" [class.selected]="s === size()" (click)="size.set(s)">{{ s }}</button>
      }
    </div>
    <p class="choice">Selected size: {{ size() }}</p>
  `,
  styles: `.size.selected { background: #222; color: white; }`,
})
export class SizePicker {
  readonly products: Product[] = [
    { id: 'tee', name: 'T-shirt', sizes: ['S', 'M', 'L', 'XL'] },
    { id: 'hoodie', name: 'Hoodie', sizes: ['M', 'L'] },
    { id: 'socks', name: 'Socks', sizes: ['36-40', '41-45'] },
  ];

  readonly selectedProduct = signal('tee');
  readonly sizes = computed(
    () => this.products.find((p) => p.id === this.selectedProduct())?.sizes ?? [],
  );
  readonly size = linkedSignal<string[], string>({
    source: this.sizes,
    computation: (sizes, previous) =>
      previous && sizes.includes(previous.value) ? previous.value : sizes[0],
  });
}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  test('Shows the T-shirt sizes, S selected', async () => {
    const h = await mount(mod.SizePicker);
    expect(h.texts('.size')).toEqual(['S', 'M', 'L', 'XL']);
    expect(h.text('.choice')).toBe('Selected size: S');
  });
  test('Clicking a size selects it (selected class)', async () => {
    const h = await mount(mod.SizePicker);
    await h.click('.size:nth-of-type(3)');
    expect(h.text('.choice')).toBe('Selected size: L');
    expect(h.texts('.size.selected')).toEqual(['L']);
  });
  test('The size is kept if it exists in the new product', async () => {
    const h = await mount(mod.SizePicker);
    await h.click('.size:nth-of-type(3)'); // L
    await h.click('.product-hoodie');
    expect(h.texts('.size')).toEqual(['M', 'L']);
    expect(h.text('.choice')).toBe('Selected size: L');
  });
  test('Otherwise the first size is taken', async () => {
    const h = await mount(mod.SizePicker);
    await h.click('.size:nth-of-type(4)'); // XL
    await h.click('.product-hoodie');
    expect(h.text('.choice')).toBe('Selected size: M');
    await h.click('.product-socks');
    expect(h.text('.choice')).toBe('Selected size: 36-40');
  });
  test('size is writable (linkedSignal) and sizes read-only (computed)', async () => {
    const h = await mount(mod.SizePicker);
    expect(typeof h.instance.size.set).toBe('function');
    expect(h.instance.sizes.set).toBe(undefined);
  });
}
```

=== preview: SizePicker ===

=== hints ===
- `sizes = computed(() => this.products.find(p => p.id === this.selectedProduct())?.sizes ?? [])`
- `linkedSignal<string[], string>({ source: this.sizes, computation: (sizes, previous) => … })`
- On the first computation, `previous` is `undefined`.
