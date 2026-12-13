# Reactive forms

Angular offers two approaches: *template-driven* forms (`ngModel`), simple for an isolated field, and **reactive forms**, where the form model is defined **in the class**. Reactive forms are more explicit, typed and testable. They are the standard for any non-trivial form.

```ts
import { Component, inject } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()">
      <input formControlName="email" type="email" />
      @if (form.controls.email.touched && form.controls.email.hasError('required')) {
        <small>Email is required</small>
      }
      <input formControlName="password" type="password" />
      <button [disabled]="form.invalid">Sign in</button>
    </form>
  `,
})
export class Login {
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  submit() {
    if (this.form.invalid) return;
    const { email, password } = this.form.getRawValue();   // typed: { email: string; password: string }
  }
}
```

### Building blocks

- **`FormControl`**: one field (value + validity + state).
- **`FormGroup`**: an object of controls. `[formGroup]` binds it to the `<form>`, `formControlName` binds each `<input>`.
- **`FormBuilder`** (`fb.group`, `fb.control`, `fb.array`): shortcuts to create them. With **`.nonNullable`**, `reset()` goes back to the initial value instead of `null`, and types are simpler.

### Useful states

| Property | Meaning |
|---|---|
| `valid` / `invalid` | validators pass or not |
| `touched` | the field has lost focus at least once |
| `dirty` | the user changed the value |
| `errors` / `hasError('required')` | error details |
| `value` / `getRawValue()` | the value (`getRawValue` includes disabled fields) |

Showing an error **only after `touched`** avoids shouting at the user before they've even started typing.

### Built-in validators

`Validators.required`, `email`, `minLength(n)`, `maxLength(n)`, `min(n)`, `max(n)`, `pattern(/regex/)`.

### Reading and writing from code

```ts
this.form.controls.email.setValue('a@b.com');
this.form.patchValue({ email: 'a@b.com' });   // partial
this.form.reset();
this.form.controls.email.valueChanges.subscribe((v) => …);   // Observable
```

=== quiz ===

? What does the `formControlName="email"` directive bind?
- [ ] An input to an `email` signal
- [x] An input to the `email` control of the parent `FormGroup` (`[formGroup]`)
- [ ] An input to an `email` property of the class
> `formControlName` looks up the control by name in the group bound with `[formGroup]`.

? Why make an error message depend on `touched`?
- [ ] Because `errors` is empty before `touched`
- [x] So the error isn't shown before the user has interacted with the field
- [ ] It's required for validation to work
> The empty field is invalid from the start, but you wait until the user leaves it to tell them.

? With `inject(FormBuilder).nonNullable`, what does `control.reset()` do?
- [ ] Sets the value to `null`
- [x] Restores the declared initial value
- [ ] Removes the control
> That's the point of `nonNullable`: a clean reset and types without `| null`.

? Which module must you import to use `[formGroup]`?
- [ ] `FormsModule`
- [x] `ReactiveFormsModule`
- [ ] `CommonModule`
> `FormsModule` is for template-driven forms (`ngModel`).

=== exercise: Sign-up form ===

Create the `SignupForm`:

1. A `FormGroup` `form` with:
   - `name`: required, at least 2 characters
   - `email`: required, valid email
   - `age`: number, required, **18 minimum** (initial value `18`)
2. Template: one `<input>` per field (`formControlName`), and a `submit` button **disabled while the form is invalid**.
3. Under `name`, a `<small class="name-error">` shown **only** if the field is `touched` and invalid, with the text:
   - `Name is required` (`required` error)
   - `At least 2 characters` (`minlength` error)
4. On submit (`ngSubmit`), push `form.getRawValue()` into the `submitted` array (already provided), then **reset** the form.

=== starter ===

```ts
import { Component, inject } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';

@Component({
  selector: 'app-signup-form',
  imports: [ReactiveFormsModule],
  template: `
    <form>
      <label>Name <input class="name" /></label>
      <label>Email <input class="email" /></label>
      <label>Age <input class="age" type="number" /></label>
      <button type="submit">Sign up</button>
    </form>
  `,
  styles: `label { display: block; margin-bottom: 6px; } small { color: crimson; display: block; }`,
})
export class SignupForm {
  readonly submitted: unknown[] = [];
}
```

=== solution ===

```ts
import { Component, inject } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';

@Component({
  selector: 'app-signup-form',
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()">
      <label>Name <input class="name" formControlName="name" /></label>
      @let name = form.controls.name;
      @if (name.touched && name.invalid) {
        <small class="name-error">
          {{ name.hasError('required') ? 'Name is required' : 'At least 2 characters' }}
        </small>
      }
      <label>Email <input class="email" formControlName="email" /></label>
      <label>Age <input class="age" type="number" formControlName="age" /></label>
      <button type="submit" [disabled]="form.invalid">Sign up</button>
    </form>
  `,
  styles: `label { display: block; margin-bottom: 6px; } small { color: crimson; display: block; }`,
})
export class SignupForm {
  readonly submitted: unknown[] = [];
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    age: [18, [Validators.required, Validators.min(18)]],
  });

  submit() {
    if (this.form.invalid) return;
    this.submitted.push(this.form.getRawValue());
    this.form.reset();
  }
}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  const fill = async (h, name, email, age) => {
    await h.type('input.name', name);
    await h.type('input.email', email);
    await h.type('input.age', String(age));
  };
  test('The form has the right controls', async () => {
    const h = await mount(mod.SignupForm);
    const f = h.instance.form;
    expect(Object.keys(f.controls).sort()).toEqual(['age', 'email', 'name']);
    expect(f.controls.age.value).toBe(18);
  });
  test('Validation: required, minLength, email, min 18', async () => {
    const h = await mount(mod.SignupForm);
    const c = h.instance.form.controls;
    c.name.setValue('A');
    expect(c.name.hasError('minlength')).toBe(true);
    c.email.setValue('not-an-email');
    expect(c.email.hasError('email')).toBe(true);
    c.age.setValue(17);
    expect(c.age.hasError('min')).toBe(true);
    c.name.setValue('');
    expect(c.name.hasError('required')).toBe(true);
  });
  test('The button is disabled while the form is invalid', async () => {
    const h = await mount(mod.SignupForm);
    expect(h.q('button').disabled).toBe(true);
    await fill(h, 'Ada', 'ada@mail.com', 36);
    expect(h.q('button').disabled).toBe(false);
  });
  test('The name error is only shown after touched', async () => {
    const h = await mount(mod.SignupForm);
    expect(h.q('.name-error')).toBeNull();
    await h.blur('input.name');
    expect(h.text('.name-error')).toBe('Name is required');
    await h.type('input.name', 'A');
    expect(h.text('.name-error')).toBe('At least 2 characters');
    await h.type('input.name', 'Al');
    expect(h.q('.name-error')).toBeNull();
  });
  test('Submit: value stored, then reset', async () => {
    const h = await mount(mod.SignupForm);
    await fill(h, 'Ada', 'ada@mail.com', 36);
    h.q('form').dispatchEvent(new Event('submit'));
    await h.stable();
    expect(h.instance.submitted).toEqual([{ name: 'Ada', email: 'ada@mail.com', age: 36 }]);
    expect(h.instance.form.controls.name.value).toBe('');
    expect(h.instance.form.controls.age.value).toBe(18);
  });
}
```

=== preview: SignupForm ===

=== hints ===
- `inject(FormBuilder).nonNullable.group({ name: ['', [Validators.required, Validators.minLength(2)]], … })`
- `Validators.min(18)` for the age.
- `@let name = form.controls.name;` simplifies the template.
- The `minLength` error key is lowercase: `hasError('minlength')`.
