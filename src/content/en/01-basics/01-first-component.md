# Your first component

An Angular application is a **tree of components**. A component is a TypeScript class (state and logic) paired with an HTML **template** (what is displayed), both described by the `@Component` decorator.

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-hello',            // the tag that inserts it: <app-hello />
  template: `
    <h1>Hello {{ name }}!</h1>
    <p>You'll be {{ age + 1 }} next year.</p>
  `,
  styles: `h1 { color: crimson; }`, // encapsulated styles: they don't leak elsewhere
})
export class Hello {
  name = 'Ada';
  age = 36;
}
```

### Key points

- **`selector`**: the tag name. By convention it is prefixed (`app-…`) to avoid clashing with native HTML tags.
- **`template`** or **`templateUrl`**: an inline template (like here) or a separate `.html` file. In a real project, large templates go in a separate file.
- **Interpolation `{{ … }}`**: evaluates a TypeScript expression *of the component* and inserts it as **text**. Any HTML in it is escaped, so there's no injection.
- **Standalone by default**: since Angular 19 there is no `NgModule` to declare. To use another component, directive or pipe in the template, add it to the component's **`imports`** array.

```ts
@Component({
  selector: 'app-root',
  imports: [Hello],                  // without it: error "app-hello is not a known element"
  template: `<app-hello />`,
})
export class App {}
```

### What can go inside `{{ }}`

Simple expressions: properties, method calls, operators, ternaries (`{{ isAdmin ? 'Admin' : 'Guest' }}`). No assignments (`=`), no `new`, no `;`. Golden rule: **the template displays, the class computes**. If an expression gets long, create a property or a `computed` (you'll see those with signals).

> 💡 Properties used only by the template can be `protected`: the template can still access them, but they're not part of the component's public API.

=== quiz ===

? What is the `selector` property of the `@Component` decorator for?
- [ ] Choosing the component's CSS file
- [x] Defining the HTML tag that inserts the component
- [ ] Naming the component class
- [ ] Selecting DOM elements to modify
> The `selector` is the tag name: `selector: 'app-hello'` → `<app-hello />` in a parent template.

? An `App` component uses `<app-card />` in its template. What do you need to do for it to work?
- [ ] Declare `Card` in an `NgModule`
- [x] Add `Card` to the `imports` array of the `App` component
- [ ] Nothing, Angular finds every component automatically
- [ ] Import `Card` in `main.ts`
> Components are standalone: each one declares, via `imports`, what its own template uses.

? What does `{{ '<b>hi</b>' }}` render on the page?
- [x] The literal text `<b>hi</b>`, tags included
- [ ] The word "hi" in bold
- [ ] A compilation error
> Interpolation inserts **text**: the HTML is escaped, which protects against injection (XSS).

? Which of these expressions are valid inside an interpolation?
- [x] `{{ price * quantity }}`
- [x] `{{ user.isAdmin ? 'Admin' : 'Guest' }}`
- [ ] `{{ count = count + 1 }}`
- [x] `{{ getFullName() }}`
> Assignments are forbidden in `{{ }}`. Calculations, ternaries and method calls are allowed.

=== exercise: Profile card ===

Complete the `ProfileCard` component:

1. Add the properties `firstName = 'Grace'`, `lastName = 'Hopper'` and `skills = 3`.
2. In the template, display:
   - an `<h2>` containing the **full name**: `Grace Hopper`
   - a `<p class="skills">` containing: `3 skills`
   - a `<p class="initials">` containing the initials: `GH` (compute them with an `initials()` method)
3. The `App` component must display the card: import `ProfileCard` and use its `<app-profile-card />` tag.

Keep the `export`s: the tests need them.

=== starter ===

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-profile-card',
  template: `
    <!-- your template here -->
  `,
})
export class ProfileCard {
  // your properties here
}

@Component({
  selector: 'app-root',
  template: `<h1>Team</h1>`,
})
export class App {}
```

=== solution ===

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-profile-card',
  template: `
    <h2>{{ firstName }} {{ lastName }}</h2>
    <p class="skills">{{ skills }} skills</p>
    <p class="initials">{{ initials() }}</p>
  `,
})
export class ProfileCard {
  firstName = 'Grace';
  lastName = 'Hopper';
  skills = 3;

  initials() {
    return this.firstName[0] + this.lastName[0];
  }
}

@Component({
  selector: 'app-root',
  imports: [ProfileCard],
  template: `
    <h1>Team</h1>
    <app-profile-card />
  `,
})
export class App {}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  test('The <h2> shows the full name', async () => {
    const h = await mount(mod.ProfileCard);
    expect(h.text('h2')).toBe('Grace Hopper');
  });
  test('The number of skills is displayed', async () => {
    const h = await mount(mod.ProfileCard);
    expect(h.text('p.skills')).toBe('3 skills');
  });
  test('initials() returns "GH" and it is displayed', async () => {
    const h = await mount(mod.ProfileCard);
    expect(typeof h.instance.initials).toBe('function');
    expect(h.instance.initials()).toBe('GH');
    expect(h.text('p.initials')).toBe('GH');
  });
  test('Initials follow the data', async () => {
    const h = await mount(mod.ProfileCard);
    h.instance.firstName = 'Alan';
    h.instance.lastName = 'Turing';
    h.ref.changeDetectorRef.detectChanges();
    expect(h.text('p.initials')).toBe('AT');
  });
  test('App displays <app-profile-card>', async () => {
    const h = await mount(mod.App);
    expect(h.q('app-profile-card')).toBeTruthy();
    expect(h.text('app-profile-card h2')).toBe('Grace Hopper');
  });
}
```

=== preview: App ===

=== hints ===
- Full name: two interpolations side by side, `{{ firstName }} {{ lastName }}`.
- `this.firstName[0]` gives the first letter of a string.
- `imports: [ProfileCard]` in the `@Component` of `App`.
