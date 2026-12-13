# Directives d'attribut

Un composant = une classe + un template. Une **directive d'attribut** = une classe **sans template**, qui ajoute un **comportement** à un élément existant : changer son style, réagir au survol, gérer un tooltip, mettre le focus…

```ts
import { Directive, input, signal } from '@angular/core';

@Directive({
  selector: '[appHighlight]',             // s'applique à tout élément portant l'attribut appHighlight
  host: {
    '[style.backgroundColor]': 'active() ? color() : null',
    '(mouseenter)': 'active.set(true)',
    '(mouseleave)': 'active.set(false)',
  },
})
export class Highlight {
  readonly color = input('yellow', { alias: 'appHighlight' });
  protected readonly active = signal(false);
}
```

```html
<p appHighlight>Survole-moi</p>
<p appHighlight="lightblue">Moi en bleu</p>
<p [appHighlight]="favoriteColor()">Couleur dynamique</p>
```

### La propriété `host`

C'est la façon recommandée d'agir sur l'**élément hôte**, avec la même syntaxe que dans un template :

| Dans `host` | Effet |
|---|---|
| `'[class.active]': 'isActive()'` | property binding sur l'hôte |
| `'[attr.aria-expanded]': 'open()'` | attribut |
| `'(click)': 'toggle()'` | écoute d'événement |
| `'(document:keydown.escape)': 'close()'` | événement global (`window:` / `document:`) |
| `'role': 'button'` | attribut statique |

Les décorateurs `@HostBinding` / `@HostListener` font la même chose, mais `host` est préféré dans le code moderne.

### Accéder à l'élément

Si on a besoin du nœud DOM lui-même :

```ts
private readonly el = inject(ElementRef<HTMLElement>);
focus() { this.el.nativeElement.focus(); }
```

### Utilisation

Comme un composant, une directive doit être ajoutée aux `imports` du composant qui l'utilise. L'astuce de l'**alias** égal au sélecteur (`appHighlight`) permet d'écrire `appHighlight="red"` : l'attribut sert à la fois à appliquer la directive et à passer sa valeur.

> 💡 Les composants peuvent aussi utiliser `host` : `host: { class: 'card' }` ajoute la classe `card` à `<app-card>`.

=== quiz ===

? Quelle est la différence entre un composant et une directive d'attribut ?
- [ ] Une directive ne peut pas avoir d'inputs
- [x] Une directive n'a pas de template : elle modifie le comportement d'un élément existant
- [ ] Une directive ne peut s'appliquer qu'aux `<div>`
> Un composant est en fait une directive *avec* un template.

? Avec `selector: '[appTooltip]'`, quel élément reçoit la directive ?
- [ ] `<app-tooltip>`
- [x] `<button appTooltip="Aide">`
- [ ] `<button class="appTooltip">`
> Les crochets dans le sélecteur ciblent un **attribut**.

? Que fait `host: { '(document:keydown.escape)': 'close()' }` ?
- [ ] Écoute Échap seulement quand l'élément a le focus
- [x] Écoute la touche Échap sur tout le document
- [ ] Ajoute un attribut `keydown` au document
> Le préfixe `document:` (ou `window:`) écoute un événement global. Il est retiré automatiquement à la destruction.

=== exercise: Directive de tooltip ===

Crée une directive `Tooltip` :

1. Sélecteur `[appTooltip]`, avec un input `text` dont l'alias est `appTooltip` (pour écrire `appTooltip="Aide"`).
2. Un signal `visible` (`false`) : `true` sur `mouseenter` et `focus`, `false` sur `mouseleave` et `blur` (via `host`).
3. Sur l'hôte :
   - l'attribut `aria-label` vaut le texte
   - la classe `has-tooltip` est **toujours** présente
   - la classe `tooltip-open` est présente quand `visible()` est vrai
   - l'attribut `data-tooltip` vaut le texte quand visible, et est **absent** sinon (`null`)
4. Dans `Toolbar`, applique la directive à 2 boutons : `.save` avec `appTooltip="Enregistrer"`, `.del` avec `[appTooltip]="deleteLabel"`.

Le CSS fourni affiche la bulle à partir de `data-tooltip`.

=== starter ===

