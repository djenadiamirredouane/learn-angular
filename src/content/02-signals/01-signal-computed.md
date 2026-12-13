# signal() et computed()

Un **signal** est une boîte qui contient une valeur et **prévient Angular quand elle change**. Angular sait alors exactement quelles parties de l'écran mettre à jour. C'est le cœur de la réactivité moderne d'Angular.

```ts
import { signal, computed } from '@angular/core';

const count = signal(0);      // WritableSignal<number>

count();                       // lire : on APPELLE le signal → 0
count.set(5);                  // remplacer la valeur
count.update((c) => c + 1);    // calculer à partir de l'ancienne → 6
```

### computed : des valeurs dérivées

```ts
const price = signal(20);
const qty = signal(3);
const total = computed(() => price() * qty());   // Signal<number> en lecture seule

total();        // 60
qty.set(4);
total();        // 80, recalculé automatiquement
```

Un `computed` :
- **suit automatiquement** les signals lus pendant son calcul (ici `price` et `qty`) ;
- est **paresseux et mémorisé** : il ne recalcule que si une dépendance a changé *et* qu'on le lit ;
- est **en lecture seule** : pas de `set` possible.

### Dans un composant

```ts
@Component({
  template: `
    <p>{{ count() }} × 2 = {{ double() }}</p>
    <button (click)="increment()">+1</button>
  `,
})
export class Counter {
  protected readonly count = signal(0);
  protected readonly double = computed(() => this.count() * 2);

  increment() {
    this.count.update((c) => c + 1);
  }
}
```

Dans le template aussi, on **appelle** le signal : `count()`.

### Objets et tableaux : rester immuable

Un signal compare l'ancienne et la nouvelle valeur avec `Object.is`. Si tu modifies un tableau **en place** (`push`), la référence ne change pas et rien ne se met à jour. Crée toujours une nouvelle valeur :

```ts
items = signal<string[]>([]);

add(item: string) {
  this.items.update((list) => [...list, item]);          // ✅ nouveau tableau
}
rename(id: number, name: string) {
  this.users.update((list) => list.map((u) => (u.id === id ? { ...u, name } : u)));
}
```

> 💡 Marque tes signals `readonly` : on ne réassigne jamais le signal lui-même, seulement sa valeur via `set`/`update`.

=== quiz ===

? Comment lire la valeur d'un signal `count` dans un template ?
- [ ] `{{ count }}`
- [x] `{{ count() }}`
- [ ] `{{ count.value }}`
- [ ] `{{ count.get() }}`
> Un signal est une fonction (un « getter ») : on l'appelle pour lire sa valeur, dans la classe comme dans le template.

? `items = signal([1, 2])`, puis `items().push(3)`. Que se passe-t-il ?
- [ ] La vue affiche 1, 2, 3
- [x] Le tableau est modifié mais Angular n'est pas prévenu : la vue n'est pas mise à jour
- [ ] Une erreur est levée car le signal est en lecture seule
> La référence du tableau reste la même. Il faut produire un nouveau tableau : `items.update(l => [...l, 3])`.

? Quand le calcul d'un `computed` est-il exécuté ?
- [ ] À chaque cycle de détection de changements
- [ ] Toutes les 16 ms
- [x] Quand on le lit et qu'une de ses dépendances a changé depuis le dernier calcul
- [ ] Immédiatement à chaque `set` d'une dépendance
> Un `computed` est paresseux et mémorisé : tant que ses dépendances ne bougent pas, il renvoie la valeur en cache.

? Quelle méthode utiliser pour incrémenter un signal à partir de sa valeur actuelle ?
- [ ] `count.set(count + 1)`
- [x] `count.update(c => c + 1)`
- [ ] `count.mutate(c => c++)`
- [ ] `count(count() + 1)`
> `update` reçoit l'ancienne valeur et renvoie la nouvelle. `count.set(count() + 1)` fonctionne aussi, mais `update` est plus clair.

=== exercise: Panier d'achat ===

Construis un petit panier avec des signals.

1. `items` est un signal contenant un tableau de `{ name: string; price: number; qty: number }` (vide au départ).
2. `add(name, price)` : si l'article existe déjà (même `name`), sa quantité augmente de 1. Sinon, il est ajouté avec `qty: 1`. **Pas de mutation** : produis un nouveau tableau.
3. `remove(name)` : retire l'article.
4. `count` : un `computed` avec le nombre total d'articles (somme des `qty`).
5. `total` : un `computed` avec le prix total (somme de `price × qty`).
6. Le template affiche `<p class="summary">3 articles – 12 €</p>` (avec les bonnes valeurs) et un `<li>` par article : `Pomme × 2`.

