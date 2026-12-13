# Two-way binding: model()

Some components modify a value **and** must send it back to the parent: a switch, a custom input field, a picker… You could combine an `input` `value` and an `output` `valueChange`. Angular does it for you with `model()`.

```ts
import { Component, model } from '@angular/core';

@Component({
  selector: 'app-toggle',
  template: `
    <button [class.on]="checked()" (click)="checked.set(!checked())">
      {{ checked() ? 'ON' : 'OFF' }}
    </button>
  `,
})
export class Toggle {
  readonly checked = model(false);     // ModelSignal<boolean>: readable AND writable
}
```

On the parent side, the **"banana in a box"** syntax `[( )]` connects both directions:

```ts
@Component({
  imports: [Toggle],
  template: `
    <app-toggle [(checked)]="notifications" />
    <p>Notifications: {{ notifications() }}</p>
  `,
})
export class SettingsPage {
  readonly notifications = signal(true);
}
```

### What happens

`[(checked)]="notifications"` is a shortcut for:

```html
<app-toggle [checked]="notifications()" (checkedChange)="notifications.set($event)" />
```

- `model()` automatically creates an **input** `checked` and an **output** `checkedChange`.
- When the child calls `checked.set(...)`, the local value changes **and** the event is emitted to the parent.
- If you pass a **signal** to `[( )]`, Angular updates it directly. Note that you write `notifications`, without parentheses.

### input or model?

- `input()`: the child displays data it doesn't modify. The most common case.
- `model()`: the child **edits** the value (custom form controls, active tab, open/closed panel…).

=== quiz ===

? What is `<app-x [(value)]="v" />` equivalent to when `v` is a signal?
- [ ] `<app-x [value]="v" />` only
- [x] `<app-x [value]="v()" (valueChange)="v.set($event)" />`
- [ ] `<app-x (value)="v.set($event)" />`
> Two-way binding combines a property binding and an event binding named `<name>Change`.

? `readonly open = model(false)` creates on the component side…
- [ ] Only an `open` input
- [x] An `open` input and an `openChange` output
- [ ] Only an `open` output
> This input + `xxxChange` output pair is what makes the `[(open)]` syntax possible.

? In which case is `model()` a better fit than `input()`?
- [ ] A component that displays a user's name
- [x] A tabs component that changes the active tab and must tell the parent
- [ ] A component that receives a list of products to display
> `model()` fits when the child modifies the value and the parent must stay in sync.

=== exercise: Quantity stepper ===

1. Create `QuantityInput`:
   - `value`: a `model` (number, `1` by default)
   - inputs `min` (`1` by default) and `max` (`10` by default)
   - `.minus` and `.plus` buttons that decrement or increment `value`, **without going past** `min` / `max`
   - `.minus` is disabled at the minimum, `.plus` at the maximum
   - `<span class="value">` displays the value
2. `ProductLine` (parent):
   - `qty` signal (value `2`) and unit price `price = 15`
   - displays `<app-quantity-input [(value)]="qty" [max]="5" />`
   - displays `<p class="total">Total: $30</p>`, updated according to `qty`

=== starter ===

```ts
import { Component, input, model, signal, computed } from '@angular/core';

@Component({
  selector: 'app-quantity-input',
  template: `
    <button class="minus">−</button>
    <span class="value">?</span>
    <button class="plus">+</button>
  `,
})
export class QuantityInput {
}

@Component({
  selector: 'app-product-line',
  template: `<p class="total">Total: $?</p>`,
})
export class ProductLine {
  readonly price = 15;
}
```

=== solution ===

```ts
import { Component, input, model, signal, computed } from '@angular/core';

@Component({
  selector: 'app-quantity-input',
  template: `
    <button class="minus" [disabled]="value() <= min()" (click)="change(-1)">−</button>
    <span class="value">{{ value() }}</span>
    <button class="plus" [disabled]="value() >= max()" (click)="change(1)">+</button>
  `,
})
export class QuantityInput {
  readonly value = model(1);
  readonly min = input(1);
  readonly max = input(10);

  change(delta: number) {
    this.value.update((v) => Math.min(this.max(), Math.max(this.min(), v + delta)));
  }
}

@Component({
  selector: 'app-product-line',
  imports: [QuantityInput],
  template: `
    <app-quantity-input [(value)]="qty" [max]="5" />
    <p class="total">Total: \${{ total() }}</p>
  `,
})
export class ProductLine {
  readonly price = 15;
  readonly qty = signal(2);
  readonly total = computed(() => this.qty() * this.price);
}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  test('QuantityInput shows 1 by default', async () => {
    const h = await mount(mod.QuantityInput);
    expect(h.text('.value')).toBe('1');
  });
  test('+ and − change the value', async () => {
    const h = await mount(mod.QuantityInput, { inputs: { value: 3 } });
    await h.click('.plus');
    expect(h.text('.value')).toBe('4');
    await h.click('.minus');
    await h.click('.minus');
    expect(h.text('.value')).toBe('2');
  });
  test('Bounds are respected and buttons disabled', async () => {
    const h = await mount(mod.QuantityInput, { inputs: { value: 2, min: 2, max: 3 } });
    expect(h.q('.minus').disabled).toBe(true);
    await h.click('.plus');
    expect(h.text('.value')).toBe('3');
    expect(h.q('.plus').disabled).toBe(true);
    h.instance.change?.(5);
    await h.stable();
    expect(h.text('.value')).toBe('3');
  });
  test('value is a model (emits valueChange)', async () => {
    const h = await mount(mod.QuantityInput);
    const emitted = [];
    h.instance.value.subscribe((v) => emitted.push(v));
    await h.click('.plus');
    expect(emitted).toEqual([2]);
  });
  test('ProductLine: two-way binding with the parent', async () => {
    const h = await mount(mod.ProductLine);
    expect(h.text('.value')).toBe('2');
    expect(h.text('.total')).toBe('Total: $30');
    await h.click('.plus');
    expect(h.instance.qty()).toBe(3);
    expect(h.text('.total')).toBe('Total: $45');
  });
  test('ProductLine caps at 5', async () => {
    const h = await mount(mod.ProductLine);
    for (let i = 0; i < 5; i++) await h.click('.plus');
    expect(h.instance.qty()).toBe(5);
    expect(h.q('.plus').disabled).toBe(true);
  });
}
```

=== preview: ProductLine ===

=== hints ===
- `readonly value = model(1);`: you modify it with `this.value.update(...)`.
- Clamp: `Math.min(this.max(), Math.max(this.min(), v + delta))`.
- On the parent side: `[(value)]="qty"`, without parentheses after `qty`.
- In a template literal, `\${{ total() }}` prints a `$` before the interpolation.
