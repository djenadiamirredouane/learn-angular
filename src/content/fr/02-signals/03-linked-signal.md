# linkedSignal() : un état qui se réinitialise

Cas fréquent : une liste d'options et une **sélection**. L'utilisateur peut changer la sélection (c'est un état modifiable), mais quand la liste change, la sélection doit revenir à une valeur par défaut (elle dépend aussi de la liste).

- `computed` ne convient pas : on ne peut pas faire `set` dessus.
- `signal` + `effect` pour la réinitialiser fonctionne, mais c'est l'anti-pattern vu précédemment.

`linkedSignal` couvre ce cas : un signal **modifiable**, qui est **recalculé** quand sa source change.

```ts
import { signal, linkedSignal } from '@angular/core';

const shippingOptions = signal(['Standard', 'Express']);

// forme courte : recalculé à partir de la fonction quand une dépendance change
const selected = linkedSignal(() => shippingOptions()[0]);

selected();               // 'Standard'
selected.set('Express');  // l'utilisateur choisit → 'Express'
shippingOptions.set(['Retrait', 'Livraison']);
selected();               // 'Retrait' : réinitialisé car la source a changé
```

### Forme longue : garder la sélection si possible

La forme `{ source, computation }` donne accès à la **valeur précédente**, pour décider intelligemment :

```ts
const selected = linkedSignal<string[], string>({
  source: shippingOptions,
  computation: (options, previous) =>
    previous && options.includes(previous.value) ? previous.value : options[0],
});
```

`previous` contient `{ source, value }` : l'ancienne source et l'ancienne valeur du linkedSignal. Ici, si l'option choisie existe encore dans la nouvelle liste, on la garde.

### Récap des primitives

| Besoin | Outil |
|---|---|
| état modifiable indépendant | `signal` |
| valeur dérivée, lecture seule | `computed` |
| état modifiable **et** dérivé d'une source | `linkedSignal` |
| action vers l'extérieur | `effect` |

=== quiz ===

? Quelle est la différence principale entre `computed` et `linkedSignal` ?
- [ ] `linkedSignal` est plus performant
- [x] `linkedSignal` est modifiable avec `set`/`update`, `computed` est en lecture seule
- [ ] `computed` ne peut dépendre que d'un seul signal
> Les deux sont recalculés quand leurs dépendances changent, mais seul `linkedSignal` accepte des écritures manuelles.

? `sel = linkedSignal(() => opts()[0])`. On fait `sel.set('B')`, puis `opts.set([...])` avec une nouvelle liste. Que vaut `sel()` ?
- [ ] `'B'`, la valeur manuelle a priorité pour toujours
- [x] Le premier élément de la nouvelle liste
- [ ] `undefined`
> Un changement de la source relance le calcul et écrase la valeur posée manuellement.

? Dans la forme `{ source, computation }`, que contient le 2e paramètre de `computation` ?
- [ ] La nouvelle valeur de la source
- [x] `{ source, value }` précédents, ou `undefined` au premier calcul
- [ ] Le signal lui-même
> Il permet de conserver une sélection encore valide après un changement de source.

=== exercise: Sélecteur de taille ===

Une fiche produit propose plusieurs **modèles** (`products`), chacun avec ses tailles disponibles.

1. `selectedProduct` : un signal contenant l'id du produit choisi (`'tee'` au départ).
2. `sizes` : un `computed` qui renvoie les tailles du produit sélectionné.
3. `size` : un **`linkedSignal`** qui dépend de `sizes`. Quand la liste de tailles change, il **garde la taille actuelle si elle existe encore**, sinon il prend la première.
4. Template :
   - un bouton `.product-<id>` par produit (`.product-tee`, `.product-hoodie`, `.product-socks`), qui sélectionne ce produit
   - un bouton `.size` par taille disponible, qui sélectionne la taille au clic et porte la classe `selected` si c'est la taille choisie
   - `<p class="choice">Taille choisie : M</p>`

=== starter ===

```ts
import { Component, signal, computed, linkedSignal } from '@angular/core';

type Product = { id: string; name: string; sizes: string[] };

@Component({
  selector: 'app-size-picker',
  template: `
    <div>
      @for (p of products; track p.id) {
        <button [class]="'product-' + p.id">{{ p.name }}</button>
      }
    </div>
    <div>
      <!-- tailles -->
    </div>
    <p class="choice">Taille choisie : ?</p>
  `,
  styles: `.size.selected { background: #222; color: white; }`,
})
export class SizePicker {
  readonly products: Product[] = [
    { id: 'tee', name: 'T-shirt', sizes: ['S', 'M', 'L', 'XL'] },
    { id: 'hoodie', name: 'Sweat', sizes: ['M', 'L'] },
    { id: 'socks', name: 'Chaussettes', sizes: ['36-40', '41-45'] },
  ];
}
```

=== solution ===

```ts
import { Component, signal, computed, linkedSignal } from '@angular/core';

