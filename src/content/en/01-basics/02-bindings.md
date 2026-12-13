# Bindings: properties and events

Interpolation only writes text. To drive the DOM, Angular offers two binding directions:

| Syntax | Direction | Example |
|---|---|---|
| `[prop]="expr"` | class → DOM | `<img [src]="avatarUrl">` |
| `(event)="stmt"` | DOM → class | `<button (click)="save()">` |

### Property binding `[ ]`

Square brackets bind a **DOM property** (not an HTML attribute) to an expression:

```html
<button [disabled]="isSaving">Save</button>
<input [value]="query">
```

Without brackets, `disabled="isSaving"` would pass the **string** `"isSaving"`. With brackets, the expression is evaluated.

Three shortcuts are used all the time:

```html
<li [class.active]="isActive">…</li>              <!-- adds/removes ONE class -->
<div [class]="{ done: isDone, late: isLate }">…</div>  <!-- several classes -->
<div [style.width.px]="width">…</div>             <!-- style with a unit -->
<td [attr.colspan]="span">…</td>                  <!-- real HTML attribute (aria-*, colspan…) -->
```

### Event binding `( )`

Parentheses listen to an event and run a statement. The special **`$event`** variable holds the native event object:

```html
<button (click)="count = count + 1">+1</button>
<input (input)="onType($event)">
<input (keyup.enter)="submit()">   <!-- built-in key filter -->
```

```ts
onType(event: Event) {
  this.query = (event.target as HTMLInputElement).value;
}
```

### Template reference `#ref`

`#name` on an element creates a reference usable elsewhere in the template, often simpler than `$event`:

```html
<input #box (keyup.enter)="add(box.value); box.value = ''">
```

> ⚠️ ARIA attributes and `colspan` have no equivalent DOM property, hence `[attr.xxx]`.

=== quiz ===

? What's the difference between `disabled="isLoading"` and `[disabled]="isLoading"`?
- [ ] None, Angular understands both
- [x] The first passes the string "isLoading", the second evaluates the `isLoading` property
- [ ] The first one is faster
> Without brackets the value is a static string. Brackets tell Angular to evaluate an expression.

? How do you add the `selected` class only when `isSelected` is true?
- [ ] `class="isSelected ? 'selected' : ''"`
- [x] `[class.selected]="isSelected"`
- [ ] `(class)="selected"`
- [ ] `{{ class.selected = isSelected }}`
> `[class.name]="condition"` adds or removes a single class without touching the others.

? What does `$event` contain in `(input)="onType($event)"`?
- [x] The native DOM event object (`InputEvent`)
- [ ] The new value of the field, as a string
- [ ] The current component
> `$event` is the raw event object. The value is read with `event.target.value` (after casting to `HTMLInputElement`).

? How do you trigger `search()` only when Enter is pressed in a field?
- [ ] `(keyup)="$event.key === 'Enter' && search()"` is the only way
- [x] `(keyup.enter)="search()"`
- [ ] `[keyup.enter]="search()"`
> Angular provides keyboard pseudo-events: `keyup.enter`, `keydown.escape`, `keydown.shift.a`…

=== exercise: "Like" button ===

Complete `LikeButton`:

1. A `likes = 0` property and a `liked = false` property.
2. The `<button class="like">`:
   - displays `♥ 0`, then `♥ 1`… (`♥` followed by a space and the number)
   - on click, calls `toggle()`: if `liked` is false, it becomes true and `likes` increases by 1. Otherwise, the opposite.
   - has the CSS class `active` only when `liked` is true
3. A `<button class="reset">`:
   - resets `likes` to 0 and `liked` to false
   - is **disabled** (`disabled`) when `likes` is 0

=== starter ===

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-like-button',
  template: `
    <button class="like">♥ ?</button>
    <button class="reset">Reset</button>
  `,
  styles: `
    .like { border: 1px solid #ccc; border-radius: 999px; padding: 4px 12px; background: white; }
    .like.active { background: crimson; color: white; border-color: crimson; }
  `,
})
export class LikeButton {
}
```

=== solution ===

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-like-button',
  template: `
    <button class="like" [class.active]="liked" (click)="toggle()">♥ {{ likes }}</button>
    <button class="reset" [disabled]="likes === 0" (click)="reset()">Reset</button>
  `,
  styles: `
    .like { border: 1px solid #ccc; border-radius: 999px; padding: 4px 12px; background: white; }
    .like.active { background: crimson; color: white; border-color: crimson; }
  `,
})
export class LikeButton {
  likes = 0;
  liked = false;

  toggle() {
    this.liked = !this.liked;
    this.likes += this.liked ? 1 : -1;
  }

  reset() {
    this.likes = 0;
    this.liked = false;
  }
}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  test('Shows "♥ 0" initially, without the active class', async () => {
    const h = await mount(mod.LikeButton);
    expect(h.text('button.like')).toBe('♥ 0');
    expect(h.q('button.like').classList.contains('active')).toBe(false);
  });
  test('One click: "♥ 1" + active class', async () => {
    const h = await mount(mod.LikeButton);
    await h.click('button.like');
    expect(h.text('button.like')).toBe('♥ 1');
    expect(h.q('button.like').classList.contains('active')).toBe(true);
  });
  test('Second click: back to "♥ 0" without the active class', async () => {
    const h = await mount(mod.LikeButton);
    await h.click('button.like');
    await h.click('button.like');
    expect(h.text('button.like')).toBe('♥ 0');
    expect(h.q('button.like').classList.contains('active')).toBe(false);
  });
  test('Reset is disabled at 0, enabled otherwise', async () => {
    const h = await mount(mod.LikeButton);
    expect(h.q('button.reset').disabled).toBe(true);
    await h.click('button.like');
    expect(h.q('button.reset').disabled).toBe(false);
  });
  test('Reset sets everything back to zero', async () => {
    const h = await mount(mod.LikeButton);
    await h.click('button.like');
    await h.click('button.reset');
    expect(h.text('button.like')).toBe('♥ 0');
    expect(h.instance.liked).toBe(false);
  });
}
```

=== preview: LikeButton ===

=== hints ===
- `[class.active]="liked"` for the conditional class.
- `[disabled]="likes === 0"` to disable the button.
- In `toggle()`: flip `liked`, then add `+1` or `-1` depending on the new value.
