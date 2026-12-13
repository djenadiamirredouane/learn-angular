# Control flow : @if, @for, @switch

Pour afficher conditionnellement ou répéter des éléments, Angular a une syntaxe intégrée au template : les **blocs** `@`. Elle remplace les anciennes directives `*ngIf` / `*ngFor`, et ne nécessite **aucun import**.

### @if / @else

```html
@if (user) {
  <p>Bienvenue {{ user.name }}</p>
} @else if (isLoading) {
  <p>Chargement…</p>
} @else {
  <button>Se connecter</button>
}
```

On peut capturer le résultat de la condition avec `as` : `@if (user.address; as addr) { {{ addr.city }} }`.

### @for

```html
<ul>
  @for (todo of todos; track todo.id; let i = $index, last = $last) {
    <li>{{ i + 1 }}. {{ todo.title }} @if (!last) { , }</li>
  } @empty {
    <li>Rien à faire 🎉</li>
  }
</ul>
```

- **`track` est obligatoire**. Il indique à Angular comment reconnaître un élément d'un rendu à l'autre, pour ne recréer que les éléments du DOM qui ont changé. Utilise un identifiant unique (`todo.id`). Pour une liste de primitives stables, `track $index` ou `track item` conviennent.
- Variables disponibles : `$index`, `$first`, `$last`, `$even`, `$odd`, `$count`.
- **`@empty`** s'affiche quand la collection est vide.

### @switch

```html
@switch (status) {
  @case ('draft')   { <span>Brouillon</span> }
  @case ('published') { <span>Publié</span> }
  @default          { <span>Inconnu</span> }
}
```

Pas de « fall-through » comme en JavaScript : un seul `@case` s'affiche, sans besoin de `break`.

### @let

Pour éviter de répéter une expression, `@let` déclare une variable locale au template :

```html
@let total = price * quantity;
<p>Total : {{ total }} €</p>
```

> 💡 Filtrer une liste dans le template (`@for (t of todos.filter(...))`) fonctionne, mais le calcul est refait à chaque rendu. Mieux vaut le faire dans la classe. Avec les signals, ce sera un `computed`.

=== quiz ===

? Pourquoi `track` est-il obligatoire dans `@for` ?
- [ ] Pour trier la liste
- [x] Pour qu'Angular identifie chaque élément et ne recrée que le DOM qui a changé
- [ ] Pour pouvoir utiliser `$index`
- [ ] Pour que `@empty` fonctionne
> Avec une bonne clé de suivi, ajouter un élément en tête de liste ne recrée pas tous les autres nœuds du DOM.

? Quel bloc s'affiche quand la collection d'un `@for` est vide ?
- [ ] `@else`
- [x] `@empty`
- [ ] `@default`
- [ ] `@none`
> `@empty` suit directement le bloc `@for`.

? Quel est le meilleur choix de `track` pour une liste d'objets `{ id, name }` venant d'une API ?
- [ ] `track $index`
- [x] `track item.id`
- [ ] `track item`
- [ ] `track item.name`
> L'identifiant unique et stable est la clé idéale. `$index` change dès qu'on insère ou supprime un élément, et une même référence d'objet peut être recréée à chaque appel à l'API.

? Que faut-il importer dans le composant pour utiliser `@if` et `@for` ?
- [ ] `CommonModule`
- [ ] `NgIf` et `NgFor`
- [x] Rien, c'est intégré au compilateur de templates
> Le control flow fait partie de la syntaxe des templates. `NgIf`/`NgFor` sont l'ancienne approche.

=== exercise: Liste de tâches filtrée ===

`TodoList` reçoit une liste `todos` (déjà fournie) et une propriété `filter` qui vaut `'all'`, `'active'` ou `'done'`.

1. Écris la méthode `visible()`, qui renvoie les tâches selon le filtre : toutes, celles non terminées (`done: false`) ou celles terminées.
2. Dans le template, affiche une `<ul>` avec un `<li>` par tâche visible, au format : `1. Acheter du pain` (numéro = position dans la liste **affichée**, à partir de 1).
3. Ajoute la classe `done` aux `<li>` des tâches terminées.
4. Si aucune tâche n'est visible, affiche à la place `<p class="empty">Aucune tâche</p>`.
5. Les trois boutons `.f-all`, `.f-active`, `.f-done` changent le filtre au clic.

