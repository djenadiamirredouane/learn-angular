# Premier composant

Une application Angular est un **arbre de composants**. Un composant, c'est une classe TypeScript (l'état et la logique) associée à un **template** HTML (l'affichage), le tout décrit par le décorateur `@Component`.

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-hello',            // la balise qui l'insère : <app-hello />
  template: `
    <h1>Bonjour {{ name }} !</h1>
    <p>Tu as {{ age + 1 }} ans l'an prochain.</p>
  `,
  styles: `h1 { color: crimson; }`, // styles encapsulés : ne fuient pas ailleurs
})
export class Hello {
  name = 'Ada';
  age = 36;
}
```

### Les points clés

- **`selector`** : le nom de la balise. Par convention, on le préfixe (`app-…`) pour éviter les collisions avec des balises HTML natives.
- **`template`** ou **`templateUrl`** : le template inline (comme ici) ou un fichier `.html` séparé. Dans un vrai projet, les gros templates vont dans un fichier séparé.
- **Interpolation `{{ … }}`** : évalue une expression TypeScript *du composant* et l'insère comme **texte**. Le HTML éventuel est échappé, donc pas d'injection.
- **Standalone par défaut** : depuis Angular 19, il n'y a plus de `NgModule` à déclarer. Pour utiliser un autre composant, une directive ou un pipe dans le template, on l'ajoute au tableau **`imports`** du composant.

```ts
@Component({
  selector: 'app-root',
  imports: [Hello],                  // sans ça : erreur "app-hello is not a known element"
  template: `<app-hello />`,
})
export class App {}
```

### Ce qu'on peut mettre dans `{{ }}`

Des expressions simples : propriétés, appels de méthodes, opérateurs, ternaires (`{{ isAdmin ? 'Admin' : 'Invité' }}`). Pas d'affectation (`=`), pas de `new`, pas de `;`. Une règle d'or : **le template affiche, la classe calcule**. Si l'expression devient longue, crée une propriété ou un `computed` (on le verra avec les signals).

> 💡 Les propriétés utilisées seulement par le template peuvent être `protected` : elles restent accessibles au template sans faire partie de l'API publique du composant.

=== quiz ===

? À quoi sert la propriété `selector` du décorateur `@Component` ?
- [ ] À choisir le fichier CSS du composant
- [x] À définir la balise HTML qui insère le composant
- [ ] À nommer la classe du composant
- [ ] À sélectionner les éléments du DOM à modifier
> Le `selector` est le nom de la balise : `selector: 'app-hello'` → `<app-hello />` dans un template parent.

? Un composant `App` utilise `<app-card />` dans son template. Que faut-il faire pour que ça fonctionne ?
- [ ] Déclarer `Card` dans un `NgModule`
- [x] Ajouter `Card` au tableau `imports` du composant `App`
- [ ] Rien, Angular trouve tous les composants automatiquement
- [ ] Importer `Card` dans `main.ts`
> Les composants sont standalone : chacun déclare lui-même, via `imports`, ce que son template utilise.

? Que produit `{{ '<b>salut</b>' }}` dans la page ?
- [x] Le texte littéral `<b>salut</b>`, balises comprises
- [ ] Le mot « salut » en gras
- [ ] Une erreur de compilation
> L'interpolation insère du **texte** : le HTML est échappé, ce qui protège des injections (XSS).

? Lesquelles de ces expressions sont valides dans une interpolation ?
- [x] `{{ price * quantity }}`
- [x] `{{ user.isAdmin ? 'Admin' : 'Invité' }}`
- [ ] `{{ count = count + 1 }}`
- [x] `{{ getFullName() }}`
> Les affectations sont interdites dans `{{ }}`. Calculs, ternaires et appels de méthodes sont autorisés.

=== exercise: Carte de profil ===

Complète le composant `ProfileCard` :

1. Ajoute les propriétés `firstName = 'Grace'`, `lastName = 'Hopper'` et `skills = 3`.
2. Dans le template, affiche :
   - un `<h2>` contenant le **nom complet** : `Grace Hopper`
   - un `<p class="skills">` contenant : `3 compétences`
   - un `<p class="initials">` contenant les initiales : `GH` (calcule-les avec une méthode `initials()`)
3. Le composant `App` doit afficher la carte : importe `ProfileCard` et utilise sa balise `<app-profile-card />`.

Garde bien les `export` : les tests en ont besoin.

=== starter ===

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-profile-card',
  template: `
    <!-- ton template ici -->
  `,
})
export class ProfileCard {
  // tes propriétés ici
}

@Component({
  selector: 'app-root',
  template: `<h1>Équipe</h1>`,
})
export class App {}
```

=== solution ===

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-profile-card',
  template: `
    <h2>{{ firstName }} {{ lastName }}</h2>
    <p class="skills">{{ skills }} compétences</p>
    <p class="initials">{{ initials() }}</p>
  `,
})
export class ProfileCard {
  firstName = 'Grace';
  lastName = 'Hopper';
  skills = 3;

  initials() {
    return this.firstName[0] + this.lastName[0];
  }
}

@Component({
  selector: 'app-root',
  imports: [ProfileCard],
  template: `
    <h1>Équipe</h1>
    <app-profile-card />
  `,
})
export class App {}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  test('Le <h2> affiche le nom complet', async () => {
    const h = await mount(mod.ProfileCard);
    expect(h.text('h2')).toBe('Grace Hopper');
  });
  test('Le nombre de compétences est affiché', async () => {
    const h = await mount(mod.ProfileCard);
    expect(h.text('p.skills')).toBe('3 compétences');
  });
  test('initials() renvoie "GH" et est affiché', async () => {
    const h = await mount(mod.ProfileCard);
    expect(typeof h.instance.initials).toBe('function');
    expect(h.instance.initials()).toBe('GH');
    expect(h.text('p.initials')).toBe('GH');
  });
  test('Les initiales suivent les données', async () => {
    const h = await mount(mod.ProfileCard);
    h.instance.firstName = 'Alan';
    h.instance.lastName = 'Turing';
    h.ref.changeDetectorRef.detectChanges();
    expect(h.text('p.initials')).toBe('AT');
  });
  test('App affiche <app-profile-card>', async () => {
    const h = await mount(mod.App);
    expect(h.q('app-profile-card')).toBeTruthy();
    expect(h.text('app-profile-card h2')).toBe('Grace Hopper');
  });
}
```

=== preview: App ===

=== hints ===
- Le nom complet : deux interpolations côte à côte, `{{ firstName }} {{ lastName }}`.
- `this.firstName[0]` donne la première lettre d'une chaîne.
- `imports: [ProfileCard]` dans le `@Component` de `App`.