Les boutons du catalogue sont déjà branchés sur `add()`.

=== starter ===

```ts
import { Component, signal, computed } from '@angular/core';

type Line = { name: string; price: number; qty: number };

@Component({
  selector: 'app-cart',
  template: `
    <button class="add-apple" (click)="add('Pomme', 2)">+ Pomme (2 €)</button>
    <button class="add-bread" (click)="add('Pain', 3)">+ Pain (3 €)</button>

    <p class="summary">? articles – ? €</p>
    <ul>
      <!-- un <li> par article -->
    </ul>
  `,
})
export class Cart {
  readonly items = signal<Line[]>([]);

  add(name: string, price: number) {
  }

  remove(name: string) {
  }
}
```

=== solution ===

```ts
import { Component, signal, computed } from '@angular/core';

type Line = { name: string; price: number; qty: number };

@Component({
  selector: 'app-cart',
  template: `
    <button class="add-apple" (click)="add('Pomme', 2)">+ Pomme (2 €)</button>
    <button class="add-bread" (click)="add('Pain', 3)">+ Pain (3 €)</button>

    <p class="summary">{{ count() }} articles – {{ total() }} €</p>
    <ul>
      @for (line of items(); track line.name) {
        <li>{{ line.name }} × {{ line.qty }} <button (click)="remove(line.name)">✕</button></li>
      }
    </ul>
  `,
})
export class Cart {
  readonly items = signal<Line[]>([]);
  readonly count = computed(() => this.items().reduce((n, l) => n + l.qty, 0));
  readonly total = computed(() => this.items().reduce((sum, l) => sum + l.price * l.qty, 0));

  add(name: string, price: number) {
    this.items.update((list) =>
      list.some((l) => l.name === name)
        ? list.map((l) => (l.name === name ? { ...l, qty: l.qty + 1 } : l))
        : [...list, { name, price, qty: 1 }],
    );
  }

  remove(name: string) {
    this.items.update((list) => list.filter((l) => l.name !== name));
  }
}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  test('add() ajoute un article avec qty 1', async () => {
    const h = await mount(mod.Cart);
    h.instance.add('Pomme', 2);
    expect(h.instance.items()).toEqual([{ name: 'Pomme', price: 2, qty: 1 }]);
  });
  test('add() incrémente la quantité d’un article existant', async () => {
    const h = await mount(mod.Cart);
    h.instance.add('Pomme', 2);
    h.instance.add('Pomme', 2);
    expect(h.instance.items()).toEqual([{ name: 'Pomme', price: 2, qty: 2 }]);
  });
  test('add() ne mute pas le tableau (nouvelle référence)', async () => {
    const h = await mount(mod.Cart);
    h.instance.add('Pomme', 2);
    const before = h.instance.items();
    h.instance.add('Pomme', 2);
    expect(h.instance.items() !== before).toBe(true);
    expect(before[0].qty).toBe(1);
  });
  test('count et total sont des computed corrects', async () => {
    const h = await mount(mod.Cart);
    expect(typeof h.instance.count).toBe('function');
    h.instance.add('Pomme', 2);
    h.instance.add('Pomme', 2);
    h.instance.add('Pain', 3);
    expect(h.instance.count()).toBe(3);
    expect(h.instance.total()).toBe(7);
  });
  test('remove() retire l’article', async () => {
    const h = await mount(mod.Cart);
    h.instance.add('Pomme', 2);
    h.instance.add('Pain', 3);
    h.instance.remove('Pomme');
    expect(h.instance.items().map((l) => l.name)).toEqual(['Pain']);
  });
  test('Le template se met à jour au clic', async () => {
    const h = await mount(mod.Cart);
    await h.click('.add-apple');
    await h.click('.add-apple');
    await h.click('.add-bread');
    expect(h.text('.summary')).toBe('3 articles – 7 €');
    expect(h.texts('li').map((t) => t.replace('✕', '').trim())).toEqual(['Pomme × 2', 'Pain × 1']);
  });
}
```

=== preview: Cart ===

=== hints ===
- `list.some(l => l.name === name)` pour savoir si l'article existe déjà.
- Pour modifier un élément sans muter : `list.map(l => l.name === name ? { ...l, qty: l.qty + 1 } : l)`.
- `reduce((sum, l) => sum + l.price * l.qty, 0)` pour le total.
