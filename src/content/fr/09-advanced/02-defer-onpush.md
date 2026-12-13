# Performance : OnPush et @defer

### Change detection et OnPush

Angular doit savoir **quand** remettre à jour l'écran. Avec les **signals**, la réponse est précise : quand un signal lu par un template change, seul ce composant est marqué « à vérifier ».

La stratégie **`OnPush`** demande à Angular de ne revérifier un composant **que** dans ces cas :
- un **input** a changé de référence ;
- un **événement** a eu lieu dans son template ;
- un **signal** lu dans son template a changé ;
- on l'a demandé explicitement (`markForCheck`, ou via le pipe `async`).

```ts
@Component({
  selector: 'app-user-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `{{ user().name }}`,
})
export class UserCard {
  readonly user = input.required<User>();
}
```

Avec des signals partout et des données immuables, `OnPush` ne coûte rien et évite du travail inutile. C'est le réglage recommandé pour les nouveaux composants. Le piège : **muter un objet** reçu en input (`user.name = 'x'`). La référence ne change pas, donc la vue ne se met pas à jour.

> Depuis Angular 21, les nouvelles applications sont **zoneless** par défaut : il n'y a plus de `zone.js` qui déclenche une vérification après chaque événement asynchrone. Ce sont les signals et les événements du template qui pilotent le rendu. C'est aussi le mode utilisé dans les exercices de cette plateforme.

### @defer : charger plus tard

`@defer` reporte le **chargement et le rendu** d'une partie du template. Le code des composants utilisés dans le bloc est mis dans un **fichier JS séparé**, téléchargé seulement au déclenchement.

```html
@defer (on viewport) {
  <app-comments [postId]="id()" />          <!-- chargé quand le bloc entre dans l'écran -->
} @placeholder {
  <p>Commentaires…</p>                       <!-- affiché avant le déclenchement -->
} @loading (minimum 300ms) {
  <app-spinner />                            <!-- pendant le téléchargement -->
} @error {
  <p>Impossible de charger les commentaires</p>
}
```

Déclencheurs (`on …`) :

| Déclencheur | Quand |
|---|---|
| `on idle` (par défaut) | navigateur inactif |
| `on viewport` | le placeholder devient visible |
| `on interaction` | clic ou saisie sur le placeholder |
| `on hover` | survol |
| `on timer(2s)` | après un délai |
| `when cond()` | quand une expression devient vraie |

On peut combiner `on interaction; prefetch on idle` : le code est **pré-téléchargé** pendant l'inactivité, puis **affiché** au clic.

Cas d'usage typiques : graphiques lourds, éditeurs riches, sections sous la ligne de flottaison, contenu derrière un onglet.

=== quiz ===

? Un composant `OnPush` reçoit `user` en input. Le parent fait `this.user.name = 'Bob'`. Que se passe-t-il ?
- [ ] La vue de l'enfant affiche Bob
- [x] La vue de l'enfant n'est pas mise à jour, car la référence de `user` n'a pas changé
- [ ] Une erreur est levée
> Avec `OnPush`, il faut une nouvelle référence : `this.user = { ...this.user, name: 'Bob' }`. Ou mieux, un signal.

? Que contient le bloc `@placeholder` d'un `@defer` ?
- [x] Le contenu affiché avant le déclenchement du chargement
- [ ] Le contenu affiché pendant le téléchargement
- [ ] Le contenu affiché en cas d'erreur
> Pendant le téléchargement, c'est `@loading` qui s'affiche, et `@error` en cas d'échec.

? Quel déclencheur `@defer` affiche le contenu quand une condition devient vraie ?
- [ ] `on condition(x)`
- [x] `when x()`
- [ ] `on viewport`
> `when` évalue une expression, `on` réagit à un événement (viewport, interaction, hover, timer, idle).

? Quel est le principal intérêt de `@defer` ?
- [ ] Rendre le code plus lisible
- [x] Sortir du bundle initial le code des composants concernés et les charger à la demande
- [ ] Remplacer le lazy loading des routes
> Il complète le lazy loading des routes, mais au niveau d'un morceau de template.

=== exercise: Onglets différés ===

Crée `ProductPage`, qui affiche les avis produit (`Reviews`, fourni) **seulement à la demande** :

