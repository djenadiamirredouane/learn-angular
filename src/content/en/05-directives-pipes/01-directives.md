# Attribute directives

A component = a class + a template. An **attribute directive** = a class **without a template** that adds **behavior** to an existing element: changing its style, reacting to hover, handling a tooltip, setting focus…

```ts
import { Directive, input, signal } from '@angular/core';

@Directive({
  selector: '[appHighlight]',             // applies to any element with the appHighlight attribute
  host: {
    '[style.backgroundColor]': 'active() ? color() : null',
    '(mouseenter)': 'active.set(true)',
    '(mouseleave)': 'active.set(false)',
  },
})
export class Highlight {
  readonly color = input('yellow', { alias: 'appHighlight' });
  protected readonly active = signal(false);
}
```

```html
<p appHighlight>Hover me</p>
<p appHighlight="lightblue">Me in blue</p>
<p [appHighlight]="favoriteColor()">Dynamic color</p>
```

### The `host` property

It's the recommended way to act on the **host element**, using the same syntax as in a template:

| In `host` | Effect |
|---|---|
| `'[class.active]': 'isActive()'` | property binding on the host |
| `'[attr.aria-expanded]': 'open()'` | attribute |
| `'(click)': 'toggle()'` | event listener |
| `'(document:keydown.escape)': 'close()'` | global event (`window:` / `document:`) |
| `'role': 'button'` | static attribute |

The `@HostBinding` / `@HostListener` decorators do the same, but `host` is preferred in modern code.

### Accessing the element

If you need the DOM node itself:

```ts
private readonly el = inject(ElementRef<HTMLElement>);
focus() { this.el.nativeElement.focus(); }
```

### Usage

Like a component, a directive must be added to the `imports` of the component that uses it. The trick of an **alias** equal to the selector (`appHighlight`) lets you write `appHighlight="red"`: the attribute both applies the directive and passes its value.

> 💡 Components can use `host` too: `host: { class: 'card' }` adds the `card` class to `<app-card>`.

=== quiz ===

? What's the difference between a component and an attribute directive?
- [ ] A directive can't have inputs
- [x] A directive has no template: it modifies the behavior of an existing element
- [ ] A directive can only be applied to `<div>`s
> A component is actually a directive *with* a template.

? With `selector: '[appTooltip]'`, which element gets the directive?
- [ ] `<app-tooltip>`
- [x] `<button appTooltip="Help">`
- [ ] `<button class="appTooltip">`
> Square brackets in the selector target an **attribute**.

? What does `host: { '(document:keydown.escape)': 'close()' }` do?
- [ ] Listens to Escape only when the element has focus
- [x] Listens to the Escape key on the whole document
- [ ] Adds a `keydown` attribute to the document
> The `document:` (or `window:`) prefix listens to a global event. It's removed automatically on destroy.

=== exercise: Tooltip directive ===

Create a `Tooltip` directive:

1. Selector `[appTooltip]`, with a `text` input aliased `appTooltip` (so you can write `appTooltip="Help"`).
2. A `visible` signal (`false`): `true` on `mouseenter` and `focus`, `false` on `mouseleave` and `blur` (via `host`).
3. On the host:
   - the `aria-label` attribute is the text
   - the `has-tooltip` class is **always** present
   - the `tooltip-open` class is present when `visible()` is true
   - the `data-tooltip` attribute is the text when visible, and is **absent** otherwise (`null`)
4. In `Toolbar`, apply the directive to 2 buttons: `.save` with `appTooltip="Save"`, `.del` with `[appTooltip]="deleteLabel"`.

The provided CSS draws the bubble from `data-tooltip`.

=== starter ===

