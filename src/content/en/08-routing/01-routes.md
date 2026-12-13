# The Router: routes, links and parameters

The router maps a **URL** to a **component** and displays it in a `<router-outlet>`, without reloading the page.

```ts
// app.routes.ts
import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'products', component: ProductList },
  { path: 'products/:id', component: ProductDetail },     // :id = parameter
  { path: 'old-shop', redirectTo: 'products' },
  { path: '**', component: NotFound },                    // everything else (always last)
];
```

```ts
// app.config.ts
providers: [provideRouter(routes, withComponentInputBinding())]
```

### The application shell

```ts
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <nav>
      <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Home</a>
      <a routerLink="/products" routerLinkActive="active">Products</a>
    </nav>
    <router-outlet />            <!-- the active route's component is displayed here -->
  `,
})
export class App {}
```

- **`routerLink`** replaces `href`: navigation happens without a reload. It accepts an array: `[routerLink]="['/products', p.id]"`.
- **`routerLinkActive="active"`** adds the class when the link matches the current URL.
- Route order matters: the router takes the **first** one that matches.

### Reading parameters: as inputs

With `withComponentInputBinding()`, route parameters (`:id`), query params (`?sort=asc`) and `data` arrive **directly in the component's inputs**:

```ts
export class ProductDetail {
  readonly id = input.required<string>();      // /products/42 → '42' (always a string!)
  readonly product = computed(() => this.catalog.find(Number(this.id())));
}
```

It's a signal: navigating from `/products/1` to `/products/2` **reuses** the same component and `id()` changes.

### Navigating from code

```ts
private readonly router = inject(Router);

save() {
  // …
  this.router.navigate(['/products', product.id]);
  // or: this.router.navigateByUrl('/products?sort=price');
}
```

=== quiz ===

? Where is the active route's component displayed?
- [ ] In place of `<app-root>`
- [x] In `<router-outlet />`
- [ ] In the `<body>`
> You can have a fixed header and footer around the `<router-outlet>`.

? Why `routerLink` instead of `href`?
- [ ] `href` doesn't work with Angular
- [x] `routerLink` navigates without reloading the page, which keeps the application state
- [ ] `routerLink` is shorter to write
> An `href` triggers a full reload: the application restarts.

? With `withComponentInputBinding()` and the route `users/:id`, what is `id()` for `/users/42`?
- [ ] `42` (number)
- [x] `'42'` (string)
- [ ] `{ id: 42 }`
> URL parameters are always strings. Convert them with `Number(...)` or `transform: numberAttribute`.

? Where do you put the `{ path: '**', component: NotFound }` route?
- [ ] First
- [x] Last
- [ ] Anywhere
> `**` matches everything: placed first, it would capture every URL.

=== exercise: Mini catalog ===

The `Home`, `ProductList` and `NotFound` components are provided.

1. Write `ProductDetail`:
   - `id` input (string, required), filled by the router
   - `product`: a `computed` that finds the matching product in `PRODUCTS` (mind the type)
   - displays `<h2>Name</h2>` and `<p class="price">Price: $25</p>`, or `<p class="missing">Product not found</p>`
2. Declare `routes`:
   - `''` → `Home`
   - `products` → `ProductList`
   - `products/:id` → `ProductDetail`
   - `shop` redirects to `products`
   - any other URL → `NotFound`
3. In `ProductList`, each `<li>` contains a link to `/products/<id>` (use `routerLink`).
4. `Shell` contains a `<nav>` with two links (`/` and `/products`), each with `routerLinkActive="active"` (the first one `exact`), then the `<router-outlet>`.

=== starter ===

```ts
import { Component, input, computed } from '@angular/core';
import { Routes, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

export const PRODUCTS = [
  { id: 1, name: 'Keyboard', price: 49 },
  { id: 2, name: 'Mouse', price: 25 },
  { id: 3, name: 'Monitor', price: 199 },
];

@Component({ selector: 'app-home', template: `<h2>Home</h2>` })
export class Home {}

@Component({ selector: 'app-not-found', template: `<h2>404</h2>` })
export class NotFound {}

@Component({
  selector: 'app-product-list',
  template: `
    <h2>Products</h2>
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
      <a>Home</a> | <a>Products</a>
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
  { id: 1, name: 'Keyboard', price: 49 },
  { id: 2, name: 'Mouse', price: 25 },
  { id: 3, name: 'Monitor', price: 199 },
];

@Component({ selector: 'app-home', template: `<h2>Home</h2>` })
export class Home {}

@Component({ selector: 'app-not-found', template: `<h2>404</h2>` })
export class NotFound {}

@Component({
  selector: 'app-product-list',
  imports: [RouterLink],
  template: `
    <h2>Products</h2>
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
      <p class="price">Price: \${{ p.price }}</p>
    } @else {
      <p class="missing">Product not found</p>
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
      <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Home</a> |
      <a routerLink="/products" routerLinkActive="active">Products</a>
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
  test('"/" shows the home page', async () => {
    const { h } = await start('/');
    expect(h.text('h2')).toBe('Home');
  });
  test('"/products" shows the list with links', async () => {
    const { h } = await start('/products');
    expect(h.text('h2')).toBe('Products');
    expect(h.qa('li a').map((a) => a.getAttribute('href'))).toEqual(['/products/1', '/products/2', '/products/3']);
  });
  test('Clicking a product opens its detail (:id param as input)', async () => {
    const { h } = await start('/products');
    await h.click('li:nth-child(2) a');
    await h.stable();
    expect(h.text('h2')).toBe('Mouse');
    expect(h.text('.price')).toBe('Price: $25');
  });
  test('Unknown product', async () => {
    const { h } = await start('/products/99');
    expect(h.text('.missing')).toBe('Product not found');
  });
  test('/shop redirect and 404', async () => {
    const { h, router } = await start('/shop');
    expect(router.url).toBe('/products');
    await router.navigateByUrl('/whatever/here');
    await h.stable();
    expect(h.text('h2')).toBe('404');
  });
  test('routerLinkActive: a single active link', async () => {
    const { h, router } = await start('/products/1');
    expect(h.texts('nav a.active')).toEqual(['Products']);
    await router.navigateByUrl('/');
    await h.stable();
    expect(h.texts('nav a.active')).toEqual(['Home']);
  });
}
```

=== hints ===
- Parameters are strings: `p.id === Number(this.id())`.
- `[routerLink]="['/products', p.id]"`, and don't forget `imports: [RouterLink]`.
- `{ path: 'shop', redirectTo: 'products' }` and `{ path: '**', component: NotFound }` last.
- `[routerLinkActiveOptions]="{ exact: true }"` on the home link, otherwise it's always active.
- In a template literal, `\${{ p.price }}` prints a `$` before the interpolation.
