# Pipes

Un **pipe** transforme une valeur **pour l'affichage**, directement dans le template, avec l'opérateur `|` :

```html
<p>{{ user.name | uppercase }}</p>
<p>{{ price | currency: 'EUR' }}</p>            <!-- €1,234.50 (selon la locale) -->
<p>{{ createdAt | date: 'dd/MM/yyyy' }}</p>
<p>{{ ratio | percent: '1.0-1' }}</p>
<pre>{{ debugObject | json }}</pre>
<p>{{ title | slice: 0 : 20 | uppercase }}</p>   <!-- les pipes s'enchaînent -->
```

Les pipes intégrés (`DatePipe`, `CurrencyPipe`, `UpperCasePipe`, `JsonPipe`, `AsyncPipe`…) viennent de `@angular/common`. Comme les composants, ils doivent être ajoutés aux **`imports`** du composant.

### Créer son pipe

```ts
import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'initials' })
export class InitialsPipe implements PipeTransform {
  transform(fullName: string, max = 2): string {
    return fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, max)
      .map((p) => p[0].toUpperCase())
      .join('');
  }
}
```

```html
{{ 'ada king lovelace' | initials }}       → AK
{{ 'ada king lovelace' | initials: 3 }}    → AKL
```

Le premier paramètre de `transform` est la valeur à gauche du `|`. Les suivants sont les arguments passés après les `:`.

### Pur par défaut

Un pipe est **pur** : Angular ne réexécute `transform` que si **la valeur d'entrée ou un argument change** (comparaison par référence). C'est très performant, mais cela implique la même règle que pour les signals : **muter** un tableau ne relance pas un pipe pur. Crée un nouveau tableau.

### Pipe ou computed ?

- **Pipe** : une mise en forme **réutilisable** dans plusieurs templates (dates, montants, troncature…).
- **computed** : une logique propre à **un** composant (filtrer *sa* liste, calculer *son* total).

=== quiz ===

? Comment passer deux arguments à un pipe `truncate` ?
- [ ] `{{ text | truncate(20, '…') }}`
- [x] `{{ text | truncate: 20 : '…' }}`
- [ ] `{{ text | truncate: [20, '…'] }}`
> Les arguments sont séparés par des `:`.

? Un pipe pur reçoit un tableau qu'on modifie avec `push`. Que se passe-t-il ?
- [ ] Le pipe est réexécuté
- [x] Le pipe n'est pas réexécuté car la référence du tableau n'a pas changé
- [ ] Une erreur est levée
> Un pipe pur compare les entrées par référence. Il faut produire un nouveau tableau.

? Que faut-il faire pour utiliser `{{ d | date }}` dans un composant standalone ?
- [x] Ajouter `DatePipe` aux `imports` du composant
- [ ] Rien, les pipes sont globaux
- [ ] Importer `BrowserModule`
> Chaque composant déclare les pipes qu'il utilise.

=== exercise: Pipes « truncate » et « timeAgo » ===

1. Crée `TruncatePipe` (nom : `truncate`) :
   - `transform(value: string, max = 20, suffix = '…')`
   - si le texte fait plus de `max` caractères, renvoie les `max` premiers caractères (**sans espace final**, avec `trimEnd()`) suivis de `suffix`. Sinon, renvoie le texte tel quel.
2. Crée `TimeAgoPipe` (nom : `timeAgo`) qui prend une date (`Date`) et une date de référence `now` (par défaut `new Date()`), et renvoie :
   - `à l'instant` si moins de 60 secondes
   - `il y a X min` si moins d'une heure
   - `il y a X h` si moins de 24 h
   - `il y a X j` sinon (X arrondi vers le bas)
3. Dans `PostList`, affiche pour chaque post : `<h3>` avec le titre tronqué à **25** caractères, et `<small>` avec `timeAgo` (en passant `now` en argument).

=== starter ===

