# Outputs: output()

Inputs send data **down**. To send information back **up** to the parent ("the user clicked", "a rating was chosen"), the child emits an **event** declared with `output()`.

```ts
import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-todo-item',
  template: `
    <span>{{ title() }}</span>
    <button (click)="deleted.emit(id())">Delete</button>
  `,
})
export class TodoItem {
  readonly id = input.required<number>();
  readonly title = input.required<string>();
  readonly deleted = output<number>();      // emits a number
}
```

The parent listens to the event with the same syntax as a DOM event. **`$event`** holds the emitted value:

```html
@for (t of todos(); track t.id) {
  <app-todo-item [id]="t.id" [title]="t.title" (deleted)="remove($event)" />
}
```

### The pattern to remember

```
        [input]  ↓   data
 Parent ─────────────────────▶ Child
        ◀─────────────────────
        (output) ↑   events
```

This is the **"presentational component"** pattern: the child doesn't know *what* happens when something is deleted. It only signals the intent. The parent, which owns the data, decides. The child becomes reusable and easy to test.

### Details

- `output<void>()` for an event without a value: `closed.emit()`.
- Name outputs like events, **without an `on` prefix**: `(deleted)`, `(selected)`, `(valueChange)`. Not `(onDelete)`.
- An output is **not** a signal: it has no current value, it emits now and then.

=== quiz ===

? In `(deleted)="remove($event)"`, what does `$event` contain?
- [ ] The native `click` event
- [x] The value passed to `deleted.emit(...)`
- [ ] The child component
> For a component output, `$event` is the emitted value.

? Which output name follows Angular conventions?
- [ ] `onSave`
- [x] `saved`
- [ ] `saveEvent$`
- [ ] `handleSave`
> Name the event itself, without `on`: on the parent side, `(saved)="…"` reads naturally.

? Why does the child emit `deleted` instead of deleting the item itself?
- [ ] Because a component can't modify an array
- [x] Because the data belongs to the parent: the child signals the intent, the parent decides
- [ ] For performance reasons
> One-way data flow makes the application predictable and the child reusable.

=== exercise: Star rating ===

1. Create `StarRating`:
   - input `rating` (number, `0` by default)
   - output `rated` emitting a `number`
   - displays **5** `.star` buttons. Button number `i` (1 to 5) shows `★` if `i <= rating()`, otherwise `☆`.
   - clicking star number `i` emits `i` through `rated`
2. `ReviewForm` (the parent):
   - owns a `note` signal (`0`)
   - displays `<app-star-rating [rating]="note()" (rated)="note.set($event)" />`
   - displays `<p class="note">Rating: 3/5</p>`, or `<p class="note">Not rated yet</p>` if `note` is 0

=== starter ===

```ts
import { Component, input, output, signal } from '@angular/core';

@Component({
  selector: 'app-star-rating',
  template: ``,
  styles: `.star { border: none; background: none; font-size: 24px; color: #f5a623; cursor: pointer; }`,
})
export class StarRating {
  protected readonly stars = [1, 2, 3, 4, 5];
}

@Component({
  selector: 'app-review-form',
  template: ``,
})
export class ReviewForm {
}
```

=== solution ===

```ts
import { Component, input, output, signal } from '@angular/core';

@Component({
  selector: 'app-star-rating',
  template: `
    @for (i of stars; track i) {
      <button class="star" (click)="rated.emit(i)">{{ i <= rating() ? '★' : '☆' }}</button>
    }
  `,
  styles: `.star { border: none; background: none; font-size: 24px; color: #f5a623; cursor: pointer; }`,
})
export class StarRating {
  readonly rating = input(0);
  readonly rated = output<number>();
  protected readonly stars = [1, 2, 3, 4, 5];
}

@Component({
  selector: 'app-review-form',
  imports: [StarRating],
  template: `
    <app-star-rating [rating]="note()" (rated)="note.set($event)" />
    <p class="note">{{ note() ? 'Rating: ' + note() + '/5' : 'Not rated yet' }}</p>
  `,
})
export class ReviewForm {
  readonly note = signal(0);
}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  test('StarRating shows 5 stars according to rating', async () => {
    const h = await mount(mod.StarRating, { inputs: { rating: 2 } });
    expect(h.texts('.star').join('')).toBe('★★☆☆☆');
    await h.setInput('rating', 4);
    expect(h.texts('.star').join('')).toBe('★★★★☆');
  });
  test('rating defaults to 0', async () => {
    const h = await mount(mod.StarRating);
    expect(h.texts('.star').join('')).toBe('☆☆☆☆☆');
  });
  test('Clicking the 3rd star emits 3', async () => {
    const h = await mount(mod.StarRating);
    const emitted = [];
    h.instance.rated.subscribe((v) => emitted.push(v));
    await h.click('.star:nth-of-type(3)');
    expect(emitted).toEqual([3]);
  });
  test('StarRating does not change its own display (data belongs to the parent)', async () => {
    const h = await mount(mod.StarRating);
    await h.click('.star:nth-of-type(5)');
    expect(h.texts('.star').join('')).toBe('☆☆☆☆☆');
  });
  test('ReviewForm: "Not rated yet" then the chosen rating', async () => {
    const h = await mount(mod.ReviewForm);
    expect(h.text('.note')).toBe('Not rated yet');
    await h.click('.star:nth-of-type(4)');
    expect(h.text('.note')).toBe('Rating: 4/5');
    expect(h.texts('.star').join('')).toBe('★★★★☆');
  });
}
```

=== preview: ReviewForm ===

=== hints ===
- `readonly rated = output<number>();` then `(click)="rated.emit(i)"`.
- Ternary in the template: `{{ i <= rating() ? '★' : '☆' }}`.
- On the parent side, `$event` is the emitted number: `(rated)="note.set($event)"`.
