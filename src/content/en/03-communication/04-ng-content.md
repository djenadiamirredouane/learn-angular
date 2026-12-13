# Content projection: ng-content

Inputs pass **data**. To pass **HTML content**, such as the body of a card or a modal, you use **projection** with `<ng-content>`.

```ts
@Component({
  selector: 'app-card',
  template: `
    <article class="card">
      <ng-content />          <!-- content placed between <app-card>…</app-card> lands here -->
    </article>
  `,
})
export class Card {}
```

```html
<app-card>
  <h3>Title</h3>
  <p>Any HTML, or other components.</p>
</app-card>
```

### Several slots: `select`

A component can offer several **slots**, targeted with a CSS selector:

```ts
template: `
  <header><ng-content select="[card-title]" /></header>
  <section><ng-content /></section>                       <!-- everything else -->
  <footer><ng-content select="app-card-actions, .actions" /></footer>
`
```

```html
<app-card>
  <h3 card-title>Invoice #42</h3>
  <p>Amount: $120</p>
  <div class="actions"><button>Pay</button></div>
</app-card>
```

- `select` accepts a tag name, a class, an attribute, or a comma-separated list.
- The `<ng-content />` **without `select`** receives everything not captured by another slot.
- Fallback content can be placed **inside** `<ng-content>`: `<ng-content select="[icon]">📄</ng-content>`. It's shown if nothing is projected.

### Good to know

- Projected content belongs to the **parent**: its bindings use the parent's data, not the card's.
- Don't put `<ng-content>` inside an `@if` to show content "later": it's always created by the parent. For truly conditional content, use `ng-template`s, covered later.

=== quiz ===

? Where does the content placed between `<app-card>` and `</app-card>` appear?
- [ ] Nowhere: a component ignores its content
- [x] Where `<ng-content />` is in the `Card` template
- [ ] Before the `Card` template
> Without `<ng-content>`, projected content is not displayed.

? With `<ng-content select="[footer]" />` and a plain `<ng-content />`, where does `<p>Hello</p>` go?
- [ ] In the `footer` slot
- [x] In the `<ng-content />` without select
- [ ] It isn't displayed
> The default slot receives everything that matches no `select`.

? In `<app-card><p>{{ user.name }}</p></app-card>`, which component does `user` belong to?
- [x] The parent component that writes this template
- [ ] `Card`
- [ ] Both
> Projected content is compiled in the parent's context.

=== exercise: Panel with slots ===

Create a `Panel` component with three slots:

1. A `<header class="panel-header">` receiving elements marked with the `panel-title` attribute.
2. A `<div class="panel-body">` receiving everything else.
3. A `<footer class="panel-footer">` receiving `.panel-actions` elements. **If nothing is provided**, it shows the fallback text `No actions`.
4. A `variant` input (`'info'` by default) applied as a class on the root: `<section class="panel" [class]="...">`. Expected result: `class="panel info"` (or `warning`…).

In `Page`, use two panels:
- the first with `<h3 panel-title>Welcome</h3>`, a text `<p>` and `<div class="panel-actions"><button>OK</button></div>`
- the second with `variant="warning"`, `<h3 panel-title>Warning</h3>` and a `<p>`, **no actions**

=== starter ===

```ts
import { Component, input } from '@angular/core';

@Component({
  selector: 'app-panel',
  template: `
    <section class="panel">
      <header class="panel-header"></header>
      <div class="panel-body"></div>
      <footer class="panel-footer"></footer>
    </section>
  `,
  styles: `
    .panel { border: 1px solid #ccc; border-radius: 8px; margin-bottom: 12px; overflow: hidden; }
    .panel.info header { background: #e8f0fe; }
    .panel.warning header { background: #fff4e5; }
    header, div, footer { padding: 8px 12px; }
    footer { border-top: 1px solid #eee; color: #888; }
  `,
})
export class Panel {
}

@Component({
  selector: 'app-page',
  template: ``,
})
export class Page {}
```

=== solution ===

```ts
import { Component, input } from '@angular/core';

@Component({
  selector: 'app-panel',
  template: `
    <section class="panel" [class]="variant()">
      <header class="panel-header"><ng-content select="[panel-title]" /></header>
      <div class="panel-body"><ng-content /></div>
      <footer class="panel-footer">
        <ng-content select=".panel-actions">No actions</ng-content>
      </footer>
    </section>
  `,
  styles: `
    .panel { border: 1px solid #ccc; border-radius: 8px; margin-bottom: 12px; overflow: hidden; }
    .panel.info header { background: #e8f0fe; }
    .panel.warning header { background: #fff4e5; }
    header, div, footer { padding: 8px 12px; }
    footer { border-top: 1px solid #eee; color: #888; }
  `,
})
export class Panel {
  readonly variant = input<'info' | 'warning'>('info');
}

@Component({
  selector: 'app-page',
  imports: [Panel],
  template: `
    <app-panel>
      <h3 panel-title>Welcome</h3>
      <p>Glad to see you here.</p>
      <div class="panel-actions"><button>OK</button></div>
    </app-panel>
    <app-panel variant="warning">
      <h3 panel-title>Warning</h3>
      <p>This panel has no actions.</p>
    </app-panel>
  `,
})
export class Page {}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  const panels = async () => {
    const h = await mount(mod.Page);
    const all = h.qa('app-panel');
    expect(all).toHaveLength(2);
    return { h, all };
  };
  test('The title is projected into the header', async () => {
    const { all } = await panels();
    expect(all[0].querySelector('.panel-header h3')?.textContent.trim()).toBe('Welcome');
    expect(all[1].querySelector('.panel-header h3')?.textContent.trim()).toBe('Warning');
  });
  test('The rest of the content goes into the body', async () => {
    const { all } = await panels();
    expect(all[0].querySelector('.panel-body p')).toBeTruthy();
    expect(all[0].querySelector('.panel-body h3')).toBeNull();
    expect(all[0].querySelector('.panel-body .panel-actions')).toBeNull();
  });
  test('Actions are projected into the footer', async () => {
    const { all } = await panels();
    expect(all[0].querySelector('.panel-footer .panel-actions button')).toBeTruthy();
    expect(all[0].querySelector('.panel-footer').textContent).not.toContain('No actions');
  });
  test('Fallback text without actions', async () => {
    const { all } = await panels();
    expect(all[1].querySelector('.panel-footer').textContent.trim()).toBe('No actions');
  });
  test('variant is applied as a class (info by default)', async () => {
    const { all } = await panels();
    const c0 = all[0].querySelector('section').classList;
    const c1 = all[1].querySelector('section').classList;
    expect(c0.contains('panel') && c0.contains('info')).toBe(true);
    expect(c1.contains('panel') && c1.contains('warning')).toBe(true);
  });
}
```

=== preview: Page ===

=== hints ===
- `<ng-content select="[panel-title]" />` targets an attribute.
- Fallback content goes inside: `<ng-content select=".panel-actions">No actions</ng-content>`.
- `[class]="variant()"` is added to the static `panel` class without replacing it.
