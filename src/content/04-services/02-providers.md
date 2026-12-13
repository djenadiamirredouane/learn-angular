# Providers et InjectionToken

`providedIn: 'root'` couvre la majorité des cas. Mais la DI d'Angular peut faire plus : fournir une **valeur de configuration**, **remplacer** une implémentation, ou créer une instance **par composant**.

### InjectionToken : injecter autre chose qu'une classe

Une interface TypeScript n'existe pas à l'exécution, donc elle ne peut pas servir de clé d'injection. On crée un **jeton** :

```ts
import { InjectionToken, inject } from '@angular/core';

export interface AppConfig { apiUrl: string; pageSize: number }

export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG');

// Fourni au démarrage (app.config.ts)
providers: [{ provide: APP_CONFIG, useValue: { apiUrl: '/api', pageSize: 20 } }]

// Utilisé n'importe où
const config = inject(APP_CONFIG);
```

Un jeton peut aussi avoir une **valeur par défaut** :

```ts
export const PAGE_SIZE = new InjectionToken<number>('PAGE_SIZE', { factory: () => 10 });
```

### Les recettes de provider

```ts
{ provide: Logger, useClass: ConsoleLogger }           // une autre classe
{ provide: APP_CONFIG, useValue: { … } }               // une valeur
{ provide: Storage, useFactory: () => window.localStorage }   // une fonction (peut appeler inject())
{ provide: OldLogger, useExisting: Logger }            // un alias vers un autre provider
```

`useClass` est très utile pour les tests ou les environnements : on remplace `PaymentService` par `FakePaymentService` sans toucher au code des composants.

### Providers au niveau d'un composant

```ts
@Component({
  selector: 'app-editor',
  providers: [EditorState],        // ← une instance PAR <app-editor>
  template: `…`,
})
export class Editor {
  private readonly state = inject(EditorState);
}
```

Chaque `<app-editor>` a **sa propre** instance de `EditorState`, partagée avec ses enfants et détruite avec lui. C'est une hiérarchie : Angular cherche le provider le plus proche en remontant l'arbre des composants, jusqu'à la racine.

```
root injector        → CartService (singleton)
 └─ <app-editor>     → EditorState #1
     └─ <app-toolbar>  inject(EditorState) → #1
 └─ <app-editor>     → EditorState #2
```

=== quiz ===

? Pourquoi a-t-on besoin d'un `InjectionToken` pour injecter une configuration `AppConfig` (une interface) ?
- [ ] Parce que les interfaces sont trop lourdes
- [x] Parce que les interfaces disparaissent à la compilation et ne peuvent pas servir de clé à l'exécution
- [ ] Parce qu'on ne peut injecter que des services
> Il faut une clé qui existe à l'exécution : une classe ou un `InjectionToken`.

? Deux `<app-editor>` déclarent `providers: [EditorState]`. Combien d'instances de `EditorState` existent ?
- [ ] 1
- [x] 2, une par composant
- [ ] 0, il faut `providedIn: 'root'`
> Un provider de composant crée une instance par instance de ce composant.

? Quelle recette remplace une classe par une autre implémentation ?
- [ ] `useValue`
- [x] `useClass`
- [ ] `useExisting`
- [ ] `useToken`
> `{ provide: Logger, useClass: ConsoleLogger }` : qui injecte `Logger` reçoit un `ConsoleLogger`.

? Un composant enfant injecte `EditorState`, fourni par son parent `<app-editor>` et aussi en `root`. Laquelle reçoit-il ?
- [x] Celle du parent `<app-editor>`, la plus proche
- [ ] Celle de `root`
- [ ] Une erreur : provider ambigu
> La résolution remonte l'arbre et s'arrête au premier injecteur qui fournit le jeton.

=== exercise: Compteurs indépendants et configurés ===

