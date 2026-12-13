# Le Router : routes, liens et paramètres

Le router associe une **URL** à un **composant** et l'affiche dans un `<router-outlet>`, sans recharger la page.

```ts
// app.routes.ts
import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'products', component: ProductList },
  { path: 'products/:id', component: ProductDetail },     // :id = paramètre
  { path: 'old-shop', redirectTo: 'products' },
  { path: '**', component: NotFound },                    // tout le reste (toujours en dernier)
];
```

```ts
// app.config.ts
providers: [provideRouter(routes, withComponentInputBinding())]
```

### Le shell de l'application

```ts
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <nav>
      <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Accueil</a>
      <a routerLink="/products" routerLinkActive="active">Produits</a>
    </nav>
    <router-outlet />            <!-- le composant de la route active s'affiche ici -->
  `,
})
export class App {}
```

- **`routerLink`** remplace `href` : la navigation se fait sans rechargement. Il accepte un tableau : `[routerLink]="['/products', p.id]"`.
- **`routerLinkActive="active"`** ajoute la classe quand le lien correspond à l'URL courante.
- L'ordre des routes compte : le router prend la **première** qui correspond.

### Lire les paramètres : comme des inputs

Avec `withComponentInputBinding()`, les paramètres de route (`:id`), les query params (`?sort=asc`) et les `data` arrivent **directement dans les inputs** du composant :

```ts
export class ProductDetail {
  readonly id = input.required<string>();      // /products/42 → '42' (toujours une chaîne !)
  readonly product = computed(() => this.catalog.find(Number(this.id())));
}
```

C'est un signal : si on navigue de `/products/1` à `/products/2`, le **même** composant est réutilisé et `id()` change.

### Naviguer par le code

```ts
private readonly router = inject(Router);

save() {
  // …
  this.router.navigate(['/products', product.id]);
  // ou : this.router.navigateByUrl('/products?sort=price');
}
```

=== quiz ===

? Où s'affiche le composant de la route active ?
- [ ] À la place de `<app-root>`
- [x] Dans `<router-outlet />`
- [ ] Dans le `<body>`
> On peut avoir un en-tête et un pied de page fixes autour du `<router-outlet>`.

? Pourquoi `routerLink` plutôt que `href` ?
- [ ] `href` ne fonctionne pas avec Angular
- [x] `routerLink` navigue sans recharger la page, ce qui conserve l'état de l'application
- [ ] `routerLink` est plus court à écrire
> Un `href` provoque un rechargement complet : l'application redémarre.

? Avec `withComponentInputBinding()` et la route `users/:id`, que vaut `id()` pour `/users/42` ?
- [ ] `42` (nombre)
- [x] `'42'` (chaîne)
- [ ] `{ id: 42 }`
> Les paramètres d'URL sont toujours des chaînes. Convertis-les avec `Number(...)` ou `transform: numberAttribute`.

? Où placer la route `{ path: '**', component: NotFound }` ?
- [ ] En premier
- [x] En dernier
- [ ] N'importe où
> `**` correspond à tout : placé en premier, il capturerait toutes les URL.

=== exercise: Mini-catalogue ===

Les composants `Home`, `ProductList` et `NotFound` sont fournis.

1. Écris `ProductDetail` :
   - input `id` (chaîne, obligatoire), rempli par le router
   - `product` : un `computed` qui trouve le produit correspondant dans `PRODUCTS` (attention au type)
   - affiche `<h2>Nom</h2>` et `<p class="price">Prix : 25 €</p>`, ou `<p class="missing">Produit introuvable</p>`
2. Déclare `routes` :
   - `''` → `Home`
   - `products` → `ProductList`
   - `products/:id` → `ProductDetail`
   - `shop` redirige vers `products`
   - toute autre URL → `NotFound`
3. Dans `ProductList`, chaque `<li>` contient un lien vers `/products/<id>` (utilise `routerLink`).
4. `Shell` contient une `<nav>` avec deux liens (`/` et `/products`), chacun avec `routerLinkActive="active"` (le premier en `exact`), puis le `<router-outlet>`.

=== starter ===

```ts
import { Component, input, computed } from '@angular/core';
import { Routes, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

export const PRODUCTS = [
  { id: 1, name: 'Clavier', price: 49 },
  { id: 2, name: 'Souris', price: 25 },
  { id: 3, name: 'Écran', price: 199 },
];

@Component({ selector: 'app-home', template: `<h2>Accueil</h2>` })
export class Home {}

@Component({ selector: 'app-not-found', template: `<h2>404</h2>` })
export class NotFound {}

@Component({
  selector: 'app-product-list',
  template: `
    <h2>Produits</h2>
    <ul>
      @for (p of products; track p.id) {
        <li><a>{{ p.name }}</a></li>
      }
    </ul>
  `,
})
export class ProductList {
  products = PRODUCTS;
}

export class ProductDetail {
}

export const routes: Routes = [];

@Component({
  selector: 'app-shell',
  template: `
    <nav>
      <a>Accueil</a> | <a>Produits</a>
    </nav>
  `,
  styles: `a.active { font-weight: bold; color: crimson; } a { cursor: pointer; }`,
})
export class Shell {}
```

=== solution ===

```ts
import { Component, input, computed } from '@angular/core';
import { Routes, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

export const PRODUCTS = [
  { id: 1, name: 'Clavier', price: 49 },
  { id: 2, name: 'Souris', price: 25 },
  { id: 3, name: 'Écran', price: 199 },
];

@Component({ selector: 'app-home', template: `<h2>Accueil</h2>` })
export class Home {}

@Component({ selector: 'app-not-found', template: `<h2>404</h2>` })
export class NotFound {}

@Component({
  selector: 'app-product-list',
  imports: [RouterLink],
  template: `
    <h2>Produits</h2>
    <ul>
      @for (p of products; track p.id) {
        <li><a [routerLink]="['/products', p.id]">{{ p.name }}</a></li>
      }
    </ul>
  `,
})
export class ProductList {
  products = PRODUCTS;
}

@Component({
  selector: 'app-product-detail',
  template: `
    @if (product(); as p) {
      <h2>{{ p.name }}</h2>
      <p class="price">Prix : {{ p.price }} €</p>
    } @else {
      <p class="missing">Produit introuvable</p>
    }
  `,
})
export class ProductDetail {
  readonly id = input.required<string>();
  readonly product = computed(() => PRODUCTS.find((p) => p.id === Number(this.id())));
}

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'products', component: ProductList },
  { path: 'products/:id', component: ProductDetail },
  { path: 'shop', redirectTo: 'products' },
  { path: '**', component: NotFound },
];

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <nav>
      <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Accueil</a> |
      <a routerLink="/products" routerLinkActive="active">Produits</a>
    </nav>
    <router-outlet />
  `,
  styles: `a.active { font-weight: bold; color: crimson; } a { cursor: pointer; }`,
})
export class Shell {}
```

