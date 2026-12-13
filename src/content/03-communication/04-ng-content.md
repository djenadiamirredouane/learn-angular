# Projection de contenu : ng-content

Les inputs transmettent des **données**. Pour transmettre du **contenu HTML**, par exemple le corps d'une carte ou d'une modale, on utilise la **projection** avec `<ng-content>`.

```ts
@Component({
  selector: 'app-card',
  template: `
    <article class="card">
      <ng-content />          <!-- le contenu placé entre <app-card>…</app-card> arrive ici -->
    </article>
  `,
})
export class Card {}
```

```html
<app-card>
  <h3>Titre</h3>
  <p>N'importe quel HTML, ou d'autres composants.</p>
</app-card>
```

### Plusieurs emplacements : `select`

Un composant peut proposer plusieurs **slots**, ciblés par un sélecteur CSS :

```ts
template: `
  <header><ng-content select="[card-title]" /></header>
  <section><ng-content /></section>                       <!-- tout le reste -->
  <footer><ng-content select="app-card-actions, .actions" /></footer>
`
```

```html
<app-card>
  <h3 card-title>Facture #42</h3>
  <p>Montant : 120 €</p>
  <div class="actions"><button>Payer</button></div>
</app-card>
```

- `select` accepte un nom de balise, une classe, un attribut ou une liste séparée par des virgules.
- Le `<ng-content />` **sans `select`** reçoit tout ce qui n'a été capturé par aucun autre slot.
- Un contenu de remplacement peut être placé **dans** `<ng-content>` : `<ng-content select="[icon]">📄</ng-content>`. Il s'affiche si rien n'est projeté.

### À savoir

- Le contenu projeté appartient au **parent** : ses bindings utilisent les données du parent, pas celles de la carte.
- `<ng-content>` ne se met pas dans un `@if` pour afficher le contenu « plus tard » : il est toujours créé par le parent. Pour du contenu vraiment conditionnel, on utilise des `ng-template`, qu'on verra plus tard.

=== quiz ===

? Où apparaît le contenu placé entre `<app-card>` et `</app-card>` ?
- [ ] Nulle part : un composant ignore son contenu
- [x] À l'emplacement de `<ng-content />` dans le template de `Card`
- [ ] Avant le template de `Card`
> Sans `<ng-content>`, le contenu projeté n'est pas affiché.

? Avec `<ng-content select="[footer]" />` et un `<ng-content />` simple, où va `<p>Hello</p>` ?
- [ ] Dans le slot `footer`
- [x] Dans le `<ng-content />` sans select
- [ ] Il n'est pas affiché
> Le slot par défaut reçoit tout ce qui ne correspond à aucun `select`.

? Dans `<app-card><p>{{ user.name }}</p></app-card>`, à quel composant appartient `user` ?
- [x] Au composant parent qui écrit ce template
- [ ] À `Card`
- [ ] Aux deux
> Le contenu projeté est compilé dans le contexte du parent.

=== exercise: Panneau avec slots ===

Crée un composant `Panel` avec trois emplacements :

1. Un `<header class="panel-header">` qui reçoit les éléments marqués de l'attribut `panel-title`.
2. Un `<div class="panel-body">` qui reçoit tout le reste.
3. Un `<footer class="panel-footer">` qui reçoit les éléments `.panel-actions`. **Si rien n'est fourni**, il affiche le texte de remplacement `Aucune action`.
4. Un input `variant` (`'info'` par défaut) appliqué en classe sur la racine : `<section class="panel" [class]="...">`. Le résultat attendu est `class="panel info"` (ou `warning`…).

Dans `Page`, utilise deux panneaux :
- le premier avec `<h3 panel-title>Bienvenue</h3>`, un `<p>` de texte et `<div class="panel-actions"><button>OK</button></div>`
- le second avec `variant="warning"`, `<h3 panel-title>Attention</h3>` et un `<p>`, **sans actions**

=== starter ===

