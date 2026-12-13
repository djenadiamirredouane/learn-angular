# Signals ↔ RxJS : toSignal et toObservable

Signals et Observables se complètent :
- **signals** : l'**état** affiché (synchrone, toujours une valeur courante) ;
- **RxJS** : les **événements asynchrones** et leur orchestration dans le temps (debounce, annulation, retry…).

Le package `@angular/core/rxjs-interop` fait le pont entre les deux.

### toSignal : Observable → signal

```ts
import { toSignal } from '@angular/core/rxjs-interop';

export class UserList {
  private readonly api = inject(UserApi);
  readonly users = toSignal(this.api.list(), { initialValue: [] });   // Signal<User[]>
}
```

```html
@for (u of users(); track u.id) { <li>{{ u.name }}</li> }
```

- `toSignal` **s'abonne immédiatement** et **se désabonne automatiquement** à la destruction du composant.
- Sans `initialValue`, le type inclut `undefined` (pas encore de valeur).
- À appeler dans un contexte d'injection (champ ou constructeur).

### toObservable : signal → Observable

Utile pour appliquer des opérateurs temporels à un état stocké dans un signal :

```ts
readonly query = signal('');

readonly results = toSignal(
  toObservable(this.query).pipe(
    debounceTime(300),                       // attendre 300 ms sans frappe
    map((q) => q.trim()),
    distinctUntilChanged(),                  // ignorer si identique
    switchMap((q) => (q ? this.api.search(q) : of([]))),   // annule la recherche précédente
  ),
  { initialValue: [] },
);
```

### Pourquoi `switchMap` ?

L'utilisateur tape « ang », puis « angular ». Deux requêtes partent. Si la réponse de « ang » arrive **après** celle de « angular », un `mergeMap` afficherait de vieux résultats. `switchMap` **se désabonne** de la requête précédente dès qu'une nouvelle valeur arrive : seule la dernière recherche compte.

| Opérateur | Nouvelle valeur pendant qu'une requête est en cours… |
|---|---|
| `switchMap` | annule la précédente (recherche, autocomplete) |
| `concatMap` | attend la fin de la précédente (sauvegardes ordonnées) |
| `mergeMap` | lance en parallèle |
| `exhaustMap` | ignore la nouvelle (bouton « Payer » cliqué deux fois) |

=== quiz ===

? Que fait `toSignal(obs$)` quand le composant est détruit ?
- [ ] Rien, il faut se désabonner à la main
- [x] Il se désabonne automatiquement
- [ ] Il lève une erreur
> `toSignal` est lié au cycle de vie de son contexte d'injection.

? Une recherche envoie une requête à chaque frappe. Quel opérateur garantit que seuls les résultats de la dernière saisie sont affichés ?
- [ ] `mergeMap`
- [x] `switchMap`
- [ ] `concatMap`
- [ ] `map`
> `switchMap` annule l'abonnement à la requête précédente.

? Quel est le type de `toSignal(this.http.get<User[]>('/u'))` sans `initialValue` ?
- [ ] `Signal<User[]>`
- [x] `Signal<User[] | undefined>`
- [ ] `Observable<User[]>`
> Avant la réponse, il n'y a pas encore de valeur : `undefined`.

? Un bouton « Payer » ne doit pas déclencher deux paiements si on double-clique. Quel opérateur choisir ?
- [ ] `switchMap`
- [ ] `mergeMap`
- [x] `exhaustMap`
> `exhaustMap` ignore les nouveaux clics tant que le paiement en cours n'est pas terminé.

=== exercise: Recherche instantanée ===

Un service `CitySearch` (fourni) simule une API : `search(q)` renvoie un Observable qui répond après **50 ms**.

Crée `CityFinder` :

1. Un signal `query` (`''`), lié à l'`<input class="search">` (événement `input`).
2. Un signal `results` obtenu avec `toSignal(toObservable(query).pipe(...), { initialValue: [] })` qui :
   - attend **200 ms** de pause (`debounceTime`)
   - ignore les espaces autour (`trim`) et les valeurs identiques consécutives
   - si la requête fait **moins de 2 caractères**, renvoie `[]` sans appeler l'API
   - sinon appelle `search(q)` en **annulant** la recherche précédente
3. Affiche un `<li>` par résultat.

Le service compte ses appels (`calls`), pour vérifier que tu ne l'appelles pas trop souvent.

=== starter ===

