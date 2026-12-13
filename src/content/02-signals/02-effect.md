# effect() et untracked()

`computed` produit une **valeur**. Pour déclencher une **action** (un effet de bord) quand des signals changent, on utilise `effect` : écrire dans le `localStorage`, envoyer un log, synchroniser une librairie non-Angular…

```ts
import { Component, signal, effect } from '@angular/core';

export class Settings {
  readonly theme = signal<'light' | 'dark'>('light');

  constructor() {
    effect(() => {
      // lit theme() → l'effet se réexécutera quand theme change
      localStorage.setItem('theme', this.theme());
    });
  }
}
```

### Comment ça marche

- L'effet s'exécute **au moins une fois**, puis à chaque fois qu'un signal **lu pendant sa dernière exécution** change.
- L'exécution est **asynchrone** : Angular regroupe les changements et lance l'effet pendant la détection de changements. Faire `set` trois fois de suite ne provoque qu'une seule exécution.
- Il faut un **contexte d'injection** : on crée l'effet dans le constructeur ou dans un initialiseur de champ. Il est détruit automatiquement avec le composant.

### untracked : lire sans s'abonner

Parfois, on veut lire un signal dans un effet sans que ses changements relancent l'effet :

```ts
effect(() => {
  const user = this.currentUser();                          // dépendance suivie
  untracked(() => this.logger.log(user, this.pageCount()));  // pageCount NON suivi
});
```

### Nettoyage

```ts
effect((onCleanup) => {
  const id = setInterval(() => this.tick(), this.delay());
  onCleanup(() => clearInterval(id));   // appelé avant la prochaine exécution et à la destruction
});
```

### ⚠️ Quand NE PAS utiliser effect

Le piège classique est de copier un signal dans un autre :

```ts
// ❌ À éviter
effect(() => this.fullName.set(this.first() + ' ' + this.last()));
// ✅ Une valeur dérivée = computed
fullName = computed(() => this.first() + ' ' + this.last());
```

Un `effect` qui écrit dans des signals crée des mises à jour en cascade, difficiles à suivre. Règle simple : **valeur dérivée → `computed`, action vers l'extérieur → `effect`**.

=== quiz ===

? Dans quel cas `effect` est-il le bon outil ?
- [ ] Calculer `total = prix × quantité`
- [x] Sauvegarder un brouillon dans le `localStorage` à chaque modification
- [ ] Filtrer une liste selon une recherche
- [ ] Mettre un texte en majuscules pour l'affichage
> Les trois autres sont des valeurs dérivées (→ `computed`). Écrire dans le `localStorage` est un effet de bord.

? Dans un effet, on appelle `a.set(1); a.set(2); a.set(3)` ailleurs, de façon synchrone. Combien de fois l'effet qui lit `a()` s'exécute-t-il ?
- [ ] 3 fois
- [x] 1 fois, avec la valeur 3
- [ ] 0 fois
> Les effets sont planifiés : ils s'exécutent après coup avec la dernière valeur.

? À quoi sert `untracked(() => …)` ?
- [ ] À exécuter du code hors de la zone Angular
- [x] À lire des signals sans qu'ils deviennent des dépendances de l'effet ou du computed
- [ ] À désactiver un effet temporairement
> Les signals lus dans `untracked` ne déclenchent pas de réexécution.

? Où peut-on appeler `effect()` dans un composant, sans option particulière ?
- [x] Dans le constructeur
- [x] Dans l'initialiseur d'un champ (`private log = effect(...)`)
- [ ] Dans une méthode appelée au clic
- [ ] Dans `ngOnDestroy`
> `effect` a besoin d'un contexte d'injection, disponible pendant la construction du composant.

=== exercise: Brouillon auto-sauvegardé ===

`DraftEditor` édite un message et doit le sauvegarder automatiquement dans un stockage. Un objet `storage` (une `Map` simplifiée) est fourni.