```ts
import { Component, input } from '@angular/core';

@Component({
  selector: 'app-panel',
  template: `
    <section class="panel">
      <header class="panel-header"></header>
      <div class="panel-body"></div>
      <footer class="panel-footer"></footer>
    </section>
  `,
  styles: `
    .panel { border: 1px solid #ccc; border-radius: 8px; margin-bottom: 12px; overflow: hidden; }
    .panel.info header { background: #e8f0fe; }
    .panel.warning header { background: #fff4e5; }
    header, div, footer { padding: 8px 12px; }
    footer { border-top: 1px solid #eee; color: #888; }
  `,
})
export class Panel {
}

@Component({
  selector: 'app-page',
  template: ``,
})
export class Page {}
```

=== solution ===

```ts
import { Component, input } from '@angular/core';

@Component({
  selector: 'app-panel',
  template: `
    <section class="panel" [class]="variant()">
      <header class="panel-header"><ng-content select="[panel-title]" /></header>
      <div class="panel-body"><ng-content /></div>
      <footer class="panel-footer">
        <ng-content select=".panel-actions">Aucune action</ng-content>
      </footer>
    </section>
  `,
  styles: `
    .panel { border: 1px solid #ccc; border-radius: 8px; margin-bottom: 12px; overflow: hidden; }
    .panel.info header { background: #e8f0fe; }
    .panel.warning header { background: #fff4e5; }
    header, div, footer { padding: 8px 12px; }
    footer { border-top: 1px solid #eee; color: #888; }
  `,
})
export class Panel {
  readonly variant = input<'info' | 'warning'>('info');
}

@Component({
  selector: 'app-page',
  imports: [Panel],
  template: `
    <app-panel>
      <h3 panel-title>Bienvenue</h3>
      <p>Content de te voir ici.</p>
      <div class="panel-actions"><button>OK</button></div>
    </app-panel>
    <app-panel variant="warning">
      <h3 panel-title>Attention</h3>
      <p>Ce panneau n'a pas d'actions.</p>
    </app-panel>
  `,
})
export class Page {}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  const panels = async () => {
    const h = await mount(mod.Page);
    const all = h.qa('app-panel');
    expect(all).toHaveLength(2);
    return { h, all };
  };
  test('Le titre est projeté dans le header', async () => {
    const { all } = await panels();
    expect(all[0].querySelector('.panel-header h3')?.textContent.trim()).toBe('Bienvenue');
    expect(all[1].querySelector('.panel-header h3')?.textContent.trim()).toBe('Attention');
  });
  test('Le reste du contenu va dans le body', async () => {
    const { all } = await panels();
    expect(all[0].querySelector('.panel-body p')).toBeTruthy();
    expect(all[0].querySelector('.panel-body h3')).toBeNull();
    expect(all[0].querySelector('.panel-body .panel-actions')).toBeNull();
  });
  test('Les actions sont projetées dans le footer', async () => {
    const { all } = await panels();
    expect(all[0].querySelector('.panel-footer .panel-actions button')).toBeTruthy();
    expect(all[0].querySelector('.panel-footer').textContent).not.toContain('Aucune action');
  });
  test('Texte de remplacement sans actions', async () => {
    const { all } = await panels();
    expect(all[1].querySelector('.panel-footer').textContent.trim()).toBe('Aucune action');
  });
  test('variant est appliqué en classe (info par défaut)', async () => {
    const { all } = await panels();
    const c0 = all[0].querySelector('section').classList;
    const c1 = all[1].querySelector('section').classList;
    expect(c0.contains('panel') && c0.contains('info')).toBe(true);
    expect(c1.contains('panel') && c1.contains('warning')).toBe(true);
  });
}
```

=== preview: Page ===

=== hints ===
- `<ng-content select="[panel-title]" />` cible un attribut.
- Le contenu de remplacement se place à l'intérieur : `<ng-content select=".panel-actions">Aucune action</ng-content>`.
- `[class]="variant()"` s'ajoute à la classe statique `panel` sans la remplacer.
