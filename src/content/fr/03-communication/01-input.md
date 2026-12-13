# Entrées : input()

Un composant réutilisable reçoit ses données de son **parent** via des *inputs*. Depuis Angular 17+, on les déclare avec la fonction `input()`, qui renvoie un **signal en lecture seule**.

```ts
import { Component, input, computed } from '@angular/core';

@Component({
  selector: 'app-avatar',
  template: `<img [src]="url()" [alt]="name()" [width]="size()" /> {{ initials() }}`,
})
export class Avatar {
  readonly name = input.required<string>();   // obligatoire
  readonly url = input('');                   // optionnel, valeur par défaut ''
  readonly size = input(48);                  // type déduit : number
  readonly initials = computed(() => this.name().split(' ').map((p) => p[0]).join(''));
}
```

Côté parent :

```html
<app-avatar name="Ada Lovelace" />                    <!-- chaîne statique -->
<app-avatar [name]="user.name" [size]="96" />          <!-- expression -->
```

### Points clés

- On **lit** un input comme un signal : `this.name()`. On ne peut **pas** le modifier depuis l'enfant (pas de `set`) : la donnée appartient au parent.
- `input.required<T>()` : erreur de compilation si le parent oublie de le fournir.
- Comme c'est un signal, un `computed` basé sur un input se met à jour tout seul quand le parent change la valeur. Pas besoin de `ngOnChanges`.

### Transformations

`transform` convertit la valeur reçue. Angular fournit des transformations prêtes à l'emploi :

```ts
import { booleanAttribute, numberAttribute } from '@angular/core';

readonly disabled = input(false, { transform: booleanAttribute });
readonly max = input(10, { transform: numberAttribute });
```

```html
<app-slider disabled max="20" />   <!-- disabled → true, max → 20 (nombre) -->
```

### Alias

`input('', { alias: 'label' })` expose l'input sous un autre nom côté parent. À utiliser rarement, car un nom identique des deux côtés est plus lisible.

> 💡 L'ancienne syntaxe `@Input() name!: string;` existe toujours, mais `input()` s'intègre directement avec les signals (`computed`, `effect`).

=== quiz ===

? Comment un composant enfant lit-il la valeur de `readonly title = input('')` ?
- [ ] `this.title`
- [x] `this.title()`
- [ ] `this.title.value`
- [ ] `this.inputs.title`
> `input()` renvoie un signal : on l'appelle pour le lire.

? L'enfant peut-il faire `this.title.set('x')` sur un `input()` ?
- [ ] Oui, et le parent est prévenu
- [ ] Oui, mais le parent ne le voit pas
- [x] Non, un input est un signal en lecture seule
> Le flux de données est unidirectionnel : parent → enfant. Pour remonter une info, on utilise un output (section suivante) ou `model()`.

? Que se passe-t-il si un parent utilise `<app-avatar />` alors que `name = input.required<string>()` ?
- [x] Erreur à la compilation du template
- [ ] `name()` vaut `''`
- [ ] `name()` vaut `undefined` sans erreur
> `required` est vérifié par le compilateur Angular.

? Avec `disabled = input(false, { transform: booleanAttribute })`, que vaut `disabled()` pour `<app-btn disabled />` ?
- [x] `true`
- [ ] `''`
- [ ] `false`
- [ ] `'disabled'`
> Un attribut présent sans valeur donne la chaîne vide `''`, que `booleanAttribute` convertit en `true`.

=== exercise: Barre de progression ===

Crée un composant `ProgressBar` réutilisable, puis utilise-le.

1. Inputs de `ProgressBar` :
   - `value` : **obligatoire**, un nombre
   - `max` : optionnel, `100` par défaut, avec `transform: numberAttribute`
   - `label` : optionnel, `''` par défaut
2. `percent` : un `computed` qui renvoie le pourcentage **arrondi** (`Math.round`), limité entre 0 et 100.
3. Template de `ProgressBar` :
   - `<div class="bar"><div class="fill" [style.width.%]="percent()"></div></div>`
   - `<span class="text">Upload : 42 %</span>` → le label, deux-points, le pourcentage. Si le label est vide : `42 %` seulement.
