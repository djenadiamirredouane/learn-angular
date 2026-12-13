# Cycle de vie et DestroyRef

Un composant naît, s'affiche, se met à jour, puis est détruit. Angular permet d'intervenir à ces moments-là.

### Les hooks utiles au quotidien

```ts
import { Component, OnInit, OnDestroy, input } from '@angular/core';

export class Chart implements OnInit, OnDestroy {
  readonly data = input.required<number[]>();

  constructor() {
    // ⚠️ les inputs ne sont PAS encore disponibles ici
  }

  ngOnInit() {
    // ✅ inputs disponibles : bon endroit pour une initialisation qui en dépend
  }

  ngOnDestroy() {
    // nettoyage : timers, abonnements manuels, écouteurs globaux
  }
}
```

| Hook | Quand |
|---|---|
| `constructor` | création de l'instance : injection, déclaration des signals et effets |
| `ngOnInit` | une fois, après la première réception des inputs |
| `ngOnChanges` | à chaque changement d'input (rarement utile avec les signals : préfère `computed`) |
| `ngAfterViewInit` | la vue (et les `viewChild`) est prête |
| `ngOnDestroy` | juste avant la destruction |

### DestroyRef : le nettoyage sans hook

`DestroyRef` permet d'enregistrer un nettoyage **là où la ressource est créée**, ce qui est plus lisible qu'un `ngOnDestroy` éloigné du code concerné :

```ts
import { DestroyRef, inject } from '@angular/core';

export class Clock {
  readonly now = signal(new Date());

  constructor() {
    const id = setInterval(() => this.now.set(new Date()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(id));
  }
}
```

Ça marche aussi dans un **service** ou une **fonction utilitaire** appelée depuis un contexte d'injection. C'est ce qu'utilisent `takeUntilDestroyed()` et `toSignal()` en interne.

### Rendu : afterNextRender / afterRenderEffect

Pour le code qui a besoin du **DOM réel** (mesurer un élément, initialiser une librairie de graphiques) :

```ts
constructor() {
  afterNextRender(() => {
    this.chart = new ChartLib(this.canvas().nativeElement);   // exécuté une fois, après le premier rendu
  });
}
```

Ces fonctions ne s'exécutent que **dans le navigateur**, jamais pendant le rendu serveur (SSR).

=== quiz ===

? Pourquoi ne pas lire un `input()` dans le constructeur ?
- [ ] C'est interdit par TypeScript
- [x] Les inputs ne sont pas encore reçus du parent à ce moment-là
- [ ] Ça déclenche une boucle infinie
> Le parent fixe les inputs après la création de l'instance. Pour un `input.required`, le lire trop tôt lève une erreur.

? Quel est l'avantage de `inject(DestroyRef).onDestroy(...)` par rapport à `ngOnDestroy` ?
- [ ] Il est exécuté plus tôt
- [x] Le nettoyage est déclaré juste à côté de la ressource, et ça fonctionne aussi hors des composants
- [ ] Il évite la destruction du composant
> On garde ensemble création et nettoyage, et la logique devient réutilisable dans des fonctions.

? Un `setInterval` lancé dans un composant sans nettoyage…
- [ ] … s'arrête tout seul à la destruction
- [x] … continue de tourner après la destruction (fuite mémoire)
- [ ] … lève une erreur à la destruction
> Le navigateur ne connaît pas les composants : un timer non nettoyé tourne pour toujours.

=== exercise: Chronomètre propre ===

1. Écris une **fonction réutilisable** `useInterval(ms, callback)` qui lance un `setInterval` et l'arrête automatiquement grâce à `DestroyRef` (elle s'appelle depuis un contexte d'injection). Elle renvoie une fonction `stop()` pour l'arrêter manuellement.
2. `Stopwatch` :
   - signal `elapsed` (0), incrémenté de 1 toutes les **20 ms** via `useInterval`
   - input `label` (chaîne, obligatoire)
   - une propriété `startedLabel`, remplie dans **`ngOnInit`** avec `` `Départ : ${label}` `` (le constructeur ne verrait pas l'input)
   - affiche `<h3>` avec `startedLabel` et `<span class="elapsed">`
   - bouton `.stop` qui arrête le compteur

Les tests vérifient que le timer s'arrête bien quand le composant est détruit.

=== starter ===

```ts
import { Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';

export function useInterval(ms: number, callback: () => void): () => void {
  setInterval(callback, ms);
  return () => {};
}

@Component({
  selector: 'app-stopwatch',
  template: `
    <h3></h3>
    <span class="elapsed">0</span>
    <button class="stop">Stop</button>
  `,
})
export class Stopwatch {
}
```

=== solution ===

```ts
import { Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';

export function useInterval(ms: number, callback: () => void): () => void {
  const id = setInterval(callback, ms);
  const stop = () => clearInterval(id);
  inject(DestroyRef).onDestroy(stop);
  return stop;
}

@Component({
  selector: 'app-stopwatch',
  template: `
    <h3>{{ startedLabel }}</h3>
    <span class="elapsed">{{ elapsed() }}</span>
    <button class="stop" (click)="stop()">Stop</button>
  `,
})
export class Stopwatch implements OnInit {
  readonly label = input.required<string>();
  readonly elapsed = signal(0);
  startedLabel = '';

  readonly stop = useInterval(20, () => this.elapsed.update((n) => n + 1));

  ngOnInit() {
    this.startedLabel = `Départ : ${this.label()}`;
  }
}
```

=== tests ===

```js
async ({ test, expect, mount, mod, sleep }) => {
  test('ngOnInit construit le label à partir de l’input', async () => {
    const h = await mount(mod.Stopwatch, { inputs: { label: 'Course' } });
    expect(h.text('h3')).toBe('Départ : Course');
  });
  test('Le compteur avance', async () => {
    const h = await mount(mod.Stopwatch, { inputs: { label: 'x' } });
    await sleep(130);
    await h.stable();
    expect(h.instance.elapsed()).toBeGreaterThan(2);
    expect(Number(h.text('.elapsed'))).toBeGreaterThan(2);
  });
  test('Stop arrête le compteur', async () => {
    const h = await mount(mod.Stopwatch, { inputs: { label: 'x' } });
    await sleep(60);
    await h.click('.stop');
    const v = h.instance.elapsed();
    await sleep(100);
    expect(h.instance.elapsed()).toBe(v);
  });
  test('La destruction du composant arrête le timer (DestroyRef)', async () => {
    const h = await mount(mod.Stopwatch, { inputs: { label: 'x' } });
    await sleep(60);
    h.destroy();
    const v = h.instance.elapsed();
    await sleep(100);
    expect(h.instance.elapsed()).toBe(v);
  });
  test('useInterval exige un contexte d’injection (utilise inject)', () => {
    let threw = false;
    try {
      const stop = mod.useInterval(1000, () => {});
      stop();
    } catch {
      threw = true;
    }
    expect(threw).toBe(true);
  });
}
```

=== preview: Stopwatch {"label":"Démo"} ===

=== hints ===
- `const id = setInterval(callback, ms); inject(DestroyRef).onDestroy(() => clearInterval(id));`
- Initialise le champ directement : `readonly stop = useInterval(20, () => …)`. Les initialiseurs de champ sont un contexte d'injection.
- `implements OnInit` et `ngOnInit() { this.startedLabel = … }`.