1. `ProductPage` est en **`OnPush`**.
2. Un signal `showReviews` (`false`) et un bouton `.load` qui le passe à `true`.
3. Un bloc `@defer (when showReviews())` qui contient `<app-reviews />`, avec un `@placeholder` : `<p class="placeholder">Avis masqués</p>`.
4. Un signal `stock` (nombre, `3` au départ), affiché dans `<span class="stock">`, et un bouton `.buy` qui le décrémente (sans passer sous 0).
5. Bonus de compréhension : `badStock` est un objet `{ count: 3 }` affiché dans `<span class="bad">`. Le bouton `.bad-buy` fait `this.badStock.count--` à partir d'un `setTimeout`, c'est-à-dire **hors** d'un événement du template. Constate dans l'aperçu que l'affichage ne suit pas : la mutation n'est pas un signal et a lieu hors d'un événement du template, donc rien ne prévient Angular. Clique ensuite sur `.buy` : le composant est revérifié et la valeur réelle apparaît d'un coup. Rien à coder pour ce point, un test vérifie ce comportement.

=== starter ===

```ts
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

@Component({
  selector: 'app-reviews',
  template: `<ul class="reviews"><li>★★★★★ Super produit</li><li>★★★★☆ Bon rapport qualité/prix</li></ul>`,
})
export class Reviews {}

@Component({
  selector: 'app-product-page',
  template: `
    <h2>Casque audio</h2>
    <p>Stock : <span class="stock">?</span> <button class="buy">Acheter</button></p>
    <p>Stock (muté) : <span class="bad">{{ badStock.count }}</span> <button class="bad-buy" (click)="badBuy()">Acheter (mal)</button></p>
    <button class="load">Voir les avis</button>
  `,
})
export class ProductPage {
  badStock = { count: 3 };

  badBuy() {
    setTimeout(() => this.badStock.count--);
  }
}
```

=== solution ===

```ts
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

@Component({
  selector: 'app-reviews',
  template: `<ul class="reviews"><li>★★★★★ Super produit</li><li>★★★★☆ Bon rapport qualité/prix</li></ul>`,
})
export class Reviews {}

@Component({
  selector: 'app-product-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Reviews],
  template: `
    <h2>Casque audio</h2>
    <p>Stock : <span class="stock">{{ stock() }}</span> <button class="buy" (click)="buy()">Acheter</button></p>
    <p>Stock (muté) : <span class="bad">{{ badStock.count }}</span> <button class="bad-buy" (click)="badBuy()">Acheter (mal)</button></p>
    <button class="load" (click)="showReviews.set(true)">Voir les avis</button>
    @defer (when showReviews()) {
      <app-reviews />
    } @placeholder {
      <p class="placeholder">Avis masqués</p>
    }
  `,
})
export class ProductPage {
  readonly showReviews = signal(false);
  readonly stock = signal(3);
  badStock = { count: 3 };

  buy() {
    this.stock.update((s) => Math.max(0, s - 1));
  }

  badBuy() {
    setTimeout(() => this.badStock.count--);
  }
}
```

=== tests ===

```js
async ({ test, expect, mount, mod, lib, sleep }) => {
  test('ProductPage est OnPush', () => {
    expect(mod.ProductPage.ɵcmp.onPush).toBe(true);
  });
  test('Placeholder affiché, avis non chargés au départ', async () => {
    const h = await mount(mod.ProductPage);
    expect(h.text('.placeholder')).toBe('Avis masqués');
    expect(h.q('app-reviews')).toBeNull();
  });
  test('Cliquer "Voir les avis" affiche Reviews', async () => {
    const h = await mount(mod.ProductPage);
    await h.click('.load');
    await sleep(50);
    await h.stable();
    expect(h.q('.reviews')).toBeTruthy();
    expect(h.q('.placeholder')).toBeNull();
  });
  test('Le stock (signal) se met à jour et ne passe pas sous 0', async () => {
    const h = await mount(mod.ProductPage);
    for (let i = 0; i < 5; i++) await h.click('.buy');
    expect(h.text('.stock')).toBe('0');
  });
  test('Une mutation hors signal et hors événement n’est pas affichée', async () => {
    const h = await mount(mod.ProductPage);
    await h.click('.bad-buy');
    await sleep(20);
    await h.stable();
    expect(h.instance.badStock.count).toBe(2);
    expect(h.text('.bad')).toBe('3');
  });
}
```

=== preview: ProductPage ===

=== hints ===
- `changeDetection: ChangeDetectionStrategy.OnPush` dans le `@Component`.
- `@defer (when showReviews()) { <app-reviews /> } @placeholder { … }`
- N'oublie pas `imports: [Reviews]`.