```ts
import { Component, Directive, input, signal } from '@angular/core';

export class Tooltip {
}

@Component({
  selector: 'app-toolbar',
  template: `
    <button class="save">💾</button>
    <button class="del">🗑️</button>
  `,
  styles: `
    button { position: relative; margin: 30px 8px 0; font-size: 18px; }
    button[data-tooltip]::after {
      content: attr(data-tooltip); position: absolute; bottom: 110%; left: 50%; transform: translateX(-50%);
      background: #222; color: white; font-size: 12px; padding: 3px 8px; border-radius: 4px; white-space: nowrap;
    }
  `,
})
export class Toolbar {
  deleteLabel = 'Delete permanently';
}
```

=== solution ===

```ts
import { Component, Directive, input, signal } from '@angular/core';

@Directive({
  selector: '[appTooltip]',
  host: {
    class: 'has-tooltip',
    '[attr.aria-label]': 'text()',
    '[class.tooltip-open]': 'visible()',
    '[attr.data-tooltip]': 'visible() ? text() : null',
    '(mouseenter)': 'visible.set(true)',
    '(focus)': 'visible.set(true)',
    '(mouseleave)': 'visible.set(false)',
    '(blur)': 'visible.set(false)',
  },
})
export class Tooltip {
  readonly text = input('', { alias: 'appTooltip' });
  readonly visible = signal(false);
}

@Component({
  selector: 'app-toolbar',
  imports: [Tooltip],
  template: `
    <button class="save" appTooltip="Save">💾</button>
    <button class="del" [appTooltip]="deleteLabel">🗑️</button>
  `,
  styles: `
    button { position: relative; margin: 30px 8px 0; font-size: 18px; }
    button[data-tooltip]::after {
      content: attr(data-tooltip); position: absolute; bottom: 110%; left: 50%; transform: translateX(-50%);
      background: #222; color: white; font-size: 12px; padding: 3px 8px; border-radius: 4px; white-space: nowrap;
    }
  `,
})
export class Toolbar {
  deleteLabel = 'Delete permanently';
}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  const hover = async (h, sel, type) => {
    h.q(sel).dispatchEvent(new Event(type));
    await h.stable();
  };
  test('aria-label and has-tooltip class', async () => {
    const h = await mount(mod.Toolbar);
    expect(h.q('.save').getAttribute('aria-label')).toBe('Save');
    expect(h.q('.del').getAttribute('aria-label')).toBe('Delete permanently');
    expect(h.q('.save').classList.contains('has-tooltip')).toBe(true);
  });
  test('Closed by default: no data-tooltip', async () => {
    const h = await mount(mod.Toolbar);
    expect(h.q('.save').hasAttribute('data-tooltip')).toBe(false);
    expect(h.q('.save').classList.contains('tooltip-open')).toBe(false);
  });
  test('mouseenter opens, mouseleave closes', async () => {
    const h = await mount(mod.Toolbar);
    await hover(h, '.save', 'mouseenter');
    expect(h.q('.save').getAttribute('data-tooltip')).toBe('Save');
    expect(h.q('.save').classList.contains('tooltip-open')).toBe(true);
    expect(h.q('.del').hasAttribute('data-tooltip')).toBe(false);
    await hover(h, '.save', 'mouseleave');
    expect(h.q('.save').hasAttribute('data-tooltip')).toBe(false);
  });
  test('focus / blur work too (keyboard)', async () => {
    const h = await mount(mod.Toolbar);
    await hover(h, '.del', 'focus');
    expect(h.q('.del').getAttribute('data-tooltip')).toBe('Delete permanently');
    await hover(h, '.del', 'blur');
    expect(h.q('.del').classList.contains('tooltip-open')).toBe(false);
  });
  test('The text follows the parent data', async () => {
    const h = await mount(mod.Toolbar);
    h.instance.deleteLabel = 'Trash';
    h.ref.changeDetectorRef.markForCheck();
    await h.stable();
    expect(h.q('.del').getAttribute('aria-label')).toBe('Trash');
  });
}
```

=== preview: Toolbar ===

=== hints ===
- `readonly text = input('', { alias: 'appTooltip' });`
- `'[attr.data-tooltip]': 'visible() ? text() : null'`: the `null` value removes the attribute.
- A static class on the host: `class: 'has-tooltip'` in `host`.
