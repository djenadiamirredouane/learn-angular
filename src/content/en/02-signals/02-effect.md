# effect() and untracked()

`computed` produces a **value**. To trigger an **action** (a side effect) when signals change, use `effect`: writing to `localStorage`, sending a log, syncing a non-Angular library…

```ts
import { Component, signal, effect } from '@angular/core';

export class Settings {
  readonly theme = signal<'light' | 'dark'>('light');

  constructor() {
    effect(() => {
      // reads theme() → the effect will run again when theme changes
      localStorage.setItem('theme', this.theme());
    });
  }
}
```

### How it works

- The effect runs **at least once**, then every time a signal **read during its last run** changes.
- It runs **asynchronously**: Angular batches changes and runs the effect during change detection. Calling `set` three times in a row causes only one run.
- It needs an **injection context**: create the effect in the constructor or in a field initializer. It is destroyed automatically with the component.

### untracked: read without subscribing

Sometimes you want to read a signal in an effect without its changes re-running the effect:

```ts
effect(() => {
  const user = this.currentUser();                          // tracked dependency
  untracked(() => this.logger.log(user, this.pageCount()));  // pageCount NOT tracked
});
```

### Cleanup

```ts
effect((onCleanup) => {
  const id = setInterval(() => this.tick(), this.delay());
  onCleanup(() => clearInterval(id));   // called before the next run and on destroy
});
```

### ⚠️ When NOT to use effect

The classic trap is copying one signal into another:

```ts
// ❌ Avoid
effect(() => this.fullName.set(this.first() + ' ' + this.last()));
// ✅ A derived value = computed
fullName = computed(() => this.first() + ' ' + this.last());
```

An `effect` that writes to signals creates cascading updates that are hard to follow. Simple rule: **derived value → `computed`, action towards the outside world → `effect`**.

=== quiz ===

? In which case is `effect` the right tool?
- [ ] Computing `total = price × quantity`
- [x] Saving a draft to `localStorage` on every change
- [ ] Filtering a list based on a search
- [ ] Upper-casing a text for display
> The other three are derived values (→ `computed`). Writing to `localStorage` is a side effect.

? Elsewhere, synchronously, you call `a.set(1); a.set(2); a.set(3)`. How many times does an effect that reads `a()` run?
- [ ] 3 times
- [x] Once, with the value 3
- [ ] 0 times
> Effects are scheduled: they run afterwards with the latest value.

? What is `untracked(() => …)` for?
- [ ] Running code outside the Angular zone
- [x] Reading signals without them becoming dependencies of the effect or computed
- [ ] Temporarily disabling an effect
> Signals read inside `untracked` don't trigger a re-run.

? Where can you call `effect()` in a component, without any special option?
- [x] In the constructor
- [x] In a field initializer (`private log = effect(...)`)
- [ ] In a method called on click
- [ ] In `ngOnDestroy`
> `effect` needs an injection context, available while the component is being constructed.

=== exercise: Auto-saved draft ===

`DraftEditor` edits a message and must save it automatically to a storage. A `storage` object (a simplified `Map`) is provided.

1. `text` is a signal (`''` at start) bound to the `<textarea>`: the `input` event updates the signal, and `[value]` displays its value.
2. At startup, `text` is initialized with the value found in `storage.get('draft')`, if any.
3. An **effect** saves `text()` with `storage.set('draft', …)` on every change.
4. A `computed` `remaining` equals `140 - number of characters`. It's displayed in `<span class="remaining">`.
5. The `.clear` button empties the text. It's **disabled** when the text is empty.
6. Each run of the effect increments `saves` (a signal already declared). The effect must **not** depend on `saves`, otherwise it would re-trigger itself.

=== starter ===

```ts
import { Component, signal, computed, effect, untracked } from '@angular/core';

/** Provided storage (do not modify) */
export const storage = new Map<string, string>();

@Component({
  selector: 'app-draft',
  template: `
    <textarea rows="3" cols="40"></textarea>
    <p><span class="remaining">140</span> characters left · {{ saves() }} save(s)</p>
    <button class="clear">Clear</button>
  `,
})
export class DraftEditor {
  readonly text = signal('');
  readonly saves = signal(0);
}
```

=== solution ===

```ts
import { Component, signal, computed, effect, untracked } from '@angular/core';

/** Provided storage (do not modify) */
export const storage = new Map<string, string>();

@Component({
  selector: 'app-draft',
  template: `
    <textarea rows="3" cols="40" [value]="text()" (input)="onInput($event)"></textarea>
    <p><span class="remaining">{{ remaining() }}</span> characters left · {{ saves() }} save(s)</p>
    <button class="clear" [disabled]="!text()" (click)="text.set('')">Clear</button>
  `,
})
export class DraftEditor {
  readonly text = signal(storage.get('draft') ?? '');
  readonly saves = signal(0);
  readonly remaining = computed(() => 140 - this.text().length);

  constructor() {
    effect(() => {
      storage.set('draft', this.text());
      untracked(() => this.saves.update((n) => n + 1));
    });
  }

  onInput(event: Event) {
    this.text.set((event.target as HTMLTextAreaElement).value);
  }
}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  test('Typing updates the signal and the counter', async () => {
    mod.storage.clear();
    const h = await mount(mod.DraftEditor);
    await h.type('textarea', 'Hello!!');
    expect(h.instance.text()).toBe('Hello!!');
    expect(h.text('.remaining')).toBe('133');
  });
  test('remaining is a computed', async () => {
    mod.storage.clear();
    const h = await mount(mod.DraftEditor);
    h.instance.text.set('abc');
    expect(h.instance.remaining()).toBe(137);
  });
  test('The effect saves to storage', async () => {
    mod.storage.clear();
    const h = await mount(mod.DraftEditor);
    await h.type('textarea', 'Howdy');
    expect(mod.storage.get('draft')).toBe('Howdy');
  });
  test('An existing draft is restored at startup', async () => {
    mod.storage.clear();
    mod.storage.set('draft', 'Already here');
    const h = await mount(mod.DraftEditor);
    expect(h.instance.text()).toBe('Already here');
    expect(h.q('textarea').value).toBe('Already here');
  });
  test('One save per change, no infinite loop', async () => {
    mod.storage.clear();
    const h = await mount(mod.DraftEditor);
    const start = h.instance.saves();
    expect(start).toBe(1);
    await h.type('textarea', 'a');
    await h.type('textarea', 'ab');
    expect(h.instance.saves()).toBe(3);
  });
  test('Clear empties the text and is disabled when empty', async () => {
    mod.storage.clear();
    const h = await mount(mod.DraftEditor);
    expect(h.q('.clear').disabled).toBe(true);
    await h.type('textarea', 'xyz');
    expect(h.q('.clear').disabled).toBe(false);
    await h.click('.clear');
    expect(h.instance.text()).toBe('');
    expect(mod.storage.get('draft')).toBe('');
  });
}
```

=== preview: DraftEditor ===

=== hints ===
- Initialize the signal directly: `signal(storage.get('draft') ?? '')`.
- The effect is created in the `constructor()`.
- `(input)="onInput($event)"` then `(event.target as HTMLTextAreaElement).value`.
- For the save counter, `untracked(() => this.saves.update(n => n + 1))` guarantees `saves` doesn't become a dependency of the effect.
