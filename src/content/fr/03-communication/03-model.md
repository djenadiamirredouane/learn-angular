# Two-way binding : model()

Certains composants modifient une valeur **et** doivent la renvoyer au parent : un interrupteur, un champ de saisie personnalisé, un sélecteur… On pourrait combiner un `input` `value` et un `output` `valueChange`. Angular le fait pour toi avec `model()`.

```ts
import { Component, model } from '@angular/core';

@Component({
  selector: 'app-toggle',
  template: `
    <button [class.on]="checked()" (click)="checked.set(!checked())">
      {{ checked() ? 'ON' : 'OFF' }}
    </button>
  `,
})
export class Toggle {
  readonly checked = model(false);     // ModelSignal<boolean> : lisible ET modifiable
}
```

Côté parent, la syntaxe **« banana in a box »** `[( )]` relie les deux sens :

```ts
@Component({
  imports: [Toggle],
  template: `
    <app-toggle [(checked)]="notifications" />
    <p>Notifications : {{ notifications() }}</p>
  `,
})
export class SettingsPage {
  readonly notifications = signal(true);
}
```

### Ce qui se passe

`[(checked)]="notifications"` est un raccourci pour :

```html
<app-toggle [checked]="notifications()" (checkedChange)="notifications.set($event)" />
```

- `model()` crée automatiquement un **input** `checked` et un **output** `checkedChange`.
- Quand l'enfant fait `checked.set(...)`, la valeur locale change **et** l'événement est émis vers le parent.
- Si on passe un **signal** au `[( )]`, Angular le met à jour directement. Note qu'on écrit `notifications`, sans parenthèses.

### input ou model ?

- `input()` : l'enfant affiche une donnée qu'il ne modifie pas. C'est le cas le plus fréquent.
- `model()` : l'enfant **édite** la valeur (contrôles de formulaire maison, onglets actifs, panneau ouvert ou fermé…).

=== quiz ===

? À quoi équivaut `<app-x [(value)]="v" />` quand `v` est un signal ?
- [ ] `<app-x [value]="v" />` uniquement
- [x] `<app-x [value]="v()" (valueChange)="v.set($event)" />`
- [ ] `<app-x (value)="v.set($event)" />`
> Le two-way binding combine un property binding et un event binding nommé `<nom>Change`.

? `readonly open = model(false)` crée côté composant…
- [ ] Un input `open` uniquement
- [x] Un input `open` et un output `openChange`
- [ ] Un output `open` uniquement
> C'est ce couple input + output `xxxChange` qui rend possible la syntaxe `[(open)]`.

? Dans quel cas `model()` est-il plus adapté que `input()` ?
- [ ] Un composant qui affiche le nom d'un utilisateur
- [x] Un composant d'onglets qui change l'onglet actif et doit en informer le parent
- [ ] Un composant qui reçoit une liste de produits à afficher
> `model()` convient quand l'enfant modifie la valeur et que le parent doit rester synchronisé.

=== exercise: Compteur de quantité ===

1. Crée `QuantityInput` :
   - `value` : un `model` (nombre, `1` par défaut)
   - inputs `min` (`1` par défaut) et `max` (`10` par défaut)
   - boutons `.minus` et `.plus` qui décrémentent ou incrémentent `value`, **sans dépasser** `min` / `max`
   - `.minus` est désactivé quand on est au minimum, `.plus` quand on est au maximum
   - `<span class="value">` affiche la valeur
2. `ProductLine` (parent) :
   - signal `qty` (valeur `2`) et prix unitaire `price = 15`
   - affiche `<app-quantity-input [(value)]="qty" [max]="5" />`
   - affiche `<p class="total">Total : 30 €</p>`, mis à jour selon `qty`

=== starter ===

```ts
import { Component, input, model, signal, computed } from '@angular/core';

@Component({
  selector: 'app-quantity-input',
  template: `
    <button class="minus">−</button>
    <span class="value">?</span>
    <button class="plus">+</button>
  `,
})
export class QuantityInput {
}

@Component({
  selector: 'app-product-line',
  template: `<p class="total">Total : ? €</p>`,
})
export class ProductLine {
  readonly price = 15;
}
```

=== solution ===

```ts
import { Component, input, model, signal, computed } from '@angular/core';

@Component({
  selector: 'app-quantity-input',
  template: `
    <button class="minus" [disabled]="value() <= min()" (click)="change(-1)">−</button>
    <span class="value">{{ value() }}</span>
    <button class="plus" [disabled]="value() >= max()" (click)="change(1)">+</button>
  `,
})
export class QuantityInput {
  readonly value = model(1);
  readonly min = input(1);
  readonly max = input(10);

  change(delta: number) {
    this.value.update((v) => Math.min(this.max(), Math.max(this.min(), v + delta)));
  }
}

@Component({
  selector: 'app-product-line',
  imports: [QuantityInput],
  template: `
    <app-quantity-input [(value)]="qty" [max]="5" />
    <p class="total">Total : {{ total() }} €</p>
  `,
})
export class ProductLine {
  readonly price = 15;
  readonly qty = signal(2);
  readonly total = computed(() => this.qty() * this.price);
}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  test('QuantityInput affiche 1 par défaut', async () => {
    const h = await mount(mod.QuantityInput);
    expect(h.text('.value')).toBe('1');
  });
  test('+ et − modifient la valeur', async () => {
    const h = await mount(mod.QuantityInput, { inputs: { value: 3 } });
    await h.click('.plus');
    expect(h.text('.value')).toBe('4');
    await h.click('.minus');
    await h.click('.minus');
    expect(h.text('.value')).toBe('2');
  });
  test('Les bornes sont respectées et les boutons désactivés', async () => {
    const h = await mount(mod.QuantityInput, { inputs: { value: 2, min: 2, max: 3 } });
    expect(h.q('.minus').disabled).toBe(true);
    await h.click('.plus');
    expect(h.text('.value')).toBe('3');
    expect(h.q('.plus').disabled).toBe(true);
    h.instance.change?.(5);
    await h.stable();
    expect(h.text('.value')).toBe('3');
  });
  test('value est un model (émet valueChange)', async () => {
    const h = await mount(mod.QuantityInput);
    const emitted = [];
    h.instance.value.subscribe((v) => emitted.push(v));
    await h.click('.plus');
    expect(emitted).toEqual([2]);
  });
  test('ProductLine : two-way binding avec le parent', async () => {
    const h = await mount(mod.ProductLine);
    expect(h.text('.value')).toBe('2');
    expect(h.text('.total')).toBe('Total : 30 €');
    await h.click('.plus');
    expect(h.instance.qty()).toBe(3);
    expect(h.text('.total')).toBe('Total : 45 €');
  });
  test('ProductLine limite à 5', async () => {
    const h = await mount(mod.ProductLine);
    for (let i = 0; i < 5; i++) await h.click('.plus');
    expect(h.instance.qty()).toBe(5);
    expect(h.q('.plus').disabled).toBe(true);
  });
}
```

=== preview: ProductLine ===

=== hints ===
- `readonly value = model(1);` : on le modifie avec `this.value.update(...)`.
- Borner : `Math.min(this.max(), Math.max(this.min(), v + delta))`.
- Côté parent : `[(value)]="qty"`, sans parenthèses après `qty`.
