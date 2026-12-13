# Validateurs personnalisés et FormArray

### Un validateur = une fonction

Un validateur reçoit un contrôle et renvoie `null` si tout va bien, sinon un **objet d'erreurs** :

```ts
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const noSpaces: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  /\s/.test(control.value ?? '') ? { noSpaces: true } : null;

// Avec paramètre : une fonction qui RENVOIE un validateur
export function forbidden(words: string[]): ValidatorFn {
  return (control) =>
    words.includes(String(control.value).toLowerCase()) ? { forbidden: { value: control.value } } : null;
}
```

```ts
username: ['', [Validators.required, noSpaces, forbidden(['admin', 'root'])]]
```

### Validateur de groupe : comparer deux champs

Un validateur placé sur le **groupe** voit tous les champs. C'est le cas classique de la confirmation de mot de passe :

```ts
export const passwordsMatch: ValidatorFn = (group) => {
  const { password, confirm } = group.value;
  return password === confirm ? null : { mismatch: true };
};

form = this.fb.group(
  { password: [''], confirm: [''] },
  { validators: passwordsMatch },        // ← 2e argument de group()
);
```

L'erreur est alors sur le groupe : `form.hasError('mismatch')`.

### FormArray : une liste dynamique de champs

Pour un nombre variable de champs (plusieurs téléphones, des lignes de facture…) :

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
<button type="button" (click)="addPhone()">+ Téléphone</button>
```

> ⚠️ Dans un `<form>`, un `<button>` est de type `submit` par défaut. Pour les boutons d'ajout ou de suppression, mets **`type="button"`**, sinon tu soumets le formulaire.

=== quiz ===

? Que doit renvoyer un validateur quand la valeur est valide ?
- [ ] `true`
- [x] `null`
- [ ] `{}`
- [ ] `undefined` ou `false`
> `null` signifie « aucune erreur ». Un objet, même vide, est considéré comme une erreur.

? Où placer un validateur qui vérifie que `password` et `confirm` sont égaux ?
- [ ] Sur le contrôle `confirm`
- [x] Sur le `FormGroup` qui contient les deux champs
- [ ] Dans le template
> Le validateur de groupe a accès à toutes les valeurs du groupe.

? Pourquoi `type="button"` sur le bouton « + Téléphone » ?
- [ ] Pour le style
- [x] Sinon c'est un bouton `submit` qui déclenche la soumission du formulaire
- [ ] Parce que `FormArray` l'exige
> Dans un `<form>`, le type par défaut d'un bouton est `submit`.

=== exercise: Création de compte avancée ===

1. Écris un validateur `strongPassword` (contrôle) qui exige **au moins 8 caractères, une majuscule et un chiffre**. En cas d'échec, il renvoie `{ weakPassword: true }`.
2. Écris un validateur de groupe `passwordsMatch` qui renvoie `{ mismatch: true }` si `password !== confirm`.
3. `AccountForm.form` contient :
   - `password` (validateur `strongPassword`) et `confirm`, avec le validateur de groupe `passwordsMatch`
   - `tags` : un `FormArray` de contrôles texte, **vide** au départ
4. Méthodes `addTag()` (ajoute un contrôle vide **obligatoire**) et `removeTag(i)`.
5. Template :
   - `<p class="mismatch">Les mots de passe ne correspondent pas</p>` affiché **seulement** si le groupe a l'erreur `mismatch` et que `confirm` a été modifié (`dirty`)
   - un bouton `.add-tag` et, pour chaque tag, un `<input class="tag">` avec un bouton `.remove-tag`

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
      <input class="password" type="password" placeholder="Mot de passe" />
      <input class="confirm" type="password" placeholder="Confirmation" />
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
      <input class="password" type="password" placeholder="Mot de passe" formControlName="password" />
      <input class="confirm" type="password" placeholder="Confirmation" formControlName="confirm" />
      @if (form.hasError('mismatch') && form.controls.confirm.dirty) {
        <p class="mismatch">Les mots de passe ne correspondent pas</p>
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
  test('Le formulaire utilise les validateurs', async () => {
    const h = await mount(mod.AccountForm);
    const f = h.instance.form;
    f.controls.password.setValue('faible');
    expect(f.controls.password.hasError('weakPassword')).toBe(true);
    f.controls.password.setValue('Solide123');
    f.controls.confirm.setValue('Autre123');
    expect(f.hasError('mismatch')).toBe(true);
    f.controls.confirm.setValue('Solide123');
    expect(f.valid).toBe(true);
  });
  test('Message mismatch seulement après saisie dans confirm', async () => {
    const h = await mount(mod.AccountForm);
    await h.type('input.password', 'Solide123');
    expect(h.q('.mismatch')).toBeNull();
    await h.type('input.confirm', 'Solide12');
    expect(h.q('.mismatch')).toBeTruthy();
    await h.type('input.confirm', 'Solide123');
    expect(h.q('.mismatch')).toBeNull();
  });
  test('FormArray de tags : ajout, saisie, suppression', async () => {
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
  test('Un tag vide rend le formulaire invalide', async () => {
    const h = await mount(mod.AccountForm);
    const f = h.instance.form;
    f.patchValue({ password: 'Solide123', confirm: 'Solide123' });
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
- `tags: this.fb.array<string>([])`, puis `this.tags.push(this.fb.control('', Validators.required))`.
- Dans le template : `<div formArrayName="tags">` et `[formControlName]="i"`.