=== starter ===

```ts
import { Component } from '@angular/core';

type Todo = { id: number; title: string; done: boolean };
type Filter = 'all' | 'active' | 'done';

@Component({
  selector: 'app-todo-list',
  template: `
    <nav>
      <button class="f-all">Toutes</button>
      <button class="f-active">À faire</button>
      <button class="f-done">Faites</button>
    </nav>
    <!-- liste ici -->
  `,
  styles: `li.done { text-decoration: line-through; opacity: .6; }`,
})
export class TodoList {
  filter: Filter = 'all';
  todos: Todo[] = [
    { id: 1, title: 'Acheter du pain', done: false },
    { id: 2, title: 'Apprendre @for', done: true },
    { id: 3, title: 'Arroser les plantes', done: false },
  ];

  visible(): Todo[] {
    return [];
  }
}
```

=== solution ===

```ts
import { Component } from '@angular/core';

type Todo = { id: number; title: string; done: boolean };
type Filter = 'all' | 'active' | 'done';

@Component({
  selector: 'app-todo-list',
  template: `
    <nav>
      <button class="f-all" (click)="filter = 'all'">Toutes</button>
      <button class="f-active" (click)="filter = 'active'">À faire</button>
      <button class="f-done" (click)="filter = 'done'">Faites</button>
    </nav>
    @let list = visible();
    @if (list.length) {
      <ul>
        @for (todo of list; track todo.id; let i = $index) {
          <li [class.done]="todo.done">{{ i + 1 }}. {{ todo.title }}</li>
        }
      </ul>
    } @else {
      <p class="empty">Aucune tâche</p>
    }
  `,
  styles: `li.done { text-decoration: line-through; opacity: .6; }`,
})
export class TodoList {
  filter: Filter = 'all';
  todos: Todo[] = [
    { id: 1, title: 'Acheter du pain', done: false },
    { id: 2, title: 'Apprendre @for', done: true },
    { id: 3, title: 'Arroser les plantes', done: false },
  ];

  visible(): Todo[] {
    if (this.filter === 'active') return this.todos.filter((t) => !t.done);
    if (this.filter === 'done') return this.todos.filter((t) => t.done);
    return this.todos;
  }
}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  test('Affiche toutes les tâches numérotées', async () => {
    const h = await mount(mod.TodoList);
    expect(h.texts('li')).toEqual(['1. Acheter du pain', '2. Apprendre @for', '3. Arroser les plantes']);
  });
  test('Classe "done" sur les tâches terminées uniquement', async () => {
    const h = await mount(mod.TodoList);
    expect(h.qa('li').map((li) => li.classList.contains('done'))).toEqual([false, true, false]);
  });
  test('visible() respecte le filtre', async () => {
    const h = await mount(mod.TodoList);
    h.instance.filter = 'done';
    expect(h.instance.visible().map((t) => t.id)).toEqual([2]);
    h.instance.filter = 'active';
    expect(h.instance.visible().map((t) => t.id)).toEqual([1, 3]);
  });
  test('Le bouton "À faire" filtre et renumérote', async () => {
    const h = await mount(mod.TodoList);
    await h.click('.f-active');
    expect(h.texts('li')).toEqual(['1. Acheter du pain', '2. Arroser les plantes']);
    await h.click('.f-all');
    expect(h.qa('li')).toHaveLength(3);
  });
  test('Message "Aucune tâche" quand rien n’est visible', async () => {
    const h = await mount(mod.TodoList);
    expect(h.q('.empty')).toBeNull();
    h.instance.todos = h.instance.todos.map((t) => ({ ...t, done: false }));
    await h.click('.f-done');
    expect(h.qa('li')).toHaveLength(0);
    expect(h.text('.empty')).toBe('Aucune tâche');
  });
}
```

=== preview: TodoList ===

=== hints ===
- `@for (todo of visible(); track todo.id; let i = $index) { … }`
- Un `<p>` n'a rien à faire dans une `<ul>` : enveloppe la liste dans un `@if (…) { <ul>…</ul> } @else { <p>…</p> }`, avec `@let` pour ne calculer `visible()` qu'une fois.
- Dans un event binding, on peut affecter directement : `(click)="filter = 'done'"`.
- `this.todos.filter(t => !t.done)` pour les tâches actives.