=== tests ===

```js
async ({ test, expect, mount, mod, lib }) => {
  const { provideRouter, withComponentInputBinding, Router } = lib.router;
  const start = async (url) => {
    const h = await mount(mod.Shell, {
      providers: [provideRouter(mod.routes, withComponentInputBinding()), lib.commonTesting.provideLocationMocks()],
    });
    const router = h.get(Router);
    await router.navigateByUrl(url);
    await h.stable();
    return { h, router };
  };
  test('"/" affiche l’accueil', async () => {
    const { h } = await start('/');
    expect(h.text('h2')).toBe('Accueil');
  });
  test('"/products" affiche la liste avec des liens', async () => {
    const { h } = await start('/products');
    expect(h.text('h2')).toBe('Produits');
    expect(h.qa('li a').map((a) => a.getAttribute('href'))).toEqual(['/products/1', '/products/2', '/products/3']);
  });
  test('Cliquer un produit ouvre son détail (paramètre :id en input)', async () => {
    const { h } = await start('/products');
    await h.click('li:nth-child(2) a');
    await h.stable();
    expect(h.text('h2')).toBe('Souris');
    expect(h.text('.price')).toBe('Prix : 25 €');
  });
  test('Produit inexistant', async () => {
    const { h } = await start('/products/99');
    expect(h.text('.missing')).toBe('Produit introuvable');
  });
  test('Redirection /shop et 404', async () => {
    const { h, router } = await start('/shop');
    expect(router.url).toBe('/products');
    await router.navigateByUrl('/nimporte/quoi');
    await h.stable();
    expect(h.text('h2')).toBe('404');
  });
  test('routerLinkActive : un seul lien actif', async () => {
    const { h, router } = await start('/products/1');
    expect(h.texts('nav a.active')).toEqual(['Produits']);
    await router.navigateByUrl('/');
    await h.stable();
    expect(h.texts('nav a.active')).toEqual(['Accueil']);
  });
}
```

=== hints ===
- Les paramètres sont des chaînes : `p.id === Number(this.id())`.
- `[routerLink]="['/products', p.id]"`, sans oublier `imports: [RouterLink]`.
- `{ path: 'shop', redirectTo: 'products' }` et `{ path: '**', component: NotFound }` en dernier.
- `[routerLinkActiveOptions]="{ exact: true }"` sur le lien d'accueil, sinon il est toujours actif.
