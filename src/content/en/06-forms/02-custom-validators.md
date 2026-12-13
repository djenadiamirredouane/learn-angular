# Custom validators and FormArray

### A validator = a function

A validator receives a control and returns `null` if everything is fine, otherwise an **errors object**:

```ts
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const noSpaces: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  /\s/.test(control.value ?? '') ? { noSpaces: true } : null;

// With a parameter: a function that RETURNS a validator
export function forbidden(words: string[]): ValidatorFn {
  return (control) =>
    words.includes(String(control.value).toLowerCase()) ? { forbidden: { value: control.value } } : null;
}
```

```ts
username: ['', [Validators.required, noSpaces, forbidden(['admin', 'root'])]]
```

### Group validator: comparing two fields

A validator placed on the **group** sees every field. The classic case is password confirmation:

```ts
export const passwordsMatch: ValidatorFn = (group) => {
  const { password, confirm } = group.value;
  return password === confirm ? null : { mismatch: true };
};

form = this.fb.group(
  { password: [''], confirm: [''] },
  { validators: passwordsMatch },        // ← 2nd argument of group()
);
```

The error then lives on the group: `form.hasError('mismatch')`.

### FormArray: a dynamic list of fields

For a variable number of fields (several phone numbers, invoice lines…):

```ts
form = this.fb.group({
  phones: this.fb.array([this.fb.control('')]),
});

get phones() { return this.form.controls.phones; }

addPhone() { this.phones.push(this.fb.control('')); }
removePhone(i: number) { this.phones.removeAt(i); }
```

```html
<div formArrayName="phones">
  @for (ctrl of phones.controls; track ctrl; let i = $index) {
    <input [formControlName]="i" />
    <button type="button" (click)="removePhone(i)">✕</button>
  }
</div>
<button type="button" (click)="addPhone()">+ Phone</button>
```

> ⚠️ Inside a `<form>`, a `<button>` is of type `submit` by default. For add/remove buttons, set **`type="button"`**, otherwise you submit the form.

=== quiz ===

? What must a validator return when the value is valid?
- [ ] `true`
- [x] `null`
- [ ] `{}`
- [ ] `undefined` or `false`
> `null` means "no error". Any object, even empty, is considered an error.

? Where do you put a validator that checks `password` and `confirm` are equal?
- [ ] On the `confirm` control
- [x] On the `FormGroup` containing both fields
- [ ] In the template
> A group validator has access to all the group's values.

? Why `type="button"` on the "+ Phone" button?
- [ ] For styling
- [x] Otherwise it's a `submit` button that submits the form
- [ ] Because `FormArray` requires it
> Inside a `<form>`, a button's default type is `submit`.

=== exercise: Advanced account creation ===

1. Write a `strongPassword` validator (control) requiring **at least 8 characters, one uppercase letter and one digit**. On failure it returns `{ weakPassword: true }`.
2. Write a `passwordsMatch` group validator returning `{ mismatch: true }` if `password !== confirm`.
3. `AccountForm.form` contains:
   - `password` (`strongPassword` validator) and `confirm`, with the `passwordsMatch` group validator
   - `tags`: a `FormArray` of text controls, **empty** at start
4. Methods `addTag()` (adds an empty **required** control) and `removeTag(i)`.
5. Template:
   - `<p class="mismatch">Passwords do not match</p>` shown **only** if the group has the `mismatch` error and `confirm` has been changed (`dirty`)
   - an `.add-tag` button and, for each tag, an `<input class="tag">` with a `.remove-tag` button

=== starter ===

```ts
import { Component, inject } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators, ValidatorFn } from '@angular/forms';

export const strongPassword: ValidatorFn = (control) => null;

export const passwordsMatch: ValidatorFn = (group) => null;

@Component({
  selector: 'app-account-form',
  imports: [ReactiveFormsModule],
  template: `
    <form>
      <input class="password" type="password" placeholder="Password" />
      <input class="confirm" type="password" placeholder="Confirm" />
      <h4>Tags</h4>
      <button type="button" class="add-tag">+ Tag</button>
    </form>
  `,
  styles: `input { display: block; margin: 4px 0; } .mismatch { color: crimson; }`,
})
export class AccountForm {
}
```

=== solution ===

