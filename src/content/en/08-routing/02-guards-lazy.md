# Guards and lazy loading

### Guards: protecting a route

A **guard** is a function called **before** activating a route. It returns:
- `true`: navigation continues;
- `false`: navigation is cancelled;
- a **`UrlTree`**: redirection, for example to `/login`.

```ts
import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';

export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);          // inject() works in a guard
  const router = inject(Router);
  return auth.isLoggedIn()
    ? true
    : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};
```

```ts
{ path: 'admin', component: Admin, canActivate: [authGuard] }
```

Other useful guards:
- **`canMatch`**: if the guard fails, the router tries the **next** route. Handy for serving two different components at the same URL depending on the role.
- **`canDeactivate`**: prevent **leaving** a page, for example an unsaved form.

A guard can return a `Promise` or an `Observable` (server-side check).

> ⚠️ A guard improves the experience, **not security**: the front-end code can be modified by the user. Real protection lives on the server.

### Lazy loading: load on demand

By default, all code is in the initial bundle. With `loadComponent` / `loadChildren`, a part is downloaded **only when the route is visited**:

```ts
export const routes: Routes = [
  { path: '', component: Home },
  {
    path: 'admin',
    canMatch: [adminGuard],                         // doesn't even download the code if refused
    loadComponent: () => import('./admin/admin').then((m) => m.Admin),
  },
  {
    path: 'shop',
    loadChildren: () => import('./shop/shop.routes').then((m) => m.SHOP_ROUTES),
  },
];
```

The bundler creates a separate JS file for each dynamic `import()`. Result: a faster first load.

### Route data and titles

```ts
{ path: 'about', component: About, data: { title: 'About' }, title: 'About — MyApp' }
```

`title` updates the browser tab. `data` arrives in the component's inputs, just like parameters, thanks to `withComponentInputBinding`.

=== quiz ===

? What must a guard return to redirect to `/login`?
- [ ] `'/login'`
- [ ] `false`
- [x] `router.createUrlTree(['/login'])`
- [ ] `router.navigate(['/login'])`
> A `UrlTree` cleanly cancels the current navigation and starts a new one. Calling `navigate` inside a guard is discouraged.

? Is an Angular guard enough to protect sensitive data?
- [ ] Yes, if the guard is well written
- [x] No, the server must also check permissions
> Front-end code is in the user's hands: they can bypass it.

? What's the benefit of `loadComponent: () => import('./admin')`?
- [ ] The component displays faster
- [x] Its code is only downloaded when the route is visited, which shrinks the initial bundle
- [ ] It's cached forever
> That's lazy loading: you only pay the cost when you need it.

? What's the difference between `canActivate` and `canMatch` when refusing?
- [ ] None
- [x] `canMatch` lets the router try the next routes, `canActivate` cancels the navigation
- [ ] `canMatch` only works with lazy loading
> `canMatch` acts while the route is being matched. It allows several routes for the same path.

=== exercise: Admin area ===

1. The `AuthService` service (provided) exposes `user` (signal: `{ name, role } | null`), `login(name, role)` and `logout()`.
2. Write the `authGuard` guard (`CanActivateFn`):
   - logged-in user → `true`
   - otherwise → `UrlTree` redirect to `/login?returnUrl=<requested url>`
3. Write the `adminGuard` guard (`CanActivateFn`): `true` if `role === 'admin'`, otherwise redirect to `/forbidden`.
4. Complete `routes`:
   - `login` → `Login`, `forbidden` → `Forbidden`
   - `account` → `Account`, protected by `authGuard`
   - `admin` → loaded **lazily** with `loadComponent` (the component is already available: `() => Promise.resolve(Admin)`), protected by `authGuard` **then** `adminGuard`

=== starter ===