```ts
import { Component, Injectable, inject, signal } from '@angular/core';
import { toSignal, toObservable } from '@angular/core/rxjs-interop';
import { Observable, of, debounceTime, distinctUntilChanged, map, switchMap, delay } from 'rxjs';

/** API simulée (ne pas modifier) */
@Injectable({ providedIn: 'root' })
export class CitySearch {
  calls: string[] = [];
  private readonly cities = ['Paris', 'Lyon', 'Marseille', 'Lille', 'Limoges', 'Nantes', 'Nancy', 'Nice'];

  search(q: string): Observable<string[]> {
    this.calls.push(q);
    const lower = q.toLowerCase();
    return of(this.cities.filter((c) => c.toLowerCase().startsWith(lower))).pipe(delay(50));
  }
}

@Component({
  selector: 'app-city-finder',
  template: `
    <input class="search" placeholder="Ville…" />
    <ul></ul>
  `,
})
export class CityFinder {
}
```

=== solution ===

```ts
import { Component, Injectable, inject, signal } from '@angular/core';
import { toSignal, toObservable } from '@angular/core/rxjs-interop';
import { Observable, of, debounceTime, distinctUntilChanged, map, switchMap, delay } from 'rxjs';

/** API simulée (ne pas modifier) */
@Injectable({ providedIn: 'root' })
export class CitySearch {
  calls: string[] = [];
  private readonly cities = ['Paris', 'Lyon', 'Marseille', 'Lille', 'Limoges', 'Nantes', 'Nancy', 'Nice'];

  search(q: string): Observable<string[]> {
    this.calls.push(q);
    const lower = q.toLowerCase();
    return of(this.cities.filter((c) => c.toLowerCase().startsWith(lower))).pipe(delay(50));
  }
}

@Component({
  selector: 'app-city-finder',
  template: `
    <input class="search" placeholder="Ville…" [value]="query()" (input)="onInput($event)" />
    <ul>
      @for (city of results(); track city) {
        <li>{{ city }}</li>
      }
    </ul>
  `,
})
export class CityFinder {
  private readonly api = inject(CitySearch);
  readonly query = signal('');

  readonly results = toSignal(
    toObservable(this.query).pipe(
      debounceTime(200),
      map((q) => q.trim()),
      distinctUntilChanged(),
      switchMap((q) => (q.length < 2 ? of([]) : this.api.search(q))),
    ),
    { initialValue: [] as string[] },
  );

  onInput(event: Event) {
    this.query.set((event.target as HTMLInputElement).value);
  }
}
```

=== tests ===

```js
async ({ test, expect, mount, mod, sleep }) => {
  test('La saisie met à jour query', async () => {
    const h = await mount(mod.CityFinder);
    await h.type('.search', 'Li');
    expect(h.instance.query()).toBe('Li');
  });
  test('Affiche les résultats après la pause', async () => {
    const h = await mount(mod.CityFinder);
    await h.type('.search', 'li');
    await sleep(350);
    await h.stable();
    expect(h.texts('li')).toEqual(['Lille', 'Limoges']);
  });
  test('Debounce : une frappe rapide = un seul appel', async () => {
    const h = await mount(mod.CityFinder);
    const api = h.get(mod.CitySearch);
    for (const v of ['n', 'na', 'nan', 'nant']) {
      await h.type('.search', v);
      await sleep(30);
    }
    await sleep(350);
    await h.stable();
    expect(api.calls).toEqual(['nant']);
    expect(h.texts('li')).toEqual(['Nantes']);
  });
  test('Moins de 2 caractères : pas d’appel, liste vide', async () => {
    const h = await mount(mod.CityFinder);
    const api = h.get(mod.CitySearch);
    await h.type('.search', 'p');
    await sleep(300);
    await h.stable();
    expect(api.calls).toEqual([]);
    expect(h.qa('li')).toHaveLength(0);
  });
  test('trim + distinctUntilChanged : "ly" puis " ly " = 1 appel', async () => {
    const h = await mount(mod.CityFinder);
    const api = h.get(mod.CitySearch);
    await h.type('.search', 'ly');
    await sleep(300);
    await h.type('.search', ' ly ');
    await sleep(300);
    await h.stable();
    expect(api.calls).toEqual(['ly']);
    expect(h.texts('li')).toEqual(['Lyon']);
  });
  test('switchMap : une ancienne réponse n’écrase pas la nouvelle', async () => {
    const h = await mount(mod.CityFinder);
    await h.type('.search', 'ma');
    await sleep(220); // la recherche "ma" part (réponse dans 50 ms)
    await h.type('.search', 'ni');
    await sleep(240);
    await sleep(100);
    await h.stable();
    expect(h.texts('li')).toEqual(['Nice']);
  });
}
```

=== preview: CityFinder ===

=== hints ===
- `toObservable(this.query).pipe(debounceTime(200), map(q => q.trim()), distinctUntilChanged(), switchMap(...))`
- `switchMap(q => q.length < 2 ? of([]) : this.api.search(q))`
- `toSignal(..., { initialValue: [] as string[] })`