```ts
import { Component, inject } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators, ValidatorFn } from '@angular/forms';

export const strongPassword: ValidatorFn = (control) => {
  const value: string = control.value ?? '';
  const ok = value.length >= 8 && /[A-Z]/.test(value) && /\d/.test(value);
  return ok ? null : { weakPassword: true };
};

export const passwordsMatch: ValidatorFn = (group) => {
  const { password, confirm } = group.value;
  return password === confirm ? null : { mismatch: true };
};

@Component({
  selector: 'app-account-form',
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="form">
      <input class="password" type="password" placeholder="Password" formControlName="password" />
      <input class="confirm" type="password" placeholder="Confirm" formControlName="confirm" />
      @if (form.hasError('mismatch') && form.controls.confirm.dirty) {
        <p class="mismatch">Passwords do not match</p>
      }
      <h4>Tags</h4>
      <div formArrayName="tags">
        @for (tag of tags.controls; track tag; let i = $index) {
          <div>
            <input class="tag" [formControlName]="i" />
            <button type="button" class="remove-tag" (click)="removeTag(i)">✕</button>
          </div>
        }
      </div>
      <button type="button" class="add-tag" (click)="addTag()">+ Tag</button>
    </form>
  `,
  styles: `input { display: block; margin: 4px 0; } .mismatch { color: crimson; }`,
})
export class AccountForm {
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly form = this.fb.group(
    {
      password: ['', strongPassword],
      confirm: [''],
      tags: this.fb.array<string>([]),
    },
    { validators: passwordsMatch },
  );

  get tags() {
    return this.form.controls.tags;
  }

  addTag() {
    this.tags.push(this.fb.control('', Validators.required));
  }

  removeTag(i: number) {
    this.tags.removeAt(i);
  }
}
```

=== tests ===

```js
async ({ test, expect, mount, mod, lib }) => {
  const { FormControl, FormGroup } = lib.forms;
  test('strongPassword', () => {
    const v = (s) => mod.strongPassword(new FormControl(s));
    expect(v('abc')).toEqual({ weakPassword: true });
    expect(v('abcdefgh')).toEqual({ weakPassword: true });
    expect(v('Abcdefgh')).toEqual({ weakPassword: true });
    expect(v('abcdefg1')).toEqual({ weakPassword: true });
    expect(v('Abcdefg1')).toBe(null);
  });
  test('passwordsMatch', () => {
    const g = (a, b) => mod.passwordsMatch(new FormGroup({ password: new FormControl(a), confirm: new FormControl(b) }));
    expect(g('Abcdefg1', 'Abcdefg1')).toBe(null);
    expect(g('Abcdefg1', 'x')).toEqual({ mismatch: true });
  });
  test('The form uses the validators', async () => {
    const h = await mount(mod.AccountForm);
    const f = h.instance.form;
    f.controls.password.setValue('weak');
    expect(f.controls.password.hasError('weakPassword')).toBe(true);
    f.controls.password.setValue('Strong123');
    f.controls.confirm.setValue('Other123');
    expect(f.hasError('mismatch')).toBe(true);
    f.controls.confirm.setValue('Strong123');
    expect(f.valid).toBe(true);
  });
  test('Mismatch message only after typing in confirm', async () => {
    const h = await mount(mod.AccountForm);
    await h.type('input.password', 'Strong123');
    expect(h.q('.mismatch')).toBeNull();
    await h.type('input.confirm', 'Strong12');
    expect(h.q('.mismatch')).toBeTruthy();
    await h.type('input.confirm', 'Strong123');
    expect(h.q('.mismatch')).toBeNull();
  });
  test('Tags FormArray: add, type, remove', async () => {
    const h = await mount(mod.AccountForm);
    expect(h.instance.form.controls.tags.length).toBe(0);
    await h.click('.add-tag');
    await h.click('.add-tag');
    expect(h.qa('input.tag')).toHaveLength(2);
    const inputs = h.qa('input.tag');
    inputs[1].value = 'angular';
    inputs[1].dispatchEvent(new Event('input'));
    await h.stable();
    expect(h.instance.form.controls.tags.value).toEqual(['', 'angular']);
    await h.click('.remove-tag');
    expect(h.instance.form.controls.tags.value).toEqual(['angular']);
  });
  test('An empty tag makes the form invalid', async () => {
    const h = await mount(mod.AccountForm);
    const f = h.instance.form;
    f.patchValue({ password: 'Strong123', confirm: 'Strong123' });
    expect(f.valid).toBe(true);
    await h.click('.add-tag');
    expect(f.valid).toBe(false);
  });
}
```

=== preview: AccountForm ===

=== hints ===
- `/[A-Z]/.test(value) && /\d/.test(value)`
- `this.fb.group({ … }, { validators: passwordsMatch })`
- `tags: this.fb.array<string>([])`, then `this.tags.push(this.fb.control('', Validators.required))`.
- In the template: `<div formArrayName="tags">` and `[formControlName]="i"`.