1. Crée un `InjectionToken<number>` nommé `STEP` avec une **valeur par défaut** de `1` (`factory`).
2. Crée un service `CounterState` (**sans** `providedIn`) avec un signal `value` (0) et une méthode `increment()` qui ajoute `inject(STEP)` à la valeur.
3. `Counter` doit avoir **sa propre** instance de `CounterState` (provider de composant). Il affiche `<span class="value">` et un bouton `.inc`.
4. `Board` affiche :
   - deux `<app-counter>` **indépendants** à l'intérieur de `<div class="default">`
   - un troisième dans un composant `FastZone`, qui fournit `STEP` avec la valeur `10` et affiche `<app-counter />` dans `<div class="fast">`

=== starter ===

```ts
import { Component, Injectable, InjectionToken, inject, signal } from '@angular/core';

export class CounterState {
}

@Component({
  selector: 'app-counter',
  template: `<span class="value">0</span> <button class="inc">+</button>`,
})
export class Counter {}

@Component({
  selector: 'app-fast-zone',
  template: ``,
})
export class FastZone {}

@Component({
  selector: 'app-board',
  template: ``,
})
export class Board {}
```

=== solution ===

```ts
import { Component, Injectable, InjectionToken, inject, signal } from '@angular/core';

export const STEP = new InjectionToken<number>('STEP', { factory: () => 1 });

@Injectable()
export class CounterState {
  private readonly step = inject(STEP);
  readonly value = signal(0);

  increment() {
    this.value.update((v) => v + this.step);
  }
}

@Component({
  selector: 'app-counter',
  providers: [CounterState],
  template: `<span class="value">{{ state.value() }}</span> <button class="inc" (click)="state.increment()">+</button>`,
})
export class Counter {
  protected readonly state = inject(CounterState);
}

@Component({
  selector: 'app-fast-zone',
  imports: [Counter],
  providers: [{ provide: STEP, useValue: 10 }],
  template: `<div class="fast"><app-counter /></div>`,
})
export class FastZone {}

@Component({
  selector: 'app-board',
  imports: [Counter, FastZone],
  template: `
    <div class="default"><app-counter /><app-counter /></div>
    <app-fast-zone />
  `,
})
export class Board {}
```

=== tests ===

```js
async ({ test, expect, mount, mod, lib }) => {
  test('STEP est un InjectionToken avec 1 par défaut', async () => {
    expect(mod.STEP).toBeInstanceOf(lib.core.InjectionToken);
    const h = await mount(mod.Counter);
    expect(h.get(mod.STEP)).toBe(1);
  });
  test('Counter a sa propre instance de CounterState', async () => {
    const h = await mount(mod.Counter);
    const state = h.get(mod.CounterState);
    expect(state).toBeInstanceOf(mod.CounterState);
    await h.click('.inc');
    expect(state.value()).toBe(1);
    expect(h.text('.value')).toBe('1');
  });
  test('Les deux compteurs du Board sont indépendants', async () => {
    const h = await mount(mod.Board);
    const [first] = h.qa('.default app-counter');
    first.querySelector('.inc').click();
    first.querySelector('.inc').click();
    await h.stable();
    expect(h.texts('.default .value')).toEqual(['2', '0']);
  });
  test('Dans FastZone, le pas vaut 10', async () => {
    const h = await mount(mod.Board);
    h.q('.fast .inc').click();
    await h.stable();
    h.q('.fast .inc').click();
    await h.stable();
    expect(h.text('.fast .value')).toBe('20');
    expect(h.texts('.default .value')).toEqual(['0', '0']);
  });
  test('CounterState n’est pas un singleton root', async () => {
    const h = await mount(mod.Board);
    let threw = false;
    try {
      h.app.injector.get(mod.CounterState);
    } catch {
      threw = true;
    }
    expect(threw).toBe(true);
  });
}
```

=== preview: Board ===

=== hints ===
- `new InjectionToken<number>('STEP', { factory: () => 1 })`
- `@Injectable()` sans `providedIn`, puis `providers: [CounterState]` dans `Counter`.
- Dans `FastZone` : `providers: [{ provide: STEP, useValue: 10 }]`.
