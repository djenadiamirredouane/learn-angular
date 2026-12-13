# Sorties : output()

Les inputs font **descendre** les données. Pour **remonter** une information vers le parent (« l'utilisateur a cliqué », « une note a été choisie »), l'enfant émet un **événement** déclaré avec `output()`.

```ts
import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-todo-item',
  template: `
    <span>{{ title() }}</span>
    <button (click)="deleted.emit(id())">Supprimer</button>
  `,
})
export class TodoItem {
  readonly id = input.required<number>();
  readonly title = input.required<string>();
  readonly deleted = output<number>();      // émet un number
}
```

Le parent écoute l'événement avec la même syntaxe que pour un événement DOM. **`$event`** contient la valeur émise :

```html
@for (t of todos(); track t.id) {
  <app-todo-item [id]="t.id" [title]="t.title" (deleted)="remove($event)" />
}
```

### Le schéma à retenir

```
        [input]  ↓   données
 Parent ─────────────────────▶ Enfant
        ◀─────────────────────
        (output) ↑   événements
```

C'est le pattern **« composant de présentation »** : l'enfant ne sait pas *ce qui* se passe quand on supprime. Il signale seulement l'intention. C'est le parent, qui possède les données, qui décide. L'enfant devient ainsi réutilisable et facile à tester.

### Détails

- `output<void>()` pour un événement sans valeur : `closed.emit()`.
- Nomme les outputs comme des événements, **sans préfixe `on`** : `(deleted)`, `(selected)`, `(valueChange)`. Pas `(onDelete)`.
- Un output n'est **pas** un signal : il n'a pas de valeur courante, il émet ponctuellement.

=== quiz ===

? Dans `(deleted)="remove($event)"`, que contient `$event` ?
- [ ] L'événement `click` natif
- [x] La valeur passée à `deleted.emit(...)`
- [ ] Le composant enfant
> Pour un output de composant, `$event` est la valeur émise.

? Quel nom d'output respecte les conventions Angular ?
- [ ] `onSave`
- [x] `saved`
- [ ] `saveEvent$`
- [ ] `handleSave`
> On nomme l'événement lui-même, sans `on` : côté parent, `(saved)="…"` se lit naturellement.

? Pourquoi l'enfant émet-il `deleted` au lieu de supprimer l'élément lui-même ?
- [ ] Parce qu'un composant ne peut pas modifier de tableau
- [x] Parce que les données appartiennent au parent : l'enfant signale l'intention, le parent décide
- [ ] Pour des raisons de performance
> Un flux de données unidirectionnel rend l'application prévisible et l'enfant réutilisable.

=== exercise: Notation par étoiles ===

1. Crée `StarRating` :
   - input `rating` (nombre, `0` par défaut)
   - output `rated` qui émet un `number`
   - affiche **5** boutons `.star`. Le bouton n°`i` (1 à 5) affiche `★` si `i <= rating()`, sinon `☆`.
   - cliquer sur l'étoile n°`i` émet `i` via `rated`
2. `ReviewForm` (le parent) :
   - possède un signal `note` (`0`)
   - affiche `<app-star-rating [rating]="note()" (rated)="note.set($event)" />`
   - affiche `<p class="note">Note : 3/5</p>`, ou `<p class="note">Pas encore noté</p>` si `note` vaut 0

=== starter ===

```ts
import { Component, input, output, signal } from '@angular/core';

@Component({
  selector: 'app-star-rating',
  template: ``,
  styles: `.star { border: none; background: none; font-size: 24px; color: #f5a623; cursor: pointer; }`,
})
export class StarRating {
  protected readonly stars = [1, 2, 3, 4, 5];
}

@Component({
  selector: 'app-review-form',
  template: ``,
})
export class ReviewForm {
}
```

=== solution ===

```ts
import { Component, input, output, signal } from '@angular/core';

@Component({
  selector: 'app-star-rating',
  template: `
    @for (i of stars; track i) {
      <button class="star" (click)="rated.emit(i)">{{ i <= rating() ? '★' : '☆' }}</button>
    }
  `,
  styles: `.star { border: none; background: none; font-size: 24px; color: #f5a623; cursor: pointer; }`,
})
export class StarRating {
  readonly rating = input(0);
  readonly rated = output<number>();
  protected readonly stars = [1, 2, 3, 4, 5];
}

@Component({
  selector: 'app-review-form',
  imports: [StarRating],
  template: `
    <app-star-rating [rating]="note()" (rated)="note.set($event)" />
    <p class="note">{{ note() ? 'Note : ' + note() + '/5' : 'Pas encore noté' }}</p>
  `,
})
export class ReviewForm {
  readonly note = signal(0);
}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  test('StarRating affiche 5 étoiles selon rating', async () => {
    const h = await mount(mod.StarRating, { inputs: { rating: 2 } });
    expect(h.texts('.star').join('')).toBe('★★☆☆☆');
    await h.setInput('rating', 4);
    expect(h.texts('.star').join('')).toBe('★★★★☆');
  });
  test('rating vaut 0 par défaut', async () => {
    const h = await mount(mod.StarRating);
    expect(h.texts('.star').join('')).toBe('☆☆☆☆☆');
  });
  test('Cliquer la 3e étoile émet 3', async () => {
    const h = await mount(mod.StarRating);
    const emitted = [];
    h.instance.rated.subscribe((v) => emitted.push(v));
    await h.click('.star:nth-of-type(3)');
    expect(emitted).toEqual([3]);
  });
  test('StarRating ne modifie pas lui-même son affichage (données au parent)', async () => {
    const h = await mount(mod.StarRating);
    await h.click('.star:nth-of-type(5)');
    expect(h.texts('.star').join('')).toBe('☆☆☆☆☆');
  });
  test('ReviewForm : "Pas encore noté" puis la note choisie', async () => {
    const h = await mount(mod.ReviewForm);
    expect(h.text('.note')).toBe('Pas encore noté');
    await h.click('.star:nth-of-type(4)');
    expect(h.text('.note')).toBe('Note : 4/5');
    expect(h.texts('.star').join('')).toBe('★★★★☆');
  });
}
```

=== preview: ReviewForm ===

=== hints ===
- `readonly rated = output<number>();` puis `(click)="rated.emit(i)"`.
- Le ternaire dans le template : `{{ i <= rating() ? '★' : '☆' }}`.
- Côté parent, `$event` est le nombre émis : `(rated)="note.set($event)"`.
