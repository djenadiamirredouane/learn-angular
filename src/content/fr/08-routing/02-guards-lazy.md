# Guards et lazy loading

### Guards : protéger une route

Un **guard** est une fonction appelée **avant** d'activer une route. Elle renvoie :
- `true` : la navigation continue ;
- `false` : la navigation est annulée ;
- un **`UrlTree`** : redirection, par exemple vers `/login`.

```ts
import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';

export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);          // inject() fonctionne dans un guard
  const router = inject(Router);
  return auth.isLoggedIn()
    ? true
    : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};
```

```ts
{ path: 'admin', component: Admin, canActivate: [authGuard] }
```

Autres guards utiles :
- **`canMatch`** : si le guard échoue, le router essaie la route **suivante**. Pratique pour servir deux composants différents à la même URL selon le rôle.
- **`canDeactivate`** : empêcher de **quitter** une page, par exemple un formulaire non enregistré.

Un guard peut renvoyer une `Promise` ou un `Observable` (vérification côté serveur).

> ⚠️ Un guard améliore l'expérience, **pas la sécurité** : le code du front est modifiable par l'utilisateur. La vraie protection est sur le serveur.

### Lazy loading : charger à la demande

Par défaut, tout le code est dans le bundle initial. Avec `loadComponent` / `loadChildren`, une partie n'est téléchargée **que lorsqu'on visite la route** :

```ts
export const routes: Routes = [
  { path: '', component: Home },
  {
    path: 'admin',
    canMatch: [adminGuard],                         // ne télécharge même pas le code si refusé
    loadComponent: () => import('./admin/admin').then((m) => m.Admin),
  },
  {
    path: 'shop',
    loadChildren: () => import('./shop/shop.routes').then((m) => m.SHOP_ROUTES),
  },
];
```

Le bundler crée un fichier JS séparé pour chaque `import()` dynamique. Résultat : un premier chargement plus rapide.

### Données de route et resolvers

```ts
{ path: 'about', component: About, data: { title: 'À propos' }, title: 'À propos — MonApp' }
```

`title` met à jour l'onglet du navigateur. `data` arrive dans les inputs du composant, comme les paramètres, grâce à `withComponentInputBinding`.

=== quiz ===

? Que doit renvoyer un guard pour rediriger vers `/login` ?
- [ ] `'/login'`
- [ ] `false`
- [x] `router.createUrlTree(['/login'])`
- [ ] `router.navigate(['/login'])`
> Un `UrlTree` annule la navigation en cours et en lance une nouvelle, proprement. Appeler `navigate` dans un guard est déconseillé.

? Un guard côté Angular suffit-il à protéger des données sensibles ?
- [ ] Oui, si le guard est bien écrit
- [x] Non, le serveur doit aussi vérifier les droits
> Le code front est entre les mains de l'utilisateur : il peut le contourner.

? Quel est l'intérêt de `loadComponent: () => import('./admin')` ?
- [ ] Le composant est plus rapide à afficher
- [x] Son code n'est téléchargé que lorsque la route est visitée, ce qui allège le bundle initial
- [ ] Il est mis en cache pour toujours
> C'est le lazy loading : on paie le coût seulement si on en a besoin.

? Quelle est la différence entre `canActivate` et `canMatch` en cas de refus ?
- [ ] Aucune
- [x] `canMatch` laisse le router essayer les routes suivantes, `canActivate` annule la navigation
- [ ] `canMatch` ne fonctionne qu'avec le lazy loading
> `canMatch` agit pendant la recherche de la route. Il permet d'avoir plusieurs routes pour un même chemin.

=== exercise: Zone d'administration ===

1. Le service `AuthService` (fourni) expose `user` (signal : `{ name, role } | null`), `login(name, role)` et `logout()`.
2. Écris le guard `authGuard` (`CanActivateFn`) :
   - utilisateur connecté → `true`
   - sinon → redirection `UrlTree` vers `/login?returnUrl=<url demandée>`
3. Écris le guard `adminGuard` (`CanActivateFn`) : `true` si `role === 'admin'`, sinon redirection vers `/forbidden`.
4. Complète `routes` :
   - `login` → `Login`, `forbidden` → `Forbidden`
   - `account` → `Account`, protégé par `authGuard`
   - `admin` → chargé **en lazy** avec `loadComponent` (le composant est déjà disponible : `() => Promise.resolve(Admin)`), protégé par `authGuard` **puis** `adminGuard`

=== starter ===

```ts
import { Component, Injectable, inject, signal } from '@angular/core';
import { Routes, RouterOutlet, Router, CanActivateFn } from '@angular/router';

type User = { name: string; role: 'user' | 'admin' };

/** Fourni (ne pas modifier) */
@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user = signal<User | null>(null);
  login(name: string, role: User['role']) { this.user.set({ name, role }); }
  logout() { this.user.set(null); }
}

@Component({ selector: 'app-login', template: `<h2>Connexion</h2>` })
export class Login {}
@Component({ selector: 'app-forbidden', template: `<h2>Accès refusé</h2>` })
export class Forbidden {}
@Component({ selector: 'app-account', template: `<h2>Mon compte</h2>` })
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

/** Fourni (ne pas modifier) */
@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user = signal<User | null>(null);
  login(name: string, role: User['role']) { this.user.set({ name, role }); }
  logout() { this.user.set(null); }
}

@Component({ selector: 'app-login', template: `<h2>Connexion</h2>` })
export class Login {}
@Component({ selector: 'app-forbidden', template: `<h2>Accès refusé</h2>` })
export class Forbidden {}
@Component({ selector: 'app-account', template: `<h2>Mon compte</h2>` })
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
  test('Anonyme sur /account → /login?returnUrl=%2Faccount', async () => {
    const { h, router, go } = await start();
    await go('/account');
    expect(router.url).toBe('/login?returnUrl=%2Faccount');
    expect(h.text('h2')).toBe('Connexion');
  });
  test('Connecté : /account accessible', async () => {
    const { h, router, go, auth } = await start();
    auth.login('Ada', 'user');
    await go('/account');
    expect(router.url).toBe('/account');
    expect(h.text('h2')).toBe('Mon compte');
  });
  test('Utilisateur simple sur /admin → /forbidden', async () => {
    const { h, router, go, auth } = await start();
    auth.login('Ada', 'user');
    await go('/admin');
    expect(router.url).toBe('/forbidden');
    expect(h.text('h2')).toBe('Accès refusé');
  });
  test('Anonyme sur /admin → login (authGuard avant adminGuard)', async () => {
    const { router, go } = await start();
    await go('/admin');
    expect(router.url).toBe('/login?returnUrl=%2Fadmin');
  });
  test('Admin : accès à /admin', async () => {
    const { h, router, go, auth } = await start();
    auth.login('Grace', 'admin');
    await go('/admin');
    expect(router.url).toBe('/admin');
    expect(h.text('h2')).toBe('Administration');
  });
  test('/admin est chargé en lazy (loadComponent)', async () => {
    const admin = mod.routes.find((r) => r.path === 'admin');
    expect(typeof admin?.loadComponent).toBe('function');
    expect(admin?.component).toBe(undefined);
  });
}
```

=== hints ===
- `const auth = inject(AuthService);` directement dans la fonction du guard.
- `router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } })`
- `canActivate: [authGuard, adminGuard]` : les guards s'exécutent dans l'ordre.