4. `Dashboard` affiche deux barres : `<app-progress-bar label="Disque" [value]="used" max="500" />` et une sans label avec `[value]="cpu"`.

=== starter ===

```ts
import { Component, input, computed, numberAttribute } from '@angular/core';

@Component({
  selector: 'app-progress-bar',
  template: ``,
  styles: `
    .bar { height: 10px; background: #eee; border-radius: 5px; overflow: hidden; width: 200px; }
    .fill { height: 100%; background: linear-gradient(90deg, #dd0031, #c3002f); }
  `,
})
export class ProgressBar {
}

@Component({
  selector: 'app-dashboard',
  template: ``,
})
export class Dashboard {
  used = 125;
  cpu = 64;
}
```

=== solution ===

```ts
import { Component, input, computed, numberAttribute } from '@angular/core';

@Component({
  selector: 'app-progress-bar',
  template: `
    <div class="bar"><div class="fill" [style.width.%]="percent()"></div></div>
    <span class="text">{{ label() ? label() + ' : ' : '' }}{{ percent() }} %</span>
  `,
  styles: `
    .bar { height: 10px; background: #eee; border-radius: 5px; overflow: hidden; width: 200px; }
    .fill { height: 100%; background: linear-gradient(90deg, #dd0031, #c3002f); }
  `,
})
export class ProgressBar {
  readonly value = input.required<number>();
  readonly max = input(100, { transform: numberAttribute });
  readonly label = input('');
  readonly percent = computed(() =>
    Math.min(100, Math.max(0, Math.round((this.value() / this.max()) * 100))),
  );
}

@Component({
  selector: 'app-dashboard',
  imports: [ProgressBar],
  template: `
    <app-progress-bar label="Disque" [value]="used" max="500" />
    <app-progress-bar [value]="cpu" />
  `,
})
export class Dashboard {
  used = 125;
  cpu = 64;
}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  test('percent est calculé et arrondi', async () => {
    const h = await mount(mod.ProgressBar, { inputs: { value: 1, max: 3 } });
    expect(h.instance.percent()).toBe(33);
  });
  test('max vaut 100 par défaut', async () => {
    const h = await mount(mod.ProgressBar, { inputs: { value: 42 } });
    expect(h.instance.percent()).toBe(42);
    expect(h.text('.text')).toBe('42 %');
  });
  test('Le pourcentage est borné entre 0 et 100', async () => {
    const h = await mount(mod.ProgressBar, { inputs: { value: 150 } });
    expect(h.instance.percent()).toBe(100);
    await h.setInput('value', -5);
    expect(h.instance.percent()).toBe(0);
  });
  test('Le label est affiché devant le pourcentage', async () => {
    const h = await mount(mod.ProgressBar, { inputs: { value: 42, label: 'Upload' } });
    expect(h.text('.text')).toBe('Upload : 42 %');
  });
  test('La largeur de .fill suit le pourcentage', async () => {
    const h = await mount(mod.ProgressBar, { inputs: { value: 30 } });
    expect(h.q('.fill').style.width).toBe('30%');
    await h.setInput('value', 75);
    expect(h.q('.fill').style.width).toBe('75%');
  });
  test('max accepte une chaîne (numberAttribute)', async () => {
    const h = await mount(mod.ProgressBar, { inputs: { value: 50, max: '200' } });
    expect(h.instance.percent()).toBe(25);
  });
  test('Dashboard affiche les deux barres', async () => {
    const h = await mount(mod.Dashboard);
    expect(h.texts('app-progress-bar .text')).toEqual(['Disque : 25 %', '64 %']);
  });
}
```

=== preview: Dashboard ===

=== hints ===
- `readonly value = input.required<number>();`
- `[style.width.%]="percent()"` applique une largeur en pourcentage.
- Pour borner : `Math.min(100, Math.max(0, x))`.