```ts
import { Component, Pipe, PipeTransform } from '@angular/core';

export class TruncatePipe {
}

export class TimeAgoPipe {
}

@Component({
  selector: 'app-post-list',
  template: `
    @for (post of posts; track post.title) {
      <article>
        <h3>{{ post.title }}</h3>
        <small>{{ post.date }}</small>
      </article>
    }
  `,
})
export class PostList {
  now = new Date('2026-01-10T12:00:00');
  posts = [
    { title: 'Les signals expliqués simplement', date: new Date('2026-01-10T11:59:30') },
    { title: 'Pipes', date: new Date('2026-01-10T11:15:00') },
    { title: 'Tout savoir sur l’injection de dépendances', date: new Date('2026-01-07T09:00:00') },
  ];
}
```

=== solution ===

```ts
import { Component, Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'truncate' })
export class TruncatePipe implements PipeTransform {
  transform(value: string, max = 20, suffix = '…'): string {
    return value.length > max ? value.slice(0, max).trimEnd() + suffix : value;
  }
}

@Pipe({ name: 'timeAgo' })
export class TimeAgoPipe implements PipeTransform {
  transform(date: Date, now: Date = new Date()): string {
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    if (seconds < 60) return "à l'instant";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `il y a ${minutes} min`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `il y a ${hours} h`;
    return `il y a ${Math.floor(hours / 24)} j`;
  }
}

@Component({
  selector: 'app-post-list',
  imports: [TruncatePipe, TimeAgoPipe],
  template: `
    @for (post of posts; track post.title) {
      <article>
        <h3>{{ post.title | truncate: 25 }}</h3>
        <small>{{ post.date | timeAgo: now }}</small>
      </article>
    }
  `,
})
export class PostList {
  now = new Date('2026-01-10T12:00:00');
  posts = [
    { title: 'Les signals expliqués simplement', date: new Date('2026-01-10T11:59:30') },
    { title: 'Pipes', date: new Date('2026-01-10T11:15:00') },
    { title: 'Tout savoir sur l’injection de dépendances', date: new Date('2026-01-07T09:00:00') },
  ];
}
```

=== tests ===

```js
async ({ test, expect, mount, mod }) => {
  test('truncate : texte court inchangé', () => {
    const p = new mod.TruncatePipe();
    expect(p.transform('Court')).toBe('Court');
    expect(p.transform('12345', 5)).toBe('12345');
  });
  test('truncate : coupe, retire l’espace final, ajoute le suffixe', () => {
    const p = new mod.TruncatePipe();
    expect(p.transform('Bonjour tout le monde', 8)).toBe('Bonjour…');
    expect(p.transform('abcdefghij', 4, '...')).toBe('abcd...');
    expect(p.transform('a'.repeat(30))).toBe('a'.repeat(20) + '…');
  });
  test('timeAgo : secondes, minutes, heures, jours', () => {
    const p = new mod.TimeAgoPipe();
    const now = new Date('2026-01-10T12:00:00');
    const ago = (ms) => new Date(now.getTime() - ms);
    expect(p.transform(ago(10_000), now)).toBe("à l'instant");
    expect(p.transform(ago(5 * 60_000), now)).toBe('il y a 5 min');
    expect(p.transform(ago(59 * 60_000), now)).toBe('il y a 59 min');
    expect(p.transform(ago(3 * 3600_000 + 59 * 60_000), now)).toBe('il y a 3 h');
    expect(p.transform(ago(50 * 3600_000), now)).toBe('il y a 2 j');
  });
  test('PostList utilise les pipes', async () => {
    const h = await mount(mod.PostList);
    expect(h.texts('h3')).toEqual(['Les signals expliqués sim…', 'Pipes', 'Tout savoir sur l’injecti…']);
    expect(h.texts('small')).toEqual(["à l'instant", 'il y a 45 min', 'il y a 3 j']);
  });
}
```

=== preview: PostList ===

=== hints ===
- `@Pipe({ name: 'truncate' })` + `implements PipeTransform`.
- `value.slice(0, max).trimEnd() + suffix`
- Travaille en secondes : `Math.floor((now.getTime() - date.getTime()) / 1000)`.