```ts
import { Component, Injectable, inject, signal } from '@angular/core';
import { Routes, RouterOutlet, Router, CanActivateFn } from '@angular/router';

type User = { name: string; role: 'user' | 'admin' };

/** Provided (do not modify) */
@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user = signal<User | null>(null);
  login(name: string, role: User['role']) { this.user.set({ name, role }); }
  logout() { this.user.set(null); }
}

@Component({ selector: 'app-login', template: `<h2>Sign in</h2>` })
export class Login {}
@Component({ selector: 'app-forbidden', template: `<h2>Access denied</h2>` })
export class Forbidden {}
@Component({ selector: 'app-account', template: `<h2>My account</h2>` })
export class Account {}
@Component({ selector: 'app-admin', template: `<h2>Administration</h2>` })
export class Admin {}

export const authGuard: CanActivateFn = (route, state) => true;

export const adminGuard: CanActivateFn = () => true;

export const routes: Routes = [];

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet],
  template: `<router-outlet />`,
})
export class Shell {}
```

=== solution ===

```ts
import { Component, Injectable, inject, signal } from '@angular/core';
import { Routes, RouterOutlet, Router, CanActivateFn } from '@angular/router';

type User = { name: string; role: 'user' | 'admin' };

/** Provided (do not modify) */
@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user = signal<User | null>(null);
  login(name: string, role: User['role']) { this.user.set({ name, role }); }
  logout() { this.user.set(null); }
}

@Component({ selector: 'app-login', template: `<h2>Sign in</h2>` })
export class Login {}
@Component({ selector: 'app-forbidden', template: `<h2>Access denied</h2>` })
export class Forbidden {}
@Component({ selector: 'app-account', template: `<h2>My account</h2>` })
export class Account {}
@Component({ selector: 'app-admin', template: `<h2>Administration</h2>` })
export class Admin {}

export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.user() ? true : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.user()?.role === 'admin' ? true : inject(Router).createUrlTree(['/forbidden']);
};

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: 'forbidden', component: Forbidden },
  { path: 'account', component: Account, canActivate: [authGuard] },
  {
    path: 'admin',
    canActivate: [authGuard, adminGuard],
    loadComponent: () => Promise.resolve(Admin),
  },
];

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet],
  template: `<router-outlet />`,
})
export class Shell {}
```

=== tests ===

```js
async ({ test, expect, mount, mod, lib }) => {
  const { provideRouter, Router } = lib.router;
  const start = async () => {
    const h = await mount(mod.Shell, {
      providers: [provideRouter(mod.routes), lib.commonTesting.provideLocationMocks()],
    });
    const router = h.get(Router);
    const go = async (url) => {
      await router.navigateByUrl(url);
      await h.stable();
    };
    return { h, router, go, auth: h.get(mod.AuthService) };
  };
  test('Anonymous on /account → /login?returnUrl=%2Faccount', async () => {
    const { h, router, go } = await start();
    await go('/account');
    expect(router.url).toBe('/login?returnUrl=%2Faccount');
    expect(h.text('h2')).toBe('Sign in');
  });
  test('Logged in: /account is accessible', async () => {
    const { h, router, go, auth } = await start();
    auth.login('Ada', 'user');
    await go('/account');
    expect(router.url).toBe('/account');
    expect(h.text('h2')).toBe('My account');
  });
  test('Regular user on /admin → /forbidden', async () => {
    const { h, router, go, auth } = await start();
    auth.login('Ada', 'user');
    await go('/admin');
    expect(router.url).toBe('/forbidden');
    expect(h.text('h2')).toBe('Access denied');
  });
  test('Anonymous on /admin → login (authGuard before adminGuard)', async () => {
    const { router, go } = await start();
    await go('/admin');
    expect(router.url).toBe('/login?returnUrl=%2Fadmin');
  });
  test('Admin: access to /admin', async () => {
    const { h, router, go, auth } = await start();
    auth.login('Grace', 'admin');
    await go('/admin');
    expect(router.url).toBe('/admin');
    expect(h.text('h2')).toBe('Administration');
  });
  test('/admin is lazy loaded (loadComponent)', async () => {
    const admin = mod.routes.find((r) => r.path === 'admin');
    expect(typeof admin?.loadComponent).toBe('function');
    expect(admin?.component).toBe(undefined);
  });
}
```

=== hints ===
- `const auth = inject(AuthService);` directly inside the guard function.
- `router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } })`
- `canActivate: [authGuard, adminGuard]`: guards run in order.
