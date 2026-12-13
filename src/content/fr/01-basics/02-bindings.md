# Bindings : propriétés et événements

L'interpolation n'écrit que du texte. Pour piloter le DOM, Angular propose deux sens de liaison :

| Syntaxe | Sens | Exemple |
|---|---|---|
| `[prop]="expr"` | classe → DOM | `<img [src]="avatarUrl">` |
| `(event)="instr"` | DOM → classe | `<button (click)="save()">` |

### Property binding `[ ]`

Les crochets lient une **propriété DOM** (pas un attribut HTML) à une expression :

```html
<button [disabled]="isSaving">Enregistrer</button>
<input [value]="query">
```

Sans crochets, `disabled="isSaving"` donnerait la **chaîne** `"isSaving"`. Avec crochets, c'est l'expression qui est évaluée.

Il existe trois raccourcis très utilisés :

```html
<li [class.active]="isActive">…</li>              <!-- ajoute/retire UNE classe -->
<div [class]="{ done: isDone, late: isLate }">…</div>  <!-- plusieurs classes -->
<div [style.width.px]="width">…</div>             <!-- style avec unité -->
<td [attr.colspan]="span">…</td>                  <!-- vrai attribut HTML (aria-*, colspan…) -->
```

### Event binding `( )`

Les parenthèses écoutent un événement et exécutent une instruction. La variable spéciale **`$event`** contient l'objet événement natif :

```html
<button (click)="count = count + 1">+1</button>
<input (input)="onType($event)">
<input (keyup.enter)="submit()">   <!-- filtre clavier intégré -->
```

```ts
onType(event: Event) {
  this.query = (event.target as HTMLInputElement).value;
}
```

### Variable de template `#ref`

`#nom` sur un élément crée une référence utilisable ailleurs dans le template, souvent plus simple que `$event` :

```html
<input #box (keyup.enter)="add(box.value); box.value = ''">
```

> ⚠️ Les attributs ARIA et `colspan` n'ont pas de propriété DOM équivalente, d'où `[attr.xxx]`.

=== quiz ===

? Quelle est la différence entre `disabled="isLoading"` et `[disabled]="isLoading"` ?
- [ ] Aucune, Angular comprend les deux
- [x] Le premier passe la chaîne "isLoading", le second évalue la propriété `isLoading`
- [ ] Le premier est plus performant
> Sans crochets, la valeur est une chaîne statique. Les crochets indiquent à Angular d'évaluer une expression.

? Comment ajouter la classe `selected` uniquement quand `isSelected` est vrai ?
- [ ] `class="isSelected ? 'selected' : ''"`
- [x] `[class.selected]="isSelected"`
- [ ] `(class)="selected"`
- [ ] `{{ class.selected = isSelected }}`
> `[class.nom]="condition"` ajoute ou retire une seule classe sans toucher aux autres.

? Que contient `$event` dans `(input)="onType($event)"` ?
- [x] L'objet événement natif du DOM (`InputEvent`)
- [ ] La nouvelle valeur du champ, en chaîne
- [ ] Le composant courant
> `$event` est l'objet événement brut. La valeur s'obtient avec `event.target.value` (après un cast en `HTMLInputElement`).

? Comment déclencher `search()` uniquement quand on appuie sur Entrée dans un champ ?
- [ ] `(keyup)="$event.key === 'Enter' && search()"` est la seule façon
- [x] `(keyup.enter)="search()"`
- [ ] `[keyup.enter]="search()"`
> Angular fournit des pseudo-événements clavier : `keyup.enter`, `keydown.escape`, `keydown.shift.a`…

=== exercise: Bouton « J'aime » ===

Complète `LikeButton` :

1. Une propriété `likes = 0` et une propriété `liked = false`.
2. Le `<button class="like">` :
   - affiche `♥ 0`, puis `♥ 1`… (`♥` suivi d'un espace et du nombre)
   - au clic, appelle `toggle()` : si `liked` est faux, il passe à vrai et `likes` augmente de 1. Sinon, l'inverse.
   - porte la classe CSS `active` seulement quand `liked` est vrai
3. Un `<button class="reset">` :
   - le bouton `reset` remet `likes` à 0 et `liked` à false
   - il est **désactivé** (`disabled`) quand `likes` vaut 0

=== starter ===

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-like-button',
  template: `
    <button class="like">♥ ?</button>
    <button class="reset">Reset</button>
  `,
  styles: `
    .like { border: 1px solid #ccc; border-radius: 999px; padding: 4px 12px; background: white; }
    .like.active { background: crimson; color: white; border-color: crimson; }
  `,
})
export class LikeButton {
}
```

=== solution ===

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-like-button',
  template: `
    <button class="like" [class.active]="liked" (click)="toggle()">♥ {{ likes }}</button>
    <button class="reset" [disabled]="likes === 0" (click)="reset()">Reset</button>
  `,
  styles: `
    .like { border: 1px solid #ccc; border-radius: 999px; padding: 4px 12px; background: white; }
    .like.active { background: crimson; color: white; border-color: crimson; }
  `,
})
export class LikeButton {
  likes = 0;
  liked = false;

  toggle() {
    this.liked = !this.liked;
    this.likes += this.liked ? 1 : -1;
  }

  reset() {
    this.likes = 0;
    this.liked = false;
  }
}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  test('Affiche "♥ 0" au départ, sans classe active', async () => {
    const h = await mount(mod.LikeButton);
    expect(h.text('button.like')).toBe('♥ 0');
    expect(h.q('button.like').classList.contains('active')).toBe(false);
  });
  test('Un clic : "♥ 1" + classe active', async () => {
    const h = await mount(mod.LikeButton);
    await h.click('button.like');
    expect(h.text('button.like')).toBe('♥ 1');
    expect(h.q('button.like').classList.contains('active')).toBe(true);
  });
  test('Deuxième clic : retour à "♥ 0" sans classe active', async () => {
    const h = await mount(mod.LikeButton);
    await h.click('button.like');
    await h.click('button.like');
    expect(h.text('button.like')).toBe('♥ 0');
    expect(h.q('button.like').classList.contains('active')).toBe(false);
  });
  test('Reset est désactivé à 0, actif sinon', async () => {
    const h = await mount(mod.LikeButton);
    expect(h.q('button.reset').disabled).toBe(true);
    await h.click('button.like');
    expect(h.q('button.reset').disabled).toBe(false);
  });
  test('Reset remet tout à zéro', async () => {
    const h = await mount(mod.LikeButton);
    await h.click('button.like');
    await h.click('button.reset');
    expect(h.text('button.like')).toBe('♥ 0');
    expect(h.instance.liked).toBe(false);
  });
}
```

=== preview: LikeButton ===

=== hints ===
- `[class.active]="liked"` pour la classe conditionnelle.
- `[disabled]="likes === 0"` pour désactiver le bouton.
- Dans `toggle()` : inverse `liked`, puis ajoute `+1` ou `-1` selon la nouvelle valeur.
