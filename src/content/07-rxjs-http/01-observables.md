# Observables et opérateurs RxJS

Un signal représente une **valeur qui change**. Un **Observable** représente un **flux d'événements dans le temps** : des frappes clavier, des réponses HTTP, des messages WebSocket, un minuteur. Angular utilise RxJS pour `HttpClient`, le router et les formulaires (`valueChanges`).

```ts
import { Observable, of, from, interval } from 'rxjs';

const a$ = of(1, 2, 3);                  // émet 1, 2, 3 puis se termine
const b$ = from([10, 20]);               // depuis un tableau (ou une Promise)
const c$ = interval(1000);               // 0, 1, 2… chaque seconde, sans fin

const sub = a$.subscribe({
  next: (v) => console.log(v),
  error: (e) => console.error(e),
  complete: () => console.log('fini'),
});
sub.unsubscribe();                        // arrêter l'écoute
```

Un Observable est **paresseux** : rien ne se passe tant que personne n'a appelé `subscribe`. Par convention, on suffixe son nom par `$`.

### Les opérateurs : `pipe()`

On transforme un flux en chaînant des **opérateurs** dans `pipe` :

```ts
import { map, filter, take, scan, distinctUntilChanged } from 'rxjs';

of(1, 2, 3, 4, 5).pipe(
  filter((n) => n % 2 === 1),      // 1, 3, 5
  map((n) => n * 10),              // 10, 30, 50
  scan((acc, n) => acc + n, 0),    // cumul : 10, 40, 90
  take(2),                         // 10, 40 puis complete
);
```

| Opérateur | Rôle |
|---|---|
| `map`, `filter` | comme sur les tableaux, mais dans le temps |
| `scan` | accumulateur (`reduce` qui émet à chaque étape) |
| `take(n)`, `first()` | ne garder que les n premières valeurs |
| `distinctUntilChanged()` | ignorer les répétitions consécutives |
| `debounceTime(ms)` | attendre une pause (frappe clavier) |
| `switchMap` | passer à un autre Observable en **annulant** le précédent |
| `catchError` | intercepter une erreur et renvoyer un flux de secours |

### Créer son Observable

```ts
const clock$ = new Observable<number>((subscriber) => {
  const id = setInterval(() => subscriber.next(Date.now()), 1000);
  return () => clearInterval(id);      // nettoyage à l'unsubscribe
});
```

### Le piège : les fuites d'abonnement

Un `subscribe` sur un flux infini (`interval`, `valueChanges`…) dans un composant doit être arrêté à la destruction. Le plus simple :

```ts
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

constructor() {
  interval(1000).pipe(takeUntilDestroyed()).subscribe(…);
}
```

Encore mieux : convertir en signal avec `toSignal`, qui gère cela tout seul. On le verra deux sections plus loin.

=== quiz ===

? Que se passe-t-il si on crée `http.get('/api')` sans jamais appeler `subscribe` ?
- [ ] La requête part quand même
- [x] Rien, l'Observable est paresseux : aucune requête n'est envoyée
- [ ] Une erreur est levée
> Les Observables « froids » ne démarrent qu'à l'abonnement.

? Que produit `of(1, 2, 3, 4).pipe(filter(n => n > 1), map(n => n * 2))` ?
- [ ] 2, 4, 6, 8
- [x] 4, 6, 8
- [ ] 2, 3, 4
> `filter` laisse passer 2, 3, 4 ; `map` les double.

? Quel opérateur émet le cumul à chaque nouvelle valeur ?
- [ ] `reduce`
- [x] `scan`
- [ ] `map`
- [ ] `merge`
> `reduce` n'émet qu'à la fin (et donc jamais pour un flux infini). `scan` émet à chaque étape.

? Pourquoi faut-il se désabonner d'un `interval` dans un composant ?
- [ ] Ce n'est pas nécessaire, Angular le fait toujours
- [x] Sinon le flux continue après la destruction du composant (fuite mémoire)
- [ ] Parce que `interval` lève une erreur à la destruction
> `takeUntilDestroyed()` ou `toSignal` règlent le problème.

=== exercise: Pipeline de données ===

