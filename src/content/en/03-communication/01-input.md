# Inputs: input()

A reusable component receives its data from its **parent** through *inputs*. Since Angular 17+, you declare them with the `input()` function, which returns a **read-only signal**.

```ts
import { Component, input, computed } from '@angular/core';

@Component({
  selector: 'app-avatar',
  template: `<img [src]="url()" [alt]="name()" [width]="size()" /> {{ initials() }}`,
})
export class Avatar {
  readonly name = input.required<string>();   // mandatory
  readonly url = input('');                   // optional, default value ''
  readonly size = input(48);                  // inferred type: number
  readonly initials = computed(() => this.name().split(' ').map((p) => p[0]).join(''));
}
```

On the parent side:

```html
<app-avatar name="Ada Lovelace" />                    <!-- static string -->
<app-avatar [name]="user.name" [size]="96" />          <!-- expression -->
```

### Key points

- You **read** an input like a signal: `this.name()`. The child can **not** modify it (no `set`): the data belongs to the parent.
- `input.required<T>()`: compilation error if the parent forgets to provide it.
- Since it's a signal, a `computed` based on an input updates by itself when the parent changes the value. No need for `ngOnChanges`.

### Transforms

`transform` converts the received value. Angular ships ready-made transforms:

```ts
import { booleanAttribute, numberAttribute } from '@angular/core';

readonly disabled = input(false, { transform: booleanAttribute });
readonly max = input(10, { transform: numberAttribute });
```

```html
<app-slider disabled max="20" />   <!-- disabled → true, max → 20 (number) -->
```

### Alias

`input('', { alias: 'label' })` exposes the input under another name on the parent side. Use it rarely: the same name on both sides is easier to read.

> 💡 The old `@Input() name!: string;` syntax still exists, but `input()` integrates directly with signals (`computed`, `effect`).

=== quiz ===

? How does a child component read the value of `readonly title = input('')`?
- [ ] `this.title`
- [x] `this.title()`
- [ ] `this.title.value`
- [ ] `this.inputs.title`
> `input()` returns a signal: you call it to read it.

? Can the child call `this.title.set('x')` on an `input()`?
- [ ] Yes, and the parent is notified
- [ ] Yes, but the parent doesn't see it
- [x] No, an input is a read-only signal
> Data flows one way: parent → child. To send information back, use an output (next section) or `model()`.

? What happens if a parent uses `<app-avatar />` while `name = input.required<string>()`?
- [x] Template compilation error
- [ ] `name()` is `''`
- [ ] `name()` is `undefined`, without error
> `required` is checked by the Angular compiler.

? With `disabled = input(false, { transform: booleanAttribute })`, what is `disabled()` for `<app-btn disabled />`?
- [x] `true`
- [ ] `''`
- [ ] `false`
- [ ] `'disabled'`
> An attribute present without a value yields the empty string `''`, which `booleanAttribute` converts to `true`.

=== exercise: Progress bar ===

Create a reusable `ProgressBar` component, then use it.

1. `ProgressBar` inputs:
   - `value`: **required**, a number
   - `max`: optional, `100` by default, with `transform: numberAttribute`
   - `label`: optional, `''` by default
2. `percent`: a `computed` returning the **rounded** percentage (`Math.round`), clamped between 0 and 100.
3. `ProgressBar` template:
   - `<div class="bar"><div class="fill" [style.width.%]="percent()"></div></div>`
   - `<span class="text">Upload: 42 %</span>` → the label, a colon, the percentage. If the label is empty: just `42 %`.
4. `Dashboard` shows two bars: `<app-progress-bar label="Disk" [value]="used" max="500" />` and one without a label with `[value]="cpu"`.

=== starter ===

```ts
import { Component, input, computed, numberAttribute } from '@angular/core';

@Component({
  selector: 'app-progress-bar',
  template: ``,
  styles: `
    .bar { height: 10px; background: #eee; border-radius: 5px; overflow: hidden; width: 200px; }
    .fill { height: 100%; background: linear-gradient(90deg, #dd0031, #c3002f); }
  `,
})
export class ProgressBar {
}

@Component({
  selector: 'app-dashboard',
  template: ``,
})
export class Dashboard {
  used = 125;
  cpu = 64;
}
```

=== solution ===

```ts
import { Component, input, computed, numberAttribute } from '@angular/core';

@Component({
  selector: 'app-progress-bar',
  template: `
    <div class="bar"><div class="fill" [style.width.%]="percent()"></div></div>
    <span class="text">{{ label() ? label() + ': ' : '' }}{{ percent() }} %</span>
  `,
  styles: `
    .bar { height: 10px; background: #eee; border-radius: 5px; overflow: hidden; width: 200px; }
    .fill { height: 100%; background: linear-gradient(90deg, #dd0031, #c3002f); }
  `,
})
export class ProgressBar {
  readonly value = input.required<number>();
  readonly max = input(100, { transform: numberAttribute });
  readonly label = input('');
  readonly percent = computed(() =>
    Math.min(100, Math.max(0, Math.round((this.value() / this.max()) * 100))),
  );
}

@Component({
  selector: 'app-dashboard',
  imports: [ProgressBar],
  template: `
    <app-progress-bar label="Disk" [value]="used" max="500" />
    <app-progress-bar [value]="cpu" />
  `,
})
export class Dashboard {
  used = 125;
  cpu = 64;
}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  test('percent is computed and rounded', async () => {
    const h = await mount(mod.ProgressBar, { inputs: { value: 1, max: 3 } });
    expect(h.instance.percent()).toBe(33);
  });
  test('max defaults to 100', async () => {
    const h = await mount(mod.ProgressBar, { inputs: { value: 42 } });
    expect(h.instance.percent()).toBe(42);
    expect(h.text('.text')).toBe('42 %');
  });
  test('The percentage is clamped between 0 and 100', async () => {
    const h = await mount(mod.ProgressBar, { inputs: { value: 150 } });
    expect(h.instance.percent()).toBe(100);
    await h.setInput('value', -5);
    expect(h.instance.percent()).toBe(0);
  });
  test('The label is shown before the percentage', async () => {
    const h = await mount(mod.ProgressBar, { inputs: { value: 42, label: 'Upload' } });
    expect(h.text('.text')).toBe('Upload: 42 %');
  });
  test('The width of .fill follows the percentage', async () => {
    const h = await mount(mod.ProgressBar, { inputs: { value: 30 } });
    expect(h.q('.fill').style.width).toBe('30%');
    await h.setInput('value', 75);
    expect(h.q('.fill').style.width).toBe('75%');
  });
  test('max accepts a string (numberAttribute)', async () => {
    const h = await mount(mod.ProgressBar, { inputs: { value: 50, max: '200' } });
    expect(h.instance.percent()).toBe(25);
  });
  test('Dashboard shows both bars', async () => {
    const h = await mount(mod.Dashboard);
    expect(h.texts('app-progress-bar .text')).toEqual(['Disk: 25 %', '64 %']);
  });
}
```

=== preview: Dashboard ===

=== hints ===
- `readonly value = input.required<number>();`
- `[style.width.%]="percent()"` applies a width in percent.
- To clamp: `Math.min(100, Math.max(0, x))`.