```ts
import { Component, Directive, input, signal } from '@angular/core';

export class Tooltip {
}

@Component({
  selector: 'app-toolbar',
  template: `
    <button class="save">💾</button>
    <button class="del">🗑️</button>
  `,
  styles: `
    button { position: relative; margin: 30px 8px 0; font-size: 18px; }
    button[data-tooltip]::after {
      content: attr(data-tooltip); position: absolute; bottom: 110%; left: 50%; transform: translateX(-50%);
      background: #222; color: white; font-size: 12px; padding: 3px 8px; border-radius: 4px; white-space: nowrap;
    }
  `,
})
export class Toolbar {
  deleteLabel = 'Supprimer définitivement';
}
```

=== solution ===

```ts
import { Component, Directive, input, signal } from '@angular/core';

@Directive({
  selector: '[appTooltip]',
  host: {
    class: 'has-tooltip',
    '[attr.aria-label]': 'text()',
    '[class.tooltip-open]': 'visible()',
    '[attr.data-tooltip]': 'visible() ? text() : null',
    '(mouseenter)': 'visible.set(true)',
    '(focus)': 'visible.set(true)',
    '(mouseleave)': 'visible.set(false)',
    '(blur)': 'visible.set(false)',
  },
})
export class Tooltip {
  readonly text = input('', { alias: 'appTooltip' });
  readonly visible = signal(false);
}

@Component({
  selector: 'app-toolbar',
  imports: [Tooltip],
  template: `
    <button class="save" appTooltip="Enregistrer">💾</button>
    <button class="del" [appTooltip]="deleteLabel">🗑️</button>
  `,
  styles: `
    button { position: relative; margin: 30px 8px 0; font-size: 18px; }
    button[data-tooltip]::after {
      content: attr(data-tooltip); position: absolute; bottom: 110%; left: 50%; transform: translateX(-50%);
      background: #222; color: white; font-size: 12px; padding: 3px 8px; border-radius: 4px; white-space: nowrap;
    }
  `,
})
export class Toolbar {
  deleteLabel = 'Supprimer définitivement';
}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  const hover = async (h, sel, type) => {
    h.q(sel).dispatchEvent(new Event(type));
    await h.stable();
  };
  test('aria-label et classe has-tooltip', async () => {
    const h = await mount(mod.Toolbar);
    expect(h.q('.save').getAttribute('aria-label')).toBe('Enregistrer');
    expect(h.q('.del').getAttribute('aria-label')).toBe('Supprimer définitivement');
    expect(h.q('.save').classList.contains('has-tooltip')).toBe(true);
  });
  test('Fermé par défaut : pas de data-tooltip', async () => {
    const h = await mount(mod.Toolbar);
    expect(h.q('.save').hasAttribute('data-tooltip')).toBe(false);
    expect(h.q('.save').classList.contains('tooltip-open')).toBe(false);
  });
  test('mouseenter ouvre, mouseleave ferme', async () => {
    const h = await mount(mod.Toolbar);
    await hover(h, '.save', 'mouseenter');
    expect(h.q('.save').getAttribute('data-tooltip')).toBe('Enregistrer');
    expect(h.q('.save').classList.contains('tooltip-open')).toBe(true);
    expect(h.q('.del').hasAttribute('data-tooltip')).toBe(false);
    await hover(h, '.save', 'mouseleave');
    expect(h.q('.save').hasAttribute('data-tooltip')).toBe(false);
  });
  test('focus / blur fonctionnent aussi (clavier)', async () => {
    const h = await mount(mod.Toolbar);
    await hover(h, '.del', 'focus');
    expect(h.q('.del').getAttribute('data-tooltip')).toBe('Supprimer définitivement');
    await hover(h, '.del', 'blur');
    expect(h.q('.del').classList.contains('tooltip-open')).toBe(false);
  });
  test('Le texte suit la donnée du parent', async () => {
    const h = await mount(mod.Toolbar);
    h.instance.deleteLabel = 'Corbeille';
    h.ref.changeDetectorRef.markForCheck();
    await h.stable();
    expect(h.q('.del').getAttribute('aria-label')).toBe('Corbeille');
  });
}
```

=== preview: Toolbar ===

=== hints ===
- `readonly text = input('', { alias: 'appTooltip' });`
- `'[attr.data-tooltip]': 'visible() ? text() : null'` : la valeur `null` retire l'attribut.
- Une classe statique sur l'hôte : `class: 'has-tooltip'` dans `host`.
