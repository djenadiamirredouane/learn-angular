# Formulaires réactifs

Angular propose deux approches : les formulaires *template-driven* (`ngModel`), simples pour un champ isolé, et les **formulaires réactifs**, où le modèle du formulaire est défini **dans la classe**. Ces derniers sont plus explicites, typés et testables. C'est le standard pour tout formulaire non trivial.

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
        <small>Email obligatoire</small>
      }
      <input formControlName="password" type="password" />
      <button [disabled]="form.invalid">Connexion</button>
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
    const { email, password } = this.form.getRawValue();   // typé : { email: string; password: string }
  }
}
```

### Les briques

- **`FormControl`** : un champ (valeur + validité + état).
- **`FormGroup`** : un objet de contrôles. `[formGroup]` le lie au `<form>`, `formControlName` lie chaque `<input>`.
- **`FormBuilder`** (`fb.group`, `fb.control`, `fb.array`) : raccourcis pour les créer. Avec **`.nonNullable`**, un `reset()` revient à la valeur initiale au lieu de `null`, et les types sont plus simples.

### États utiles

| Propriété | Sens |
|---|---|
| `valid` / `invalid` | les validateurs passent ou non |
| `touched` | le champ a perdu le focus au moins une fois |
| `dirty` | la valeur a été modifiée par l'utilisateur |
| `errors` / `hasError('required')` | le détail des erreurs |
| `value` / `getRawValue()` | la valeur (`getRawValue` inclut les champs désactivés) |

Afficher une erreur **seulement après `touched`** évite d'agresser l'utilisateur avant même qu'il ait commencé à taper.

### Validateurs intégrés

`Validators.required`, `email`, `minLength(n)`, `maxLength(n)`, `min(n)`, `max(n)`, `pattern(/regex/)`.

### Lire et écrire par le code

```ts
this.form.controls.email.setValue('a@b.fr');
this.form.patchValue({ email: 'a@b.fr' });   // partiel
this.form.reset();
this.form.controls.email.valueChanges.subscribe((v) => …);   // Observable
```

=== quiz ===

? Que relie la directive `formControlName="email"` ?
- [ ] Un input à un signal `email`
- [x] Un input au contrôle `email` du `FormGroup` parent (`[formGroup]`)
- [ ] Un input à une propriété `email` de la classe
> `formControlName` cherche le contrôle par son nom dans le groupe lié par `[formGroup]`.

? Pourquoi conditionner un message d'erreur à `touched` ?
- [ ] Parce que `errors` est vide avant `touched`
- [x] Pour ne pas afficher l'erreur avant que l'utilisateur ait interagi avec le champ
- [ ] C'est obligatoire pour que la validation fonctionne
> Le champ vide est invalide dès le départ, mais on attend que l'utilisateur l'ait quitté pour le lui signaler.

? Avec `inject(FormBuilder).nonNullable`, que fait `control.reset()` ?
- [ ] Met la valeur à `null`
- [x] Remet la valeur initiale déclarée
- [ ] Supprime le contrôle
> C'est l'intérêt de `nonNullable` : un reset propre et des types sans `| null`.

? Quel module faut-il importer pour utiliser `[formGroup]` ?
- [ ] `FormsModule`
- [x] `ReactiveFormsModule`
- [ ] `CommonModule`
> `FormsModule` sert aux formulaires template-driven (`ngModel`).

=== exercise: Formulaire d'inscription ===

Crée le formulaire `SignupForm` :

1. Un `FormGroup` `form` avec :
   - `name` : obligatoire, 2 caractères minimum
   - `email` : obligatoire, email valide
   - `age` : nombre, obligatoire, **18 minimum** (valeur initiale `18`)
2. Template : un `<input>` par champ (`formControlName`), un bouton `submit` **désactivé tant que le formulaire est invalide**.
3. Sous `name`, un `<small class="name-error">` qui s'affiche **seulement** si le champ est `touched` et invalide, avec le texte :
   - `Nom obligatoire` (erreur `required`)
   - `2 caractères minimum` (erreur `minlength`)
4. À la soumission (`ngSubmit`), ajoute `form.getRawValue()` au tableau `submitted` (déjà fourni), puis **réinitialise** le formulaire.

=== starter ===

```ts
import { Component, inject } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';

@Component({
  selector: 'app-signup-form',
  imports: [ReactiveFormsModule],
  template: `
    <form>
      <label>Nom <input class="name" /></label>
      <label>Email <input class="email" /></label>
      <label>Âge <input class="age" type="number" /></label>
      <button type="submit">S'inscrire</button>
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
      <label>Nom <input class="name" formControlName="name" /></label>
      @let name = form.controls.name;
      @if (name.touched && name.invalid) {
        <small class="name-error">
          {{ name.hasError('required') ? 'Nom obligatoire' : '2 caractères minimum' }}
        </small>
      }
      <label>Email <input class="email" formControlName="email" /></label>
      <label>Âge <input class="age" type="number" formControlName="age" /></label>
      <button type="submit" [disabled]="form.invalid">S'inscrire</button>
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
  test('Le formulaire a les bons contrôles', async () => {
    const h = await mount(mod.SignupForm);
    const f = h.instance.form;
    expect(Object.keys(f.controls).sort()).toEqual(['age', 'email', 'name']);
    expect(f.controls.age.value).toBe(18);
  });
  test('Validations : required, minLength, email, min 18', async () => {
    const h = await mount(mod.SignupForm);
    const c = h.instance.form.controls;
    c.name.setValue('A');
    expect(c.name.hasError('minlength')).toBe(true);
    c.email.setValue('pas-un-email');
    expect(c.email.hasError('email')).toBe(true);
    c.age.setValue(17);
    expect(c.age.hasError('min')).toBe(true);
    c.name.setValue('');
    expect(c.name.hasError('required')).toBe(true);
  });
  test('Le bouton est désactivé tant que le formulaire est invalide', async () => {
    const h = await mount(mod.SignupForm);
    expect(h.q('button').disabled).toBe(true);
    await fill(h, 'Ada', 'ada@mail.fr', 36);
    expect(h.q('button').disabled).toBe(false);
  });
  test('Erreur du nom affichée seulement après touched', async () => {
    const h = await mount(mod.SignupForm);
    expect(h.q('.name-error')).toBeNull();
    await h.blur('input.name');
    expect(h.text('.name-error')).toBe('Nom obligatoire');
    await h.type('input.name', 'A');
    expect(h.text('.name-error')).toBe('2 caractères minimum');
    await h.type('input.name', 'Al');
    expect(h.q('.name-error')).toBeNull();
  });
  test('Soumission : valeur enregistrée puis reset', async () => {
    const h = await mount(mod.SignupForm);
    await fill(h, 'Ada', 'ada@mail.fr', 36);
    h.q('form').dispatchEvent(new Event('submit'));
    await h.stable();
    expect(h.instance.submitted).toEqual([{ name: 'Ada', email: 'ada@mail.fr', age: 36 }]);
    expect(h.instance.form.controls.name.value).toBe('');
    expect(h.instance.form.controls.age.value).toBe(18);
  });
}
```

=== preview: SignupForm ===

=== hints ===
- `inject(FormBuilder).nonNullable.group({ name: ['', [Validators.required, Validators.minLength(2)]], … })`
- `Validators.min(18)` pour l'âge.
- `@let name = form.controls.name;` simplifie le template.
- Le nom de l'erreur `minLength` est en minuscules : `hasError('minlength')`.