type Product = { id: string; name: string; sizes: string[] };

@Component({
  selector: 'app-size-picker',
  template: `
    <div>
      @for (p of products; track p.id) {
        <button [class]="'product-' + p.id" (click)="selectedProduct.set(p.id)">{{ p.name }}</button>
      }
    </div>
    <div>
      @for (s of sizes(); track s) {
        <button class="size" [class.selected]="s === size()" (click)="size.set(s)">{{ s }}</button>
      }
    </div>
    <p class="choice">Taille choisie : {{ size() }}</p>
  `,
  styles: `.size.selected { background: #222; color: white; }`,
})
export class SizePicker {
  readonly products: Product[] = [
    { id: 'tee', name: 'T-shirt', sizes: ['S', 'M', 'L', 'XL'] },
    { id: 'hoodie', name: 'Sweat', sizes: ['M', 'L'] },
    { id: 'socks', name: 'Chaussettes', sizes: ['36-40', '41-45'] },
  ];

  readonly selectedProduct = signal('tee');
  readonly sizes = computed(
    () => this.products.find((p) => p.id === this.selectedProduct())?.sizes ?? [],
  );
  readonly size = linkedSignal<string[], string>({
    source: this.sizes,
    computation: (sizes, previous) =>
      previous && sizes.includes(previous.value) ? previous.value : sizes[0],
  });
}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  test('Affiche les tailles du T-shirt, S sélectionné', async () => {
    const h = await mount(mod.SizePicker);
    expect(h.texts('.size')).toEqual(['S', 'M', 'L', 'XL']);
    expect(h.text('.choice')).toBe('Taille choisie : S');
  });
  test('Cliquer une taille la sélectionne (classe selected)', async () => {
    const h = await mount(mod.SizePicker);
    await h.click('.size:nth-of-type(3)');
    expect(h.text('.choice')).toBe('Taille choisie : L');
    expect(h.texts('.size.selected')).toEqual(['L']);
  });
  test('La taille est conservée si elle existe dans le nouveau produit', async () => {
    const h = await mount(mod.SizePicker);
    await h.click('.size:nth-of-type(3)'); // L
    await h.click('.product-hoodie');
    expect(h.texts('.size')).toEqual(['M', 'L']);
    expect(h.text('.choice')).toBe('Taille choisie : L');
  });
  test('Sinon, la première taille est prise', async () => {
    const h = await mount(mod.SizePicker);
    await h.click('.size:nth-of-type(4)'); // XL
    await h.click('.product-hoodie');
    expect(h.text('.choice')).toBe('Taille choisie : M');
    await h.click('.product-socks');
    expect(h.text('.choice')).toBe('Taille choisie : 36-40');
  });
  test('size est modifiable (linkedSignal) et sizes en lecture seule (computed)', async () => {
    const h = await mount(mod.SizePicker);
    expect(typeof h.instance.size.set).toBe('function');
    expect(h.instance.sizes.set).toBe(undefined);
  });
}
```

=== preview: SizePicker ===

=== hints ===
- `sizes = computed(() => this.products.find(p => p.id === this.selectedProduct())?.sizes ?? [])`
- `linkedSignal<string[], string>({ source: this.sizes, computation: (sizes, previous) => … })`
- Au premier calcul, `previous` vaut `undefined`.
