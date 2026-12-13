# Performance: OnPush and @defer

### Change detection and OnPush

Angular needs to know **when** to update the screen. With **signals**, the answer is precise: when a signal read by a template changes, only that component is marked "to check".

The **`OnPush`** strategy tells Angular to re-check a component **only** in these cases:
- an **input** changed reference;
- an **event** happened in its template;
- a **signal** read in its template changed;
- it was explicitly requested (`markForCheck`, or via the `async` pipe).

```ts
@Component({
  selector: 'app-user-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `{{ user().name }}`,
})
export class UserCard {
  readonly user = input.required<User>();
}
```

With signals everywhere and immutable data, `OnPush` costs nothing and avoids useless work. It's the recommended setting for new components. The trap: **mutating an object** received as input (`user.name = 'x'`). The reference doesn't change, so the view doesn't update.

> Since Angular 21, new applications are **zoneless** by default: there's no more `zone.js` triggering a check after every async event. Signals and template events drive rendering. It's also the mode used by the exercises on this platform.

### @defer: load later

`@defer` postpones the **loading and rendering** of part of the template. The code of the components used in the block goes into a **separate JS file**, downloaded only when triggered.

```html
@defer (on viewport) {
  <app-comments [postId]="id()" />          <!-- loaded when the block enters the screen -->
} @placeholder {
  <p>Comments…</p>                           <!-- shown before the trigger -->
} @loading (minimum 300ms) {
  <app-spinner />                            <!-- while downloading -->
} @error {
  <p>Could not load the comments</p>
}
```

Triggers (`on …`):

| Trigger | When |
|---|---|
| `on idle` (default) | browser is idle |
| `on viewport` | the placeholder becomes visible |
| `on interaction` | click or input on the placeholder |
| `on hover` | hover |
| `on timer(2s)` | after a delay |
| `when cond()` | when an expression becomes true |

You can combine `on interaction; prefetch on idle`: the code is **prefetched** while idle, then **rendered** on click.

Typical use cases: heavy charts, rich editors, below-the-fold sections, content behind a tab.

=== quiz ===

? An `OnPush` component receives `user` as input. The parent does `this.user.name = 'Bob'`. What happens?
- [ ] The child's view shows Bob
- [x] The child's view isn't updated, because the `user` reference didn't change
- [ ] An error is thrown
> With `OnPush` you need a new reference: `this.user = { ...this.user, name: 'Bob' }`. Or better, a signal.

? What does the `@placeholder` block of a `@defer` contain?
- [x] The content shown before loading is triggered
- [ ] The content shown while downloading
- [ ] The content shown on error
> While downloading, `@loading` is shown, and `@error` on failure.

? Which `@defer` trigger shows the content when a condition becomes true?
- [ ] `on condition(x)`
- [x] `when x()`
- [ ] `on viewport`
> `when` evaluates an expression, `on` reacts to an event (viewport, interaction, hover, timer, idle).

? What's the main benefit of `@defer`?
- [ ] Making code more readable
- [x] Moving the code of the involved components out of the initial bundle and loading it on demand
- [ ] Replacing route lazy loading
> It complements route lazy loading, but at the level of a piece of template.

=== exercise: Deferred reviews ===

Create `ProductPage`, which displays product reviews (`Reviews`, provided) **only on demand**:

1. `ProductPage` is **`OnPush`**.
2. A `showReviews` signal (`false`) and a `.load` button that sets it to `true`.
3. A `@defer (when showReviews())` block containing `<app-reviews />`, with a `@placeholder`: `<p class="placeholder">Reviews hidden</p>`.
4. A `stock` signal (number, `3` at start), displayed in `<span class="stock">`, and a `.buy` button that decrements it (without going below 0).
5. Understanding bonus: `badStock` is a `{ count: 3 }` object displayed in `<span class="bad">`. The `.bad-buy` button does `this.badStock.count--` from a `setTimeout`, i.e. **outside** a template event. See in the preview that the display doesn't follow: the mutation isn't a signal and happens outside a template event, so nothing notifies Angular. Then click `.buy`: the component is re-checked and the real value appears at once. Nothing to code for this point, a test checks the behavior.

=== starter ===

```ts
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

@Component({
  selector: 'app-reviews',
  template: `<ul class="reviews"><li>★★★★★ Great product</li><li>★★★★☆ Good value for money</li></ul>`,
})
export class Reviews {}

@Component({
  selector: 'app-product-page',
  template: `
    <h2>Headphones</h2>
    <p>Stock: <span class="stock">?</span> <button class="buy">Buy</button></p>
    <p>Stock (mutated): <span class="bad">{{ badStock.count }}</span> <button class="bad-buy" (click)="badBuy()">Buy (badly)</button></p>
    <button class="load">Show reviews</button>
  `,
})
export class ProductPage {
  badStock = { count: 3 };

  badBuy() {
    setTimeout(() => this.badStock.count--);
  }
}
```

=== solution ===

```ts
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

@Component({
  selector: 'app-reviews',
  template: `<ul class="reviews"><li>★★★★★ Great product</li><li>★★★★☆ Good value for money</li></ul>`,
})
export class Reviews {}

@Component({
  selector: 'app-product-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Reviews],
  template: `
    <h2>Headphones</h2>
    <p>Stock: <span class="stock">{{ stock() }}</span> <button class="buy" (click)="buy()">Buy</button></p>
    <p>Stock (mutated): <span class="bad">{{ badStock.count }}</span> <button class="bad-buy" (click)="badBuy()">Buy (badly)</button></p>
    <button class="load" (click)="showReviews.set(true)">Show reviews</button>
    @defer (when showReviews()) {
      <app-reviews />
    } @placeholder {
      <p class="placeholder">Reviews hidden</p>
    }
  `,
})
export class ProductPage {
  readonly showReviews = signal(false);
  readonly stock = signal(3);
  badStock = { count: 3 };

  buy() {
    this.stock.update((s) => Math.max(0, s - 1));
  }

  badBuy() {
    setTimeout(() => this.badStock.count--);
  }
}
```

=== tests ===

```js
async ({ test, expect, mount, mod, lib, sleep }) => {
  test('ProductPage is OnPush', () => {
    expect(mod.ProductPage.ɵcmp.onPush).toBe(true);
  });
  test('Placeholder shown, reviews not loaded at first', async () => {
    const h = await mount(mod.ProductPage);
    expect(h.text('.placeholder')).toBe('Reviews hidden');
    expect(h.q('app-reviews')).toBeNull();
  });
  test('Clicking "Show reviews" displays Reviews', async () => {
    const h = await mount(mod.ProductPage);
    await h.click('.load');
    await sleep(50);
    await h.stable();
    expect(h.q('.reviews')).toBeTruthy();
    expect(h.q('.placeholder')).toBeNull();
  });
  test('The stock (signal) updates and never goes below 0', async () => {
    const h = await mount(mod.ProductPage);
    for (let i = 0; i < 5; i++) await h.click('.buy');
    expect(h.text('.stock')).toBe('0');
  });
  test('A mutation outside signals and events is not displayed', async () => {
    const h = await mount(mod.ProductPage);
    await h.click('.bad-buy');
    await sleep(20);
    await h.stable();
    expect(h.instance.badStock.count).toBe(2);
    expect(h.text('.bad')).toBe('3');
  });
}
```

=== preview: ProductPage ===

=== hints ===
- `changeDetection: ChangeDetectionStrategy.OnPush` in the `@Component`.
- `@defer (when showReviews()) { <app-reviews /> } @placeholder { … }`
- Don't forget `imports: [Reviews]`.