Écris des fonctions qui **renvoient des Observables** (pas de composant ici, les tests s'abonnent eux-mêmes) :

1. `evenSquares(source$)` : garde les nombres pairs et les élève au carré.
2. `runningTotal(source$)` : émet le cumul des valeurs à chaque étape (`[1, 2, 3]` → `1, 3, 6`).
3. `firstLongWords(words$, n)` : garde les mots de **plus de 4 lettres**, **en majuscules**, et seulement les `n` premiers, sans répétitions consécutives.
4. `countdown(from)` : un `Observable<number>` créé **à la main** (`new Observable`) qui émet `from`, `from - 1`… jusqu'à `0` puis se **termine** (`complete`). Il émet de façon synchrone, sans timer.

=== starter ===

```ts
import { Observable, map, filter, scan, take, distinctUntilChanged } from 'rxjs';

export function evenSquares(source$: Observable<number>): Observable<number> {
  return source$;
}

export function runningTotal(source$: Observable<number>): Observable<number> {
  return source$;
}

export function firstLongWords(words$: Observable<string>, n: number): Observable<string> {
  return words$;
}

export function countdown(from: number): Observable<number> {
  return new Observable<number>((subscriber) => {
  });
}
```

=== solution ===

```ts
import { Observable, map, filter, scan, take, distinctUntilChanged } from 'rxjs';

export function evenSquares(source$: Observable<number>): Observable<number> {
  return source$.pipe(
    filter((n) => n % 2 === 0),
    map((n) => n * n),
  );
}

export function runningTotal(source$: Observable<number>): Observable<number> {
  return source$.pipe(scan((acc, n) => acc + n, 0));
}

export function firstLongWords(words$: Observable<string>, n: number): Observable<string> {
  return words$.pipe(
    filter((w) => w.length > 4),
    map((w) => w.toUpperCase()),
    distinctUntilChanged(),
    take(n),
  );
}

export function countdown(from: number): Observable<number> {
  return new Observable<number>((subscriber) => {
    for (let i = from; i >= 0; i--) subscriber.next(i);
    subscriber.complete();
  });
}
```

=== tests ===

```js
async ({ test, expect, mod, lib }) => {
  const { of, from, toArray, firstValueFrom } = lib.rxjs;
  const all = (obs$) => firstValueFrom(obs$.pipe(toArray()));
  test('evenSquares', async () => {
    expect(await all(mod.evenSquares(of(1, 2, 3, 4, 5, 6)))).toEqual([4, 16, 36]);
  });
  test('runningTotal', async () => {
    expect(await all(mod.runningTotal(of(1, 2, 3, 4)))).toEqual([1, 3, 6, 10]);
  });
  test('firstLongWords : filtre, majuscules, n premiers', async () => {
    const words = from(['chat', 'cheval', 'souris', 'rat', 'éléphant', 'lion']);
    expect(await all(mod.firstLongWords(words, 2))).toEqual(['CHEVAL', 'SOURIS']);
  });
  test('firstLongWords : pas de répétitions consécutives', async () => {
    const words = from(['angular', 'Angular', 'signal', 'signal', 'rxjs', 'effect']);
    expect(await all(mod.firstLongWords(words, 10))).toEqual(['ANGULAR', 'SIGNAL', 'EFFECT']);
  });
  test('firstLongWords s’arrête après n (flux infini)', async () => {
    const { interval, map } = lib.rxjs;
    const infinite = interval(1).pipe(map((i) => 'mot' + i + 'xx'));
    expect(await all(mod.firstLongWords(infinite, 3))).toEqual(['MOT0XX', 'MOT1XX', 'MOT2XX']);
  });
  test('countdown émet puis se termine', async () => {
    expect(await all(mod.countdown(3))).toEqual([3, 2, 1, 0]);
    let completed = false;
    mod.countdown(0).subscribe({ complete: () => (completed = true) });
    expect(completed).toBe(true);
  });
}
```

=== hints ===
- `source$.pipe(filter(...), map(...))` : l'ordre des opérateurs compte.
- `scan((acc, n) => acc + n, 0)`
- Dans `firstLongWords`, mets `take(n)` en dernier, après `distinctUntilChanged()`.
- `subscriber.next(i)` dans une boucle, puis `subscriber.complete()`.