1. `text` est un signal (`''` au départ) lié au `<textarea>` : l'événement `input` met à jour le signal, et `[value]` affiche sa valeur.
2. Au démarrage, `text` est initialisé avec la valeur trouvée dans `storage.get('draft')`, si elle existe.
3. Un **effect** sauvegarde `text()` dans `storage.set('draft', …)` à chaque changement.
4. Un `computed` `remaining` vaut `140 - nombre de caractères`. Il est affiché dans `<span class="remaining">`.
5. Le bouton `.clear` vide le texte. Il est **désactivé** quand le texte est vide.
6. Chaque exécution de l'effet incrémente `saves` (un signal déjà déclaré). L'effet ne doit **pas** dépendre de `saves`, sinon il se relancerait lui-même.

=== starter ===

```ts
import { Component, signal, computed, effect, untracked } from '@angular/core';

/** Stockage fourni (ne pas modifier) */
export const storage = new Map<string, string>();

@Component({
  selector: 'app-draft',
  template: `
    <textarea rows="3" cols="40"></textarea>
    <p><span class="remaining">140</span> caractères restants · {{ saves() }} sauvegarde(s)</p>
    <button class="clear">Effacer</button>
  `,
})
export class DraftEditor {
  readonly text = signal('');
  readonly saves = signal(0);
}
```

=== solution ===

```ts
import { Component, signal, computed, effect, untracked } from '@angular/core';

/** Stockage fourni (ne pas modifier) */
export const storage = new Map<string, string>();

@Component({
  selector: 'app-draft',
  template: `
    <textarea rows="3" cols="40" [value]="text()" (input)="onInput($event)"></textarea>
    <p><span class="remaining">{{ remaining() }}</span> caractères restants · {{ saves() }} sauvegarde(s)</p>
    <button class="clear" [disabled]="!text()" (click)="text.set('')">Effacer</button>
  `,
})
export class DraftEditor {
  readonly text = signal(storage.get('draft') ?? '');
  readonly saves = signal(0);
  readonly remaining = computed(() => 140 - this.text().length);

  constructor() {
    effect(() => {
      storage.set('draft', this.text());
      untracked(() => this.saves.update((n) => n + 1));
    });
  }

  onInput(event: Event) {
    this.text.set((event.target as HTMLTextAreaElement).value);
  }
}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  test('Le texte saisi met à jour le signal et le compteur', async () => {
    mod.storage.clear();
    const h = await mount(mod.DraftEditor);
    await h.type('textarea', 'Bonjour');
    expect(h.instance.text()).toBe('Bonjour');
    expect(h.text('.remaining')).toBe('133');
  });
  test('remaining est un computed', async () => {
    mod.storage.clear();
    const h = await mount(mod.DraftEditor);
    h.instance.text.set('abc');
    expect(h.instance.remaining()).toBe(137);
  });
  test('L’effet sauvegarde dans storage', async () => {
    mod.storage.clear();
    const h = await mount(mod.DraftEditor);
    await h.type('textarea', 'Salut');
    expect(mod.storage.get('draft')).toBe('Salut');
  });
  test('Le brouillon existant est restauré au démarrage', async () => {
    mod.storage.clear();
    mod.storage.set('draft', 'Déjà là');
    const h = await mount(mod.DraftEditor);
    expect(h.instance.text()).toBe('Déjà là');
    expect(h.q('textarea').value).toBe('Déjà là');
  });
  test('Une sauvegarde par changement, sans boucle infinie', async () => {
    mod.storage.clear();
    const h = await mount(mod.DraftEditor);
    const start = h.instance.saves();
    expect(start).toBe(1);
    await h.type('textarea', 'a');
    await h.type('textarea', 'ab');
    expect(h.instance.saves()).toBe(3);
  });
  test('Effacer vide le texte et est désactivé si vide', async () => {
    mod.storage.clear();
    const h = await mount(mod.DraftEditor);
    expect(h.q('.clear').disabled).toBe(true);
    await h.type('textarea', 'xyz');
    expect(h.q('.clear').disabled).toBe(false);
    await h.click('.clear');
    expect(h.instance.text()).toBe('');
    expect(mod.storage.get('draft')).toBe('');
  });
}
```

=== preview: DraftEditor ===

=== hints ===
- Initialise le signal directement : `signal(storage.get('draft') ?? '')`.
- L'effet se crée dans le `constructor()`.
- `(input)="onInput($event)"` puis `(event.target as HTMLTextAreaElement).value`.
- Pour le compteur de sauvegardes, `untracked(() => this.saves.update(n => n + 1))` garantit que `saves` ne devient pas une dépendance de l'effet.
